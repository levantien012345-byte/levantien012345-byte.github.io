/**
 * Friends, friend-to-friend messages and Khoảnh khắc on the Firebase Realtime Database (free Spark plan, no Cloud Functions).
 * Every permission is enforced by firebase/database.rules.json; this class only shapes the writes.
 */
import {
  get,
  limitToLast,
  onValue,
  orderByKey,
  push,
  query,
  ref,
  remove,
  serverTimestamp,
  set,
  update,
  type Database,
  type DataSnapshot,
} from "firebase/database";
import { isAvatarPhoto } from "@/lib/avatar-photo";
import { cleanName, cleanText } from "./moderation";
import {
  COMMENT_MAX,
  commentPreview,
  DM_TEXT_MAX,
  MOMENT_IMG_MAX_CHARS,
  MOMENT_IMG_RE,
  POST_TEXT_MAX,
  convId,
  isNotificationType,
  isVisibility,
  parseReaction,
  momentPath,
  type AppNotification,
  type Conversation,
  type NotificationType,
  type DirectMessage,
  type FriendRequest,
  type Moment,
  type MomentComment,
  type Person,
  type ReactionId,
  type Visibility,
} from "./social-logic";

export type MyProfile = { name: string; face: string; photo?: string | null; level?: number; studyMin?: number; vip?: number; hideLevel?: boolean; hideStudy?: boolean };
export type Unsubscribe = () => void;

const val = <T>(snap: DataSnapshot): T | null => (snap.exists() ? (snap.val() as T) : null);
const keys = (snap: DataSnapshot) => new Set(Object.keys(val<Record<string, unknown>>(snap) ?? {}));

export class SocialService {
  constructor(readonly db: Database, readonly uid: string) {}

  private clean(profile: MyProfile) {
    const photo = isAvatarPhoto(profile.photo) ? profile.photo : null;
    return { name: cleanName(profile.name) ?? "Học viên", face: (profile.face || "panda").slice(0, 12), ...(photo ? { photo } : {}) };
  }

  /* Profiles */
  async saveProfile(profile: MyProfile) {
    const base = this.clean(profile);
    const level = typeof profile.level === "number" && profile.level >= 1 && profile.level <= 7 ? Math.floor(profile.level) : undefined;
    const studyMin = typeof profile.studyMin === "number" && profile.studyMin >= 0 ? Math.min(1_000_000, Math.floor(profile.studyMin)) : undefined;
    const vip = typeof profile.vip === "number" && profile.vip >= 0 && profile.vip <= 7 ? Math.floor(profile.vip) : undefined;
    await set(ref(this.db, `people/${this.uid}`), {
      ...base,
      ...(level !== undefined ? { level } : {}),
      ...(studyMin !== undefined ? { studyMin } : {}),
      ...(vip !== undefined ? { vip } : {}),
      ...(typeof profile.hideLevel === "boolean" ? { hideLevel: profile.hideLevel } : {}),
      ...(typeof profile.hideStudy === "boolean" ? { hideStudy: profile.hideStudy } : {}),
    });
  }

  async person(uid: string): Promise<Person> {
    try {
      const value = val<Omit<Person, "uid">>(await get(ref(this.db, `people/${uid}`)));
      if (value) {
        return {
          uid,
          name: cleanName(value.name) ?? "…",
          face: value.face,
          ...(isAvatarPhoto(value.photo) ? { photo: value.photo } : {}),
          ...(typeof value.level === "number" ? { level: value.level } : {}),
          ...(typeof value.studyMin === "number" ? { studyMin: value.studyMin } : {}),
          ...(typeof value.vip === "number" ? { vip: value.vip } : {}),
          ...(typeof value.hideLevel === "boolean" ? { hideLevel: value.hideLevel } : {}),
          ...(typeof value.hideStudy === "boolean" ? { hideStudy: value.hideStudy } : {}),
        };
      }
    } catch {
      // fall through
    }
    return { uid, name: "…", face: "panda" };
  }

