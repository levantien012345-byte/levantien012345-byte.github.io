/** Pure room rules shared by the screens, the Firebase service and the tests. */
import { EXTEND_MS, ROOM_MS } from "./config";

export type RoomKind = "match" | "topic" | "owner";
export type RoomMeta = {
  kind: RoomKind;
  cap: number;
  owner: string;
  topic: string;
  title: string;
  createdAt: number;
  status: "waiting" | "live";
  startAt: number;
  ext: number;
  requireApproval?: boolean;
};
export type JoinRequest = {
  name: string;
  face: string;
  photo?: string;
  at: number;
};
export type Member = {
  seat: string;
  name: string;
  face: string;
  joinedAt: number;
  mic?: boolean;
  photo?: string;
  level?: number;
  studyMin?: number;
  vip?: number;
  hideLevel?: boolean;
  hideStudy?: boolean;
};
export type Listener = Omit<Member, "seat" | "mic">;
export type GiftKind = "rose" | "bomb" | "egg";
export type GiftSpec = {
  kind: GiftKind;
  priceKey: "flower" | "bomb" | "egg";
  emoji: string;
  label: string;
  vnd: number;
  xu: number;
  note: string;
};
export const GIFT_CATALOG: readonly GiftSpec[] = [
  { kind: "rose", priceKey: "flower", emoji: "🌹", label: "Hoa hồng", vnd: 5_000, xu: 4, note: "+4 xu cho người nhận" },
  { kind: "bomb", priceKey: "bomb", emoji: "💣", label: "Quả bom", vnd: 3_000, xu: 0, note: "Ném vui · không nhận xu" },
  { kind: "egg", priceKey: "egg", emoji: "🥚", label: "Trứng gà", vnd: 3_000, xu: 0, note: "Ném vui · không nhận xu" },
] as const;

export function giftSpecFor(kind: string | undefined): GiftSpec {
  if (kind === "bomb") return GIFT_CATALOG[1];
  if (kind === "egg") return GIFT_CATALOG[2];
  return GIFT_CATALOG[0];
}

/** Random match room can expand from 4 to 5 seats once when all 4 free seats are taken. */
export function canExpandRandomRoom(meta: Pick<RoomMeta, "kind" | "cap"> | null | undefined, seated: number): boolean {
  return Boolean(meta && meta.kind === "match" && meta.cap === 4 && seated >= 4);
}
export type LobbyEntry = { kind: RoomKind; cap: number; createdAt: number; n: number; topic?: string; title?: string; startAt?: number; ext?: number };
export type ChatMessage = { id: string; uid: string; name: string; text: string; at: number };

export function endsAt(meta: Pick<RoomMeta, "startAt" | "ext">) {
  return meta.startAt > 0 ? meta.startAt + ROOM_MS + (meta.ext || 0) * EXTEND_MS : 0;
}

/** Milliseconds left, or null while the room has not started. */
export function remainingMs(meta: Pick<RoomMeta, "startAt" | "ext">, now: number) {
  const end = endsAt(meta);
  return end ? Math.max(0, end - now) : null;
}

