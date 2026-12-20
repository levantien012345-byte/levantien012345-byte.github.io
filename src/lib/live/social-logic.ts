/**
 * Pure helpers for friends, friend messages and Khoảnh khắc (no Firebase import, unit-tested).
 * Data layout in the Realtime Database (rules in firebase/database.rules.json):
 *   people/$uid                      public profile {name, face, photo?}
 *   friendReqs/$to/$from             pending request {name, face, at}; only $to can accept
 *   friends/$uid/$other = true       both directions, written together when $uid accepts
 *   blocks/$uid/$target, blockedBy/$target/$uid
 *   dm/$cid/$mid                     $cid = the two uids sorted and joined by "_"
 *   dmIndex/$uid/$other              last message per conversation {from, last, at}
 *   moments/all/$pid                 Tất cả: every signed-in person
 *   moments/friends/$author/$pid     Bạn bè: author and friends
 *   moments/me/$author/$pid          Chỉ mình tôi: author only
 *   mx/$author/$pid/likes/$uid, mx/$author/$pid/comments/$cid   follow the post's current visibility
 */

export type Visibility = "me" | "friends" | "all";
export const VISIBILITIES: Visibility[] = ["me", "friends", "all"];
export const VISIBILITY_LABEL: Record<Visibility, string> = { me: "Chỉ mình tôi", friends: "Bạn bè", all: "Tất cả" };
export const VISIBILITY_NOTE: Record<Visibility, string> = {
  me: "Chỉ bạn thấy bài này.",
  friends: "Chỉ bạn bè thấy, thích và bình luận.",
  all: "Ai cũng thấy, thích và bình luận được, kể cả người chưa kết bạn.",
};

export const POST_TEXT_MAX = 500;
export const COMMENT_MAX = 300;
export const DM_TEXT_MAX = 500;
/** WebP (or JPEG when the browser cannot encode WebP) data URL of a Khoảnh khắc photo: about 100 KB at most. */
export const MOMENT_IMG_MAX_CHARS = 140_000;
export const MOMENT_IMG_RE = /^data:image\/(?:webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;

export type Person = { uid: string; name: string; face: string; photo?: string; level?: number; studyMin?: number; vip?: number; hideLevel?: boolean; hideStudy?: boolean };
export type FriendRequest = { from: string; name: string; face: string; at: number };
export type FriendStatus = "self" | "friend" | "sent" | "incoming" | "blocked" | "none";

export type Moment = {
  pid: string;
  uid: string;
  name: string;
  face: string;
  photo?: string;
  text?: string;
  img?: string;
  vis: Visibility;
  at: number;
};
export type MomentComment = { id: string; uid: string; name: string; face: string; text: string; at: number };
export type DirectMessage = { id: string; from: string; text: string; at: number };
export type Conversation = { other: string; from: string; last: string; at: number };

export function isVisibility(value: unknown): value is Visibility {
  return value === "me" || value === "friends" || value === "all";
}

/** Conversation id shared by two people: the two uids sorted, joined by "_" (uids never contain "_"). */
export function convId(a: string, b: string) {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}

export function convOther(cid: string, me: string) {
  const [a, b] = cid.split("_");
  if (a === me) return b ?? null;
  if (b === me) return a ?? null;
  return null;
}

/** Where a post with this visibility lives. */
export function momentPath(vis: Visibility, author: string, pid: string) {
  return vis === "all" ? `moments/all/${pid}` : `moments/${vis}/${author}/${pid}`;
}

export function friendStatus(me: string, other: string, s: { friends: Set<string>; sent: Set<string>; incoming: Set<string>; blocked: Set<string> }): FriendStatus {
  if (me === other) return "self";
  if (s.blocked.has(other)) return "blocked";
  if (s.friends.has(other)) return "friend";
  if (s.incoming.has(other)) return "incoming";
  if (s.sent.has(other)) return "sent";
  return "none";
}

/** Feed: own posts + friends' posts + public posts, newest first, one copy each, nothing from blocked people (either way). */
export function buildFeed(groups: Moment[][], me: string, hidden: Set<string>, friends: Set<string>, limit = 80) {
  const byId = new Map<string, Moment>();
  for (const group of groups) {
    for (const post of group) {
      if (!post || !post.pid || !isVisibility(post.vis)) continue;
      if (post.uid !== me && hidden.has(post.uid)) continue;
      if (post.vis === "me" && post.uid !== me) continue;
      if (post.vis === "friends" && post.uid !== me && !friends.has(post.uid)) continue;
      byId.set(post.pid, post);
    }
  }
  return [...byId.values()].sort((a, b) => (b.at - a.at) || (a.pid < b.pid ? 1 : -1)).slice(0, limit);
}

/** Who can see a post (mirrors the security rules). */
export function canSeeMoment(post: Pick<Moment, "uid" | "vis">, viewer: string, isFriend: boolean, blockedEitherWay: boolean) {
  if (post.uid === viewer) return true;
  if (blockedEitherWay) return false;
  if (post.vis === "all") return true;
  if (post.vis === "friends") return isFriend;
  return false;
}

export function snapshotList<T extends object>(value: Record<string, T> | null | undefined, key: "pid" | "id"): (T & Record<typeof key, string>)[] {
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).map(([id, item]) => ({ ...item, [key]: id }) as T & Record<typeof key, string>);
}

