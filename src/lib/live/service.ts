/**
 * Firebase Realtime Database service for real-person rooms. No Cloud Functions (free Spark plan):
 * every rule that matters is enforced in firebase/database.rules.json.
 */
import {
  get,
  limitToLast,
  onChildAdded,
  onDisconnect,
  onValue,
  orderByChild,
  push,
  query,
  ref,
  remove,
  runTransaction,
  serverTimestamp,
  set,
  startAt,
  update,
  type Database,
  type DataSnapshot,
} from "firebase/database";
import { MATCH_SIZE, OWNER_ROOM_SIZE, TOPIC_ROOM_SIZE } from "./config";
import { cleanName, cleanText } from "./moderation";
import { isAvatarPhoto } from "@/lib/avatar-photo";
import { endsAt, freeSeats, lobbyRooms, rankMatchRooms, seatedCount, shouldStart, type ChatMessage, type LobbyEntry, type Member, type RoomKind, type RoomMeta } from "./logic";

export type Profile = { name: string; face: string; photo?: string | null };
export type JoinResult = { ok: true; rid: string; seat: string } | { ok: false; reason: "full" | "banned" | "ended" | "missing" | "error" };
export type RoomState = {
  meta: RoomMeta | null;
  seats: Record<string, string>;
  members: Record<string, Member>;
  banned: Record<string, true>;
};
/** A gift event in rooms/{rid}/gifts. from/to are the sender and recipient uids; type "rose" (older flowers have no type); names are for the chat line. */
export type Gift = { id: string; from: string; to: string; at: number; type?: string; fromName?: string; toName?: string };
export type InboxGift = { id: string; from: string; name: string; rid: string; at: number };
export type Signal = { key: string; from: string; t: string; d: string };
export type SocialStats = { likes: number; followers: number; liked: boolean; following: boolean };

const val = <T>(snap: DataSnapshot): T | null => (snap.exists() ? (snap.val() as T) : null);

export class RoomService {
  private offset = 0;
  private stopOffset: (() => void) | null = null;

  constructor(readonly db: Database, readonly uid: string) {
    this.stopOffset = onValue(ref(db, ".info/serverTimeOffset"), (snap) => {
      this.offset = Number(snap.val()) || 0;
    });
  }

  dispose() {
    this.stopOffset?.();
  }

  /** Estimated server time, for the countdown. */
  now() {
    return Date.now() + this.offset;
  }

  private profile(profile: Profile): Profile {
    const photo = isAvatarPhoto(profile.photo) ? profile.photo : null;
    return { name: cleanName(profile.name) ?? "Học viên", face: profile.face.slice(0, 12) || "panda", photo };
  }

  private member(seat: string, me: Profile) {
    return { seat, name: me.name, face: me.face, ...(me.photo ? { photo: me.photo } : {}), joinedAt: serverTimestamp() };
  }

  /** Random match: join the best room with a free seat, or open a new 4-person room on `topic` (picked by the system). */
  async matchRoom(profile: Profile, blocked: Set<string> = new Set(), topic = ""): Promise<JoinResult> {
    const since = this.now() - 30 * 60_000;
    const lobby = val<Record<string, LobbyEntry>>(await get(query(ref(this.db, "lobby"), orderByChild("createdAt"), startAt(since), limitToLast(60)))) ?? {};
    for (const rid of rankMatchRooms(lobby, this.now())) {
      const result = await this.joinRoom(rid, profile, blocked);
      if (result.ok) return result;
    }
    return this.createRoom("match", topic, "", profile);
  }