  /** Visible Khoảnh khắc photos posted by a user (public + friends if accessible). */
  async userPhotos(targetUid: string, limit = 6): Promise<string[]> {
    const out: { img: string; at: number }[] = [];
    const seen = new Set<string>();
    const collect = (snap: DataSnapshot | null) => {
      if (!snap || !snap.exists()) return;
      snap.forEach((item) => {
        const v = item.val() as Partial<Moment> | null;
        if (v && v.uid === targetUid && typeof v.img === "string" && v.img && !seen.has(item.key as string)) {
          seen.add(item.key as string);
          out.push({ img: v.img, at: Number(v.at) || 0 });
        }
      });
    };
    const [allSnap, friendSnap] = await Promise.all([
      get(query(ref(this.db, "moments/all"), orderByKey(), limitToLast(60))).catch(() => null),
      get(query(ref(this.db, `moments/friends/${targetUid}`), orderByKey(), limitToLast(20))).catch(() => null),
    ]);
    collect(allSnap);
    collect(friendSnap);
    return out.sort((a, b) => b.at - a.at).slice(0, limit).map((item) => item.img);
  }

  /* Friend requests: friendReqs/$to/$from */
  async sendRequest(to: string, me: MyProfile) {
    if (to === this.uid) return;
    const profile = this.clean(me);
    await set(ref(this.db, `friendReqs/${to}/${this.uid}`), { name: profile.name, face: profile.face, at: serverTimestamp() });
    await this.notify(to, "friend_request", me);
  }

  async cancelRequest(to: string) {
    await remove(ref(this.db, `friendReqs/${to}/${this.uid}`));
  }

  async declineRequest(from: string) {
    await remove(ref(this.db, `friendReqs/${this.uid}/${from}`));
  }

  /** Only the person who received the request can accept it: both friend links and the request(s) change in one write. */
  async acceptRequest(from: string) {
    const mine = await get(ref(this.db, `friendReqs/${from}/${this.uid}`)).catch(() => null);
    await update(ref(this.db), {
      [`friends/${this.uid}/${from}`]: true,
      [`friends/${from}/${this.uid}`]: true,
      [`friendReqs/${this.uid}/${from}`]: null,
      ...(mine?.exists() ? { [`friendReqs/${from}/${this.uid}`]: null } : {}),
    });
    await this.notify(from, "friend_accepted", await this.myProfile());
  }

  async unfriend(other: string) {
    await update(ref(this.db), { [`friends/${this.uid}/${other}`]: null, [`friends/${other}/${this.uid}`]: null });
  }

  async requestSent(to: string) {
    try {
      return (await get(ref(this.db, `friendReqs/${to}/${this.uid}`))).exists();
    } catch {
      return false;
    }
  }

  watchFriends(onFriends: (friends: Set<string>) => void): Unsubscribe {
    return onValue(ref(this.db, `friends/${this.uid}`), (snap) => onFriends(keys(snap)), () => onFriends(new Set()));
  }

  watchRequests(onRequests: (requests: FriendRequest[]) => void): Unsubscribe {
    return onValue(ref(this.db, `friendReqs/${this.uid}`), (snap) => {
      const all = val<Record<string, Omit<FriendRequest, "from">>>(snap) ?? {};
      onRequests(Object.entries(all).map(([from, item]) => ({ from, name: cleanName(item.name) ?? "…", face: item.face, at: Number(item.at) || 0 })).sort((a, b) => b.at - a.at));
    }, () => onRequests([]));
  }

  /* Blocking (both ways): blocks/$me/$target + blockedBy/$target/$me. Also ends the friendship and any request. */
  async block(target: string, name = "") {
    if (target === this.uid) return;
    await update(ref(this.db), {
      [`blocks/${this.uid}/${target}`]: true,
      [`blockedBy/${target}/${this.uid}`]: true,
    });
    await this.unfriend(target).catch(() => undefined);
    await Promise.all([this.declineRequest(target).catch(() => undefined), this.cancelRequest(target).catch(() => undefined)]);
    await this.report("block", target, `user:${target}`, name).catch(() => undefined);
  }

  async unblock(target: string) {
    await update(ref(this.db), { [`blocks/${this.uid}/${target}`]: null, [`blockedBy/${target}/${this.uid}`]: null });
  }

  /** People I blocked, and people who blocked me: content is hidden both ways. */
  watchBlocks(onBlocks: (mine: Set<string>, byOthers: Set<string>) => void): Unsubscribe {
    let mine = new Set<string>();
    let others = new Set<string>();
    const a = onValue(ref(this.db, `blocks/${this.uid}`), (snap) => { mine = keys(snap); onBlocks(mine, others); }, () => undefined);
    const b = onValue(ref(this.db, `blockedBy/${this.uid}`), (snap) => { others = keys(snap); onBlocks(mine, others); }, () => undefined);
    return () => { a(); b(); };
  }