export function formatClock(ms: number) {
  const total = Math.ceil(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function seatIds(cap: number) {
  return Array.from({ length: cap }, (_, index) => `s${index}`);
}

export function freeSeats(cap: number, seats: Record<string, string> | null | undefined) {
  return seatIds(cap).filter((seat) => !seats?.[seat]);
}

export function seatedCount(seats: Record<string, string> | null | undefined) {
  return Object.values(seats ?? {}).filter(Boolean).length;
}

/**
 * Should this waiting room start now? 1.3: the 10-minute clock starts as soon as one person is in the room
 * (match and topic rooms), so whoever arrives later sees the real time left.
 * v46: a room opened by a paid host (kind "owner") has no time limit while the host is in it. Its 10-minute
 * countdown starts only when the host leaves (see ownerLeftUnlimited / RoomService).
 */
export function shouldStart(meta: RoomMeta, seated: number) {
  if (meta.kind === "owner") return false;
  return meta.status === "waiting" && seated >= 1;
}

/** v46: true for a paid host's room that is still unlimited (the host has not left yet). */
export function isOwnerUnlimited(meta: { kind: RoomKind; startAt?: number } | null | undefined) {
  return Boolean(meta && meta.kind === "owner" && !meta.startAt);
}

/**
 * v46: the host of an unlimited owner room is gone (not seated and not listening) while someone else is still inside,
 * so a remaining person should start the 10-minute countdown.
 */
export function ownerLeftUnlimited(
  meta: Pick<RoomMeta, "kind" | "startAt" | "owner"> | null | undefined,
  members: Record<string, unknown> | null | undefined,
  listeners: Record<string, unknown> | null | undefined,
  seats: Record<string, string> | null | undefined,
) {
  if (!isOwnerUnlimited(meta) || !meta?.owner) return false;
  const seatedOwner = Object.values(seats ?? {}).includes(meta.owner);
  if (members?.[meta.owner] || listeners?.[meta.owner] || seatedOwner) return false;
  const others = Object.keys(members ?? {}).filter((uid) => uid !== meta.owner).length
    + Object.keys(listeners ?? {}).filter((uid) => uid !== meta.owner).length
    + Object.values(seats ?? {}).filter((uid) => uid && uid !== meta.owner).length;
  return others > 0;
}

/** v46: unlimited owner rooms stay in the lobby up to 24 h while someone is inside (other rooms: 3 h). */
export const OWNER_UNLIMITED_LOBBY_MS = 24 * 60 * 60_000;
export const LOBBY_MAX_AGE_MS = 3 * 60 * 60_000;

/** True once a started room has used all its time (10 minutes plus every +10). The room then closes for everyone. */
export function isRoomOver(meta: Pick<RoomMeta, "startAt" | "ext">, now: number) {
  const end = endsAt(meta);
  return end > 0 && now >= end;
}

/** Every open room for the lobby: someone inside and time left. Rooms with free seats first, then the newest. */
export function lobbyRooms(entries: Record<string, LobbyEntry> | null | undefined, now: number) {
  return Object.entries(entries ?? {})
    .filter(([, entry]) => entry && entry.n > 0 && now - entry.createdAt < (isOwnerUnlimited(entry) ? OWNER_UNLIMITED_LOBBY_MS : LOBBY_MAX_AGE_MS))
    .filter(([, entry]) => !entry.startAt || endsAt({ startAt: entry.startAt, ext: entry.ext ?? 0 }) > now)
    .sort(([, a], [, b]) => Number(a.n >= a.cap) - Number(b.n >= b.cap) || b.createdAt - a.createdAt);
}

/** Time left shown on a lobby card: the full 10 minutes (plus extensions) until the room has started. */
export function lobbyTimeLeft(entry: Pick<LobbyEntry, "startAt" | "ext">, now: number) {
  const ext = entry.ext ?? 0;
  return entry.startAt ? Math.max(0, endsAt({ startAt: entry.startAt, ext }) - now) : ROOM_MS + ext * EXTEND_MS;
}

/** The system picks the topic of random-match rooms and rooms opened with xu. */
export function pickTopic<T>(topics: readonly T[], random: () => number = Math.random): T {
  return topics[Math.min(topics.length - 1, Math.floor(random() * topics.length))];
}

/** Anyone with an active learning package (1 tháng / 1 năm while it lasts, Trọn đời forever) has the room-owner perks. */
export function hasRoomOwnerPerks(entitlement: { premium: boolean; expiresAt: string | null }, now = Date.now()) {
  if (!entitlement.premium) return false;
  return !entitlement.expiresAt || Date.parse(entitlement.expiresAt) > now;
}

export type Participant = { uid: string; name: string; face: string; photo?: string };

/** Adds everyone currently in the room to the session list (people who left early stay on it). */
export function rememberParticipants(seen: Record<string, Participant>, members: Record<string, Member>) {
  let next = seen;
  for (const [uid, member] of Object.entries(members)) {
    if (!member) continue;
    const known = seen[uid];
    if (known && known.name === member.name && known.face === member.face && known.photo === member.photo) continue;
    if (next === seen) next = { ...seen };
    next[uid] = { uid, name: member.name, face: member.face, ...(typeof member.photo === "string" && member.photo ? { photo: member.photo } : {}) };
  }
  return next;
}

/** Session summary: the other people of the session, in the order they were first seen. */
export function summaryPeople(seen: Record<string, Participant>, me: string, blocked: Set<string> = new Set()) {
  return Object.values(seen).filter((person) => person.uid !== me && !blocked.has(person.uid));
}

/** Candidate match rooms, best first: waiting rooms with the most people, then live rooms with time and seats left. */
export function rankMatchRooms(entries: Record<string, LobbyEntry> | null | undefined, now: number) {
  return Object.entries(entries ?? {})
    .filter(([, entry]) => entry && entry.kind === "match" && entry.n < entry.cap && now - entry.createdAt < 30 * 60_000)
    .filter(([, entry]) => !entry.startAt || endsAt({ startAt: entry.startAt, ext: entry.ext ?? 0 }) - now > 3 * 60_000)
    .sort(([, a], [, b]) => Number(Boolean(a.startAt)) - Number(Boolean(b.startAt)) || b.n - a.n || a.createdAt - b.createdAt)
    .map(([id]) => id);
}

/** WebRTC mesh: of each pair, the smaller uid sends the offer. */
export function isOfferer(me: string, other: string) {
  return me < other;
}

export const FACES = ["fox", "panda", "rabbit", "cat", "owl", "bear", "dragon"] as const;
export function faceFor(uid: string) {
  let hash = 0;
  for (const ch of uid) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return FACES[hash % FACES.length];
}