  async createRoom(kind: RoomKind, topic: string, title: string, profile: Profile): Promise<JoinResult> {
    const rid = push(ref(this.db, "rooms")).key as string;
    const cap = kind === "owner" ? OWNER_ROOM_SIZE : kind === "topic" ? TOPIC_ROOM_SIZE : MATCH_SIZE;
    const me = this.profile(profile);
    const cleanTitle = cleanText(title.slice(0, 80)).text.slice(0, 80);
    const meta = { kind, cap, owner: kind === "owner" ? this.uid : "", topic: topic.slice(0, 40), title: cleanTitle, createdAt: serverTimestamp(), status: "waiting", startAt: 0, ext: 0 };
    try {
      await update(ref(this.db), {
        [`rooms/${rid}/meta`]: meta,
        [`rooms/${rid}/seats/s0`]: this.uid,
        [`rooms/${rid}/members/${this.uid}`]: this.member("s0", me),
        [`lobby/${rid}`]: { kind, cap, createdAt: serverTimestamp(), n: 1, topic: meta.topic, title: cleanTitle },
      });
    } catch {
      return { ok: false, reason: "error" };
    }
    await this.holdSeat(rid, "s0");
    return { ok: true, rid, seat: "s0" };
  }

  async joinRoom(rid: string, profile: Profile, blocked: Set<string> = new Set()): Promise<JoinResult> {
    const [metaSnap, seatsSnap, bannedSnap] = await Promise.all([
      get(ref(this.db, `rooms/${rid}/meta`)),
      get(ref(this.db, `rooms/${rid}/seats`)),
      get(ref(this.db, `rooms/${rid}/banned/${this.uid}`)),
    ]);
    const meta = val<RoomMeta>(metaSnap);
    if (!meta) return { ok: false, reason: "missing" };
    if (bannedSnap.exists()) return { ok: false, reason: "banned" };
    if (meta.startAt && endsAt(meta) <= this.now()) return { ok: false, reason: "ended" };
    const seats = val<Record<string, string>>(seatsSnap) ?? {};
    const mine = Object.entries(seats).find(([, uid]) => uid === this.uid);
    if (mine) {
      await this.writeMember(rid, mine[0], profile).catch(() => undefined);
      await this.holdSeat(rid, mine[0]);
      return { ok: true, rid, seat: mine[0] };
    }
    if (Object.values(seats).some((uid) => blocked.has(uid))) return { ok: false, reason: "full" };
    for (const seat of freeSeats(meta.cap, seats)) {
      const me = this.profile(profile);
      try {
        await update(ref(this.db), {
          [`rooms/${rid}/seats/${seat}`]: this.uid,
          [`rooms/${rid}/members/${this.uid}`]: this.member(seat, me),
        });
      } catch {
        continue; // someone took this seat first
      }
      await this.holdSeat(rid, seat);
      await this.refreshLobby(rid);
      return { ok: true, rid, seat };
    }
    return { ok: false, reason: "full" };
  }

  private async writeMember(rid: string, seat: string, profile: Profile) {
    const me = this.profile(profile);
    await set(ref(this.db, `rooms/${rid}/members/${this.uid}`), this.member(seat, me));
  }

  /** Free the seat if the app closes or the network drops. */
  private async holdSeat(rid: string, seat: string) {
    await onDisconnect(ref(this.db, `rooms/${rid}/members/${this.uid}`)).remove();
    await onDisconnect(ref(this.db, `rooms/${rid}/seats/${seat}`)).remove();
  }

  private async refreshLobby(rid: string) {
    try {
      const [seats, meta] = await Promise.all([get(ref(this.db, `rooms/${rid}/seats`)), get(ref(this.db, `rooms/${rid}/meta`))]);
      const m = val<RoomMeta>(meta);
      await update(ref(this.db, `lobby/${rid}`), { n: seatedCount(val(seats)), startAt: m?.startAt ?? 0, ext: m?.ext ?? 0 });
    } catch {
      // the lobby entry is only a hint
    }
  }

  async leaveRoom(rid: string, seat: string | null) {
    try {
      const updates: Record<string, null> = { [`rooms/${rid}/members/${this.uid}`]: null };
      if (seat) updates[`rooms/${rid}/seats/${seat}`] = null;
      await update(ref(this.db), updates);
      await onDisconnect(ref(this.db, `rooms/${rid}/members/${this.uid}`)).cancel();
      if (seat) await onDisconnect(ref(this.db, `rooms/${rid}/seats/${seat}`)).cancel();
      await remove(ref(this.db, `rooms/${rid}/signal/${this.uid}`));
    } catch {
      // already gone
    }
    await this.refreshLobby(rid);
  }