/** "2 phút", "3 giờ", "5 ngày" style relative time; callers translate the unit. */
export function ago(at: number, now: number): { n: number; unit: "vừa xong" | "phút" | "giờ" | "ngày" } {
  const minutes = Math.floor(Math.max(0, now - at) / 60_000);
  if (minutes < 1) return { n: 0, unit: "vừa xong" };
  if (minutes < 60) return { n: minutes, unit: "phút" };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { n: hours, unit: "giờ" };
  return { n: Math.floor(hours / 24), unit: "ngày" };
}

/** Pick the largest size and quality whose encoded data URL fits the limit. */
export function fitMomentImage(encode: (maxSide: number, quality: number) => string, maxChars = MOMENT_IMG_MAX_CHARS) {
  for (const side of [1080, 900, 720, 560, 420]) {
    for (const quality of [0.8, 0.68, 0.55, 0.42]) {
      const url = encode(side, quality);
      if (url.length <= maxChars && MOMENT_IMG_RE.test(url)) return url;
    }
  }
  return null;
}

/** Inbox search: case- and accent-insensitive ("tien" finds "Tiên"). stripAccents comes from moderation.ts. */
export function matchesName(name: string, query: string, strip: (value: string) => string) {
  const fold = (value: string) => strip(value.normalize("NFC")).toLowerCase().replace(/\s+/g, " ").trim();
  const q = fold(query);
  return !q || fold(name).includes(q);
}

/** Messenger-style time: "14:05" today, "15/12" earlier. */
export function shortTime(at: number, now: number) {
  const date = new Date(at);
  const today = new Date(now);
  const pad = (n: number) => String(n).padStart(2, "0");
  if (date.toDateString() === today.toDateString()) return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

/** "Đã xem" goes under my last message once the friend's read time reaches it. */
export function seenMessageId(messages: DirectMessage[], me: string, theirRead: number) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message.from !== me) return null;
    if (message.at <= theirRead) return message.id;
  }
  return null;
}

/* In-app notifications: notifications/$to/$nid (only $to reads; senders write one entry per allowed action). */
export type NotificationType = "friend_request" | "friend_accepted" | "moment" | "like" | "comment" | "message";
export type AppNotification = {
  id: string;
  type: NotificationType;
  from: string;
  name: string;
  face: string;
  at: number;
  read?: boolean;
  pid?: string;
  vis?: Visibility;
  /** v35: which reaction was left (like, love, care, haha, wow, sad, angry). Older like notifications have none: shown as 👍 Thích. */
  reaction?: ReactionId;
  /** v35: the post has a photo, so the text says "ảnh của bạn" instead of "bài viết của bạn". */
  hasPhoto?: boolean;
  /** v35: short preview of the comment. */
  commentText?: string;
};

/** v35: reaction names for notifications (own keys, so every language shows the reaction meaning, not a mistranslated "like"). */
export const NOTIF_REACTION_LABEL: Record<ReactionId, string> = {
  like: "Cảm xúc Thích",
  love: "Cảm xúc Yêu thích",
  care: "Cảm xúc Thương thương",
  haha: "Cảm xúc Haha",
  wow: "Cảm xúc Wow",
  sad: "Cảm xúc Buồn",
  angry: "Cảm xúc Phẫn nộ",
};

/** v35: longest comment preview kept in a notification. */
export const NOTIF_COMMENT_PREVIEW = 80;

export function commentPreview(text: string, max = NOTIF_COMMENT_PREVIEW) {
  const chars = [...text.replace(/\s+/g, " ").trim()];
  return chars.length > max ? chars.slice(0, max - 1).join("").trimEnd() + "…" : chars.join("");
}

/** v35: Moments notifications (reactions and comments on my posts). */
export function isMomentInteraction(item: Pick<AppNotification, "type">) {
  return item.type === "like" || item.type === "comment";
}

/**
 * v35: Vietnamese template + variables for a notification line, so every language gets the exact reaction.
 *   reaction on a photo: "{name} đã thả {reaction} vào ảnh của bạn"   (banner: "vừa thả")
 *   reaction on a text post: "{name} đã thả {reaction} vào bài viết của bạn"
 *   comment with preview: "{name} đã bình luận: “{text}”"
 * Older notifications fall back to the plain notificationText().
 */