  async report(reason: string, target: string, where: string, name = "", text = "") {
    await push(ref(this.db, "reports"), { by: this.uid, target, rid: where.slice(0, 200), reason: reason.slice(0, 40), name: name.slice(0, 20), text: text.slice(0, 400), at: serverTimestamp() });
  }

  /* Messages between two friends: dm/$cid/$mid, dmIndex/$uid/$other */
  watchMessages(other: string, onMessages: (messages: DirectMessage[]) => void, onError?: () => void): Unsubscribe {
    return onValue(query(ref(this.db, `dm/${convId(this.uid, other)}`), orderByKey(), limitToLast(150)), (snap) => {
      const list: DirectMessage[] = [];
      snap.forEach((item) => {
        const value = item.val() as Omit<DirectMessage, "id">;
        list.push({ id: item.key as string, from: value.from, text: cleanText(String(value.text ?? "")).text, at: Number(value.at) || 0 });
      });
      onMessages(list);
    }, () => onError?.());
  }

  async sendMessage(other: string, raw: string) {
    const text = cleanText([...raw.trim()].slice(0, DM_TEXT_MAX).join("")).text.trim();
    if (!text) return;
    const cid = convId(this.uid, other);
    const id = push(ref(this.db, `dm/${cid}`)).key as string;
    await set(ref(this.db, `dm/${cid}/${id}`), { from: this.uid, text, at: serverTimestamp() });
    const last = [...text].slice(0, 80).join("");
    await update(ref(this.db), {
      [`dmIndex/${this.uid}/${other}`]: { from: this.uid, last, at: serverTimestamp() },
      [`dmIndex/${other}/${this.uid}`]: { from: this.uid, last, at: serverTimestamp() },
    }).catch(() => undefined);
    await this.notify(other, "message", await this.myProfile());
  }

  async deleteMessage(other: string, id: string) {
    await remove(ref(this.db, `dm/${convId(this.uid, other)}/${id}`));
  }

  /** "Đã xem": each member's last read time, dmRead/$cid/$uid (both members can read it). */
  async markRead(other: string) {
    await set(ref(this.db, `dmRead/${convId(this.uid, other)}/${this.uid}`), serverTimestamp());
  }

  watchRead(other: string, onRead: (mine: number, theirs: number) => void): Unsubscribe {
    return onValue(ref(this.db, `dmRead/${convId(this.uid, other)}`), (snap) => {
      const value = val<Record<string, number>>(snap) ?? {};
      onRead(Number(value[this.uid]) || 0, Number(value[other]) || 0);
    }, () => onRead(0, 0));
  }

  watchConversations(onList: (list: Conversation[]) => void): Unsubscribe {
    return onValue(ref(this.db, `dmIndex/${this.uid}`), (snap) => {
      const all = val<Record<string, Omit<Conversation, "other">>>(snap) ?? {};
      onList(Object.entries(all).map(([other, item]) => ({ other, from: item.from, last: cleanText(String(item.last ?? "")).text, at: Number(item.at) || 0 })).sort((a, b) => b.at - a.at));
    }, () => onList([]));
  }

  async deleteConversation(other: string) {
    await remove(ref(this.db, `dmIndex/${this.uid}/${other}`));
  }

  /* Khoảnh khắc */
  async createMoment(input: { text: string; img?: string | null; vis: Visibility }, me: MyProfile) {
    const text = cleanText([...input.text.trim()].slice(0, POST_TEXT_MAX).join("")).text.trim();
    const img = input.img && input.img.length <= MOMENT_IMG_MAX_CHARS && MOMENT_IMG_RE.test(input.img) ? input.img : null;
    if (!text && !img) throw new Error("empty");
    if (!isVisibility(input.vis)) throw new Error("visibility");
    const profile = this.clean(me);
    const pid = push(ref(this.db, "moments/all")).key as string;
    await set(ref(this.db, momentPath(input.vis, this.uid, pid)), {
      uid: this.uid,
      name: profile.name,
      face: profile.face,
      ...(profile.photo ? { photo: profile.photo } : {}),
      ...(text ? { text } : {}),
      ...(img ? { img } : {}),
      vis: input.vis,
      at: serverTimestamp(),
    });
    if (input.vis !== "me") await this.notifyFriendsOfMoment(pid, input.vis, profile);
    return pid;
  }