  /** Room state. Members, messages and gifts are readable only while seated. */
  watchRoom(rid: string, onState: (state: RoomState) => void, onMessage: (message: ChatMessage) => void, onGift: (gift: Gift) => void) {
    const state: RoomState = { meta: null, seats: {}, members: {}, banned: {} };
    const emit = () => onState({ ...state });
    const stops = [
      onValue(ref(this.db, `rooms/${rid}/meta`), (snap) => { state.meta = val(snap); emit(); }),
      onValue(ref(this.db, `rooms/${rid}/seats`), (snap) => { state.seats = val(snap) ?? {}; emit(); }),
      onValue(ref(this.db, `rooms/${rid}/banned`), (snap) => { state.banned = val(snap) ?? {}; emit(); }),
      onValue(ref(this.db, `rooms/${rid}/members`), (snap) => { state.members = val(snap) ?? {}; emit(); }, () => { state.members = {}; emit(); }),
      onChildAdded(query(ref(this.db, `rooms/${rid}/msgs`), limitToLast(100)), (snap) => {
        const message = snap.val() as Omit<ChatMessage, "id">;
        onMessage({ id: snap.key as string, ...message, text: cleanText(String(message.text ?? "")).text, name: cleanName(String(message.name ?? "")) ?? "…" });
      }, () => undefined),
      onChildAdded(ref(this.db, `rooms/${rid}/gifts`), (snap) => onGift({ id: snap.key as string, ...(snap.val() as Omit<Gift, "id">) }), () => undefined),
    ];
    return () => stops.forEach((stop) => stop());
  }

  /** Start the 10-minute clock as soon as someone is in the room (any seated member may do it; the rules allow it once). */
  async maybeStart(rid: string, meta: RoomMeta, seated: number) {
    if (!shouldStart(meta, seated)) return false;
    try {
      await update(ref(this.db, `rooms/${rid}/meta`), { status: "live", startAt: serverTimestamp() });
      await this.refreshLobby(rid);
      return true;
    } catch {
      return false; // someone else started it
    }
  }

  async sendMessage(rid: string, name: string, raw: string) {
    const text = cleanText(raw.trim()).text.slice(0, 200);
    if (!text) return false;
    await push(ref(this.db, `rooms/${rid}/msgs`), { uid: this.uid, name: cleanName(name) ?? "Học viên", text, at: serverTimestamp() });
    return true;
  }

  /** +10 minutes for the whole room, after the purchase succeeded. */
  async extendRoom(rid: string) {
    const result = await runTransaction(ref(this.db, `rooms/${rid}/meta/ext`), (current: number | null) => (current ?? 0) + 1);
    await push(ref(this.db, `rooms/${rid}/extends`), { by: this.uid, at: serverTimestamp() });
    await this.refreshLobby(rid);
    return result.committed;
  }

  /** A flower, after the purchase succeeded: shown in the room and queued in the receiver's inbox (they get the xu). */
  async sendGift(rid: string, to: string, myName: string, toName = "") {
    await push(ref(this.db, `rooms/${rid}/gifts`), { from: this.uid, to, at: serverTimestamp(), type: "rose", fromName: cleanName(myName) ?? "Học viên", toName: cleanName(toName) ?? "Học viên" });
    await push(ref(this.db, `inbox/${to}`), { from: this.uid, name: cleanName(myName) ?? "Học viên", rid, at: serverTimestamp() });
  }

  /** Gifts waiting for me. The caller credits the xu, then calls claimGift. */
  watchInbox(onGift: (gift: InboxGift) => void) {
    return onChildAdded(ref(this.db, `inbox/${this.uid}`), (snap) => onGift({ id: snap.key as string, ...(snap.val() as Omit<InboxGift, "id">) }), () => undefined);
  }