export function notificationLine(item: AppNotification, style: "list" | "banner" = "list"): { template: string; vars: Record<string, string>; reaction: ReactionDef | null } {
  if (item.type === "like") {
    const def = reactionDef(parseReaction(item.reaction) ?? "like") ?? REACTIONS[0];
    const photo = item.hasPhoto === true;
    const template = style === "banner"
      ? photo ? "{name} vừa thả {reaction} vào ảnh của bạn" : "{name} vừa thả {reaction} vào bài viết của bạn"
      : photo ? "{name} đã thả {reaction} vào ảnh của bạn" : "{name} đã thả {reaction} vào bài viết của bạn";
    return { template, vars: { name: item.name, reaction: def.label, reactionKey: NOTIF_REACTION_LABEL[def.id] }, reaction: def };
  }
  if (item.type === "comment" && item.commentText) {
    return { template: "{name} đã bình luận: “{text}”", vars: { name: item.name, text: item.commentText }, reaction: null };
  }
  return { template: notificationText(item.type), vars: { name: item.name }, reaction: null };
}

export function isNotificationType(value: unknown): value is NotificationType {
  return value === "friend_request" || value === "friend_accepted" || value === "moment" || value === "like" || value === "comment" || value === "message";
}

export function notificationText(type: NotificationType) {
  return {
    friend_request: "{name} muốn kết bạn với bạn",
    friend_accepted: "{name} đã đồng ý kết bạn với bạn",
    moment: "{name} vừa đăng một Khoảnh khắc",
    like: "{name} đã thích bài Khoảnh khắc của bạn",
    comment: "{name} đã bình luận bài Khoảnh khắc của bạn",
    message: "{name} đã gửi tin nhắn cho bạn",
  }[type];
}

/** Where tapping a notification goes. */
export function notificationHref(item: Pick<AppNotification, "type" | "from" | "pid">) {
  if (item.type === "friend_request") return "/tro-chuyen/ban-be/?tab=requests";
  if (item.type === "friend_accepted") return "/tro-chuyen/ban-be/";
  if (item.type === "message") return `/tro-chuyen/tin/?who=${encodeURIComponent(item.from)}`;
  return item.pid ? `/tro-chuyen/khoanh-khac/?post=${encodeURIComponent(item.pid)}` : "/tro-chuyen/khoanh-khac/";
}

export function sortNotifications(list: AppNotification[]) {
  return [...list].sort((a, b) => (b.at - a.at) || (a.id < b.id ? 1 : -1)).slice(0, 60);
}

export function unreadCount(list: AppNotification[]) {
  return list.filter((item) => !item.read).length;
}

export type ReactionId = "like" | "love" | "care" | "haha" | "wow" | "sad" | "angry";
export type ReactionDef = { id: ReactionId; emoji: string; label: string; color: string };
export const REACTIONS: readonly ReactionDef[] = [
  { id: "like", emoji: "👍", label: "Thích", color: "#2563eb" },
  { id: "love", emoji: "❤️", label: "Yêu thích", color: "#e11d48" },
  { id: "care", emoji: "🥰", label: "Thương thương", color: "#d97706" },
  { id: "haha", emoji: "😆", label: "Haha", color: "#ca8a04" },
  { id: "wow", emoji: "😮", label: "Wow", color: "#ca8a04" },
  { id: "sad", emoji: "😢", label: "Buồn", color: "#2563eb" },
  { id: "angry", emoji: "😡", label: "Phẫn nộ", color: "#dc2626" },
] as const;

const REACTION_SET = new Set<string>(REACTIONS.map((r) => r.id));

export function parseReaction(raw: unknown): ReactionId | null {
  if (raw === true) return "like";
  if (typeof raw === "string" && REACTION_SET.has(raw)) return raw as ReactionId;
  return null;
}

export function reactionDef(id: ReactionId | null | undefined): ReactionDef | null {
  if (!id) return null;
  return REACTIONS.find((r) => r.id === id) ?? null;
}

export function summarizeReactions(map: Record<string, ReactionId>): { total: number; top: ReactionId[] } {
  const counts = new Map<ReactionId, number>();
  let total = 0;
  for (const id of Object.values(map)) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
    total += 1;
  }
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id);
  return { total, top };
}

/**
 * v35 compact toast: add newly arrived notifications to the bar's queue, newest first, one entry per notification id.
 */
export function mergeToastQueue(current: AppNotification[], fresh: AppNotification[]): AppNotification[] {
  const byId = new Map<string, AppNotification>();
  for (const item of [...fresh, ...current]) if (!byId.has(item.id)) byId.set(item.id, item);
  return [...byId.values()].sort((a, b) => (b.at - a.at) || (a.id < b.id ? 1 : -1));
}

/** Extra notifications hidden behind the "+N" badge of the compact toast bar. */
export function toastMoreCount(queue: readonly unknown[]) {
  return Math.max(0, queue.length - 1);
}