  /** Change who sees a post: it moves to the new place in one write; likes and comments stay with it (mx/$author/$pid). */
  async setVisibility(post: Moment, vis: Visibility) {
    if (post.uid !== this.uid || post.vis === vis) return;
    const { pid, ...rest } = post;
    const body: Record<string, unknown> = { ...rest, vis };
    for (const key of Object.keys(body)) if (body[key] === undefined) delete body[key];
    await update(ref(this.db), { [momentPath(post.vis, this.uid, pid)]: null, [momentPath(vis, this.uid, pid)]: body });
  }

  async deleteMoment(post: Moment) {
    if (post.uid !== this.uid) return;
    await update(ref(this.db), { [momentPath(post.vis, this.uid, post.pid)]: null, [`mx/${this.uid}/${post.pid}`]: null });
  }

  /** Public posts, my own posts (all three visibilities) and each friend's friend-only posts. */
  watchFeed(friends: string[], onGroups: (groups: Record<string, Moment[]>) => void): Unsubscribe {
    const groups: Record<string, Moment[]> = {};
    const stops: Unsubscribe[] = [];
    const emit = () => onGroups({ ...groups });
    const listen = (key: string, path: string, limit: number) => {
      stops.push(onValue(query(ref(this.db, path), orderByKey(), limitToLast(limit)), (snap) => {
        const list: Moment[] = [];
        snap.forEach((item) => {
          const value = item.val() as Omit<Moment, "pid">;
          if (value && isVisibility(value.vis)) list.push({ ...value, pid: item.key as string, at: Number(value.at) || 0 });
        });
        groups[key] = list;
        emit();
      }, () => {
        groups[key] = [];
        emit();
      }));
    };
    listen("all", "moments/all", 40);
    listen("me-friends", `moments/friends/${this.uid}`, 30);
    listen("me-me", `moments/me/${this.uid}`, 30);
    for (const friend of friends) listen(`f:${friend}`, `moments/friends/${friend}`, 15);
    return () => stops.forEach((stop) => stop());
  }

  /** v35: every post I wrote, across Tất cả / Bạn bè / Chỉ mình tôi, newest first (live). */
  watchMyMoments(onPosts: (posts: Moment[]) => void): Unsubscribe {
    const groups: Record<string, Moment[]> = {};
    const stops: Unsubscribe[] = [];
    const emit = () => {
      const mine = Object.values(groups).flat().filter((post) => post.uid === this.uid);
      const byId = new Map(mine.map((post) => [post.pid, post]));
      onPosts([...byId.values()].sort((a, b) => (b.at - a.at) || (a.pid < b.pid ? 1 : -1)));
    };
    const listen = (key: string, path: string) => {
      stops.push(onValue(ref(this.db, path), (snap) => {
        const list: Moment[] = [];
        snap.forEach((item) => {
          const value = item.val() as Omit<Moment, "pid">;
          if (value && isVisibility(value.vis)) list.push({ ...value, pid: item.key as string, at: Number(value.at) || 0 });
        });
        groups[key] = list;
        emit();
      }, () => {
        groups[key] = [];
        emit();
      }));
    };
    // Public posts live together in moments/all; there is no uid index, so read the public list and keep mine.
    listen("all", "moments/all");
    listen("friends", `moments/friends/${this.uid}`);
    listen("me", `moments/me/${this.uid}`);
    return () => stops.forEach((stop) => stop());
  }

  /** v35: read one of my posts again right before changing or deleting it (its visibility may have changed elsewhere). */
  async freshOwnMoment(post: Moment): Promise<Moment | null> {
    for (const vis of ["all", "friends", "me"] as Visibility[]) {
      const snap = await get(ref(this.db, momentPath(vis, this.uid, post.pid))).catch(() => null);
      const value = snap && snap.exists() ? (snap.val() as Omit<Moment, "pid">) : null;
      if (value && value.uid === this.uid && isVisibility(value.vis)) return { ...value, pid: post.pid, at: Number(value.at) || 0 };
    }
    return null;
  }

  watchMomentExtras(post: Pick<Moment, "uid" | "pid">, onExtras: (reactions: Record<string, ReactionId>, comments: MomentComment[]) => void): Unsubscribe {
    return onValue(ref(this.db, `mx/${post.uid}/${post.pid}`), (snap) => {
      const value = val<{ likes?: Record<string, unknown>; comments?: Record<string, Omit<MomentComment, "id">> }>(snap) ?? {};
      const reactions: Record<string, ReactionId> = {};
      for (const [uid, raw] of Object.entries(value.likes ?? {})) {
        const parsed = parseReaction(raw);
        if (parsed) reactions[uid] = parsed;
      }
      const comments = Object.entries(value.comments ?? {})
        .map(([id, item]) => ({ id, uid: item.uid, name: cleanName(item.name) ?? "…", face: item.face, text: cleanText(String(item.text ?? "")).text, at: Number(item.at) || 0 }))
        .sort((a, b) => a.at - b.at);
      onExtras(reactions, comments);
    }, () => onExtras({}, []));
  }