  async claimGift(id: string) {
    await remove(ref(this.db, `inbox/${this.uid}/${id}`));
  }

  /** Owner rooms: remove a member and keep them out of this room. */
  async kick(rid: string, target: string, seat: string) {
    await update(ref(this.db), {
      [`rooms/${rid}/banned/${target}`]: true,
      [`rooms/${rid}/members/${target}`]: null,
      [`rooms/${rid}/seats/${seat}`]: null,
    });
    await this.refreshLobby(rid);
  }

  async report(rid: string, target: string, reason: string, name: string, text = "") {
    await push(ref(this.db, "reports"), { by: this.uid, target, rid, reason: reason.slice(0, 40), name: name.slice(0, 20), text: text.slice(0, 400), at: serverTimestamp() });
  }

  async block(target: string, rid: string, name: string) {
    await set(ref(this.db, `blocks/${this.uid}/${target}`), true);
    await this.report(rid, target, "block", name).catch(() => undefined);
  }

  async loadBlocks() {
    try {
      return new Set(Object.keys(val<Record<string, true>>(await get(ref(this.db, `blocks/${this.uid}`))) ?? {}));
    } catch {
      return new Set<string>();
    }
  }

  async isBanned() {
    try {
      return (await get(ref(this.db, `bans/${this.uid}`))).exists();
    } catch {
      return false;
    }
  }

  /** Every open room (random match, xu topic rooms and owner rooms) for the lobby, with its topic and time left. */
  watchLobby(onRooms: (rooms: [string, LobbyEntry][]) => void) {
    const since = this.now() - 3 * 60 * 60_000;
    return onValue(query(ref(this.db, "lobby"), orderByChild("createdAt"), startAt(since), limitToLast(100)), (snap) => {
      onRooms(lobbyRooms(val<Record<string, LobbyEntry>>(snap) ?? {}, this.now()));
    }, () => onRooms([]));
  }

  /* Session summary: likes and follows (likes/$target/$from, followers/$target/$from, follows/$from/$target). */
  async socialStats(target: string): Promise<SocialStats> {
    const [likes, followers] = await Promise.all([get(ref(this.db, `likes/${target}`)), get(ref(this.db, `followers/${target}`))]);
    return { likes: likes.size, followers: followers.size, liked: likes.child(this.uid).exists(), following: followers.child(this.uid).exists() };
  }

  async setLike(target: string, on: boolean) {
    if (target === this.uid) return;
    await set(ref(this.db, `likes/${target}/${this.uid}`), on ? true : null);
  }

  async setFollow(target: string, on: boolean) {
    if (target === this.uid) return;
    await update(ref(this.db), { [`follows/${this.uid}/${target}`]: on ? true : null, [`followers/${target}/${this.uid}`]: on ? true : null });
  }

  async setMic(rid: string, on: boolean) {
    await set(ref(this.db, `rooms/${rid}/members/${this.uid}/mic`), on).catch(() => undefined);
  }

  /* WebRTC signaling: rooms/$rid/signal/$to/$from/$key */
  async sendSignal(rid: string, to: string, t: string, d: string) {
    await push(ref(this.db, `rooms/${rid}/signal/${to}/${this.uid}`), { t, d });
  }

  watchSignals(rid: string, onSignal: (signal: Signal) => void) {
    const base = ref(this.db, `rooms/${rid}/signal/${this.uid}`);
    const seen = new Set<string>();
    return onValue(base, (snap) => {
      snap.forEach((fromSnap) => {
        fromSnap.forEach((item) => {
          if (seen.has(item.key as string)) return;
          seen.add(item.key as string);
          const value = item.val() as { t: string; d: string };
          onSignal({ key: item.key as string, from: fromSnap.key as string, t: value.t, d: value.d });
          void remove(item.ref).catch(() => undefined);
        });
      });
    }, () => undefined);
  }
}
