/** Pure room rules shared by the screens, the Firebase service and the tests. */
import { EXTEND_MS, MATCH_SIZE, ROOM_MS } from "./config";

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
};
export type Member = { seat: string; name: string; face: string; joinedAt: number; mic?: boolean };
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
 * Should this waiting room start now?
 * Random-match rooms start when all 4 seats are taken (or early, with 2+ people, when someone asks after the wait).
 * Topic and owner rooms start once a second person arrives, so the creator's 10 minutes are not spent alone.
 */
export function shouldStart(meta: RoomMeta, seated: number, earlyAsked = false) {
  if (meta.status !== "waiting") return false;
  if (meta.kind === "match") return seated >= MATCH_SIZE || (earlyAsked && seated >= 2);
  return seated >= 2;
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