  async setMomentReaction(post: Pick<Moment, "uid" | "pid" | "img">, reaction: ReactionId | null) {
    await set(ref(this.db, `mx/${post.uid}/${post.pid}/likes/${this.uid}`), reaction ?? null);
    // v35: keep the exact reaction and whether the post is a photo, so the author sees the exact reaction on a photo.
    if (reaction && post.uid !== this.uid) await this.notify(post.uid, "like", await this.myProfile(), { pid: post.pid, reaction, hasPhoto: Boolean(post.img) });
  }

  async setMomentLike(post: Pick<Moment, "uid" | "pid">, on: boolean) {
    await this.setMomentReaction(post, on ? "like" : null);
  }

  async addComment(post: Pick<Moment, "uid" | "pid">, raw: string, me: MyProfile) {
    const text = cleanText([...raw.trim()].slice(0, COMMENT_MAX).join("")).text.trim();
    if (!text) return;
    const profile = this.clean(me);
    await push(ref(this.db, `mx/${post.uid}/${post.pid}/comments`), { uid: this.uid, name: profile.name, face: profile.face, text, at: serverTimestamp() });
    if (post.uid !== this.uid) await this.notify(post.uid, "comment", profile, { pid: post.pid, commentText: commentPreview(text) });
  }

  /* Notifications (in-app only). Written after the action, best effort: a refused notification never breaks the action. */
  private async myProfile(): Promise<MyProfile> {
    const saved = await this.person(this.uid);
    return { name: saved.name === "…" ? "Học viên" : saved.name, face: saved.face, photo: saved.photo ?? null };
  }

  private async blockedEitherWay(other: string) {
    const [mine, theirs] = await Promise.all([
      get(ref(this.db, `blocks/${this.uid}/${other}`)).catch(() => null),
      get(ref(this.db, `blockedBy/${this.uid}/${other}`)).catch(() => null),
    ]);
    return Boolean(mine?.exists() || theirs?.exists());
  }

  async notify(to: string, type: NotificationType, me: MyProfile, extra: { pid?: string; vis?: Visibility; reaction?: ReactionId; hasPhoto?: boolean; commentText?: string } = {}) {
    if (to === this.uid) return;
    try {
      if (await this.blockedEitherWay(to)) return;
      const profile = this.clean(me);
      await push(ref(this.db, `notifications/${to}`), { type, from: this.uid, name: profile.name, face: profile.face, at: serverTimestamp(), ...extra });
    } catch {
      // not allowed (e.g. blocked) or offline: skip
    }
  }

  /** Friends hear about a friend's new post, unless it is Chỉ mình tôi. */
  private async notifyFriendsOfMoment(pid: string, vis: Visibility, me: MyProfile) {
    try {
      const friends = [...keys(await get(ref(this.db, `friends/${this.uid}`)))];
      await Promise.all(friends.map((friend) => this.notify(friend, "moment", me, { pid, vis })));
    } catch {
      // skip
    }
  }

  watchNotifications(onList: (list: AppNotification[]) => void): Unsubscribe {
    return onValue(query(ref(this.db, `notifications/${this.uid}`), orderByKey(), limitToLast(80)), (snap) => {
      const list: AppNotification[] = [];
      snap.forEach((item) => {
        const value = item.val() as Omit<AppNotification, "id">;
        if (value && isNotificationType(value.type)) list.push({ ...value, id: item.key as string, at: Number(value.at) || 0, read: value.read === true });
      });
      onList(list);
    }, () => onList([]));
  }

  async markNotificationRead(id: string) {
    await set(ref(this.db, `notifications/${this.uid}/${id}/read`), true);
  }

  async markAllNotificationsRead(ids: string[]) {
    if (!ids.length) return;
    await update(ref(this.db), Object.fromEntries(ids.map((id) => [`notifications/${this.uid}/${id}/read`, true])));
  }

  async deleteComment(post: Pick<Moment, "uid" | "pid">, id: string) {
    await remove(ref(this.db, `mx/${post.uid}/${post.pid}/comments/${id}`));
  }
}
