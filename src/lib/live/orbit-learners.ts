/**
 * v25: avatars orbiting the globe on Trò chuyện.
 * Always 10–12 avatars, picked with a 3-tier priority:
 *  1. real learners currently seated in open voice rooms (if ≥ 10, only these; ≥ 12 → the 12 most recent),
 *  2. otherwise real learners recently active in the app (presence), filling up to 10,
 *  3. otherwise distinct default cartoon avatars, filling up to 10.
 */
import { isAvatarPhoto } from "../avatar-photo";

export const ORBIT_MIN = 10;
export const ORBIT_MAX = 12;
/** Presence older than this is not "recently active". */
export const PRESENCE_FRESH_MS = 15 * 60_000;

export type OrbitSource = "room" | "active" | "fallback";
export type OrbitAvatar =
  | { key: string; source: OrbitSource; kind: "photo"; src: string }
  | { key: string; source: OrbitSource; kind: "face"; face: string }
  | { key: string; source: OrbitSource; kind: "image"; src: string }
  | { key: string; source: OrbitSource; kind: "animal"; face: string };

export type LearnerAvatar = { uid: string; face?: string; photo?: string; at?: number; hidden?: boolean };

/** 10 distinct cute default avatars: 5 orbit learner illustrations + 4 picture avatars + 1 animal face. */
export const ORBIT_FALLBACKS: OrbitAvatar[] = [
  { key: "f:learner-1", source: "fallback", kind: "image", src: "/images/chat-orbit/learner-1.webp" },
  { key: "f:robot-cat", source: "fallback", kind: "image", src: "/avatars/robot-cat.webp" },
  { key: "f:learner-2", source: "fallback", kind: "image", src: "/images/chat-orbit/learner-2.webp" },
  { key: "f:sparkle-kitten", source: "fallback", kind: "image", src: "/avatars/sparkle-kitten.webp" },
  { key: "f:learner-3", source: "fallback", kind: "image", src: "/images/chat-orbit/learner-3.webp" },
  { key: "f:rain-kitten", source: "fallback", kind: "image", src: "/avatars/rain-kitten.webp" },
  { key: "f:learner-4", source: "fallback", kind: "image", src: "/images/chat-orbit/learner-4.webp" },
  { key: "f:baby-bird", source: "fallback", kind: "image", src: "/avatars/baby-bird.webp" },
  { key: "f:learner-5", source: "fallback", kind: "image", src: "/images/chat-orbit/learner-5.webp" },
  { key: "f:dragon", source: "fallback", kind: "animal", face: "dragon" },
];

const FACE_IDS = ["dragon", "fox", "panda", "rabbit", "cat", "owl", "bear"];

function toAvatar(learner: LearnerAvatar, source: OrbitSource): OrbitAvatar {
  if (isAvatarPhoto(learner.photo)) return { key: `u:${learner.uid}`, source, kind: "photo", src: learner.photo };
  const face = learner.face && FACE_IDS.includes(learner.face) ? learner.face : learner.face || "panda";
  return { key: `u:${learner.uid}`, source, kind: "face", face };
}

/** Unique by uid (keeping the most recent entry), newest first, hidden profiles dropped. */
export function uniqueLearners(list: readonly LearnerAvatar[] | null | undefined, exclude: Set<string> = new Set()): LearnerAvatar[] {
  const byUid = new Map<string, LearnerAvatar>();
  for (const item of list ?? []) {
    if (!item || typeof item.uid !== "string" || !item.uid || item.hidden || exclude.has(item.uid)) continue;
    const prev = byUid.get(item.uid);
    if (!prev || (item.at ?? 0) > (prev.at ?? 0)) byUid.set(item.uid, item);
  }
  return [...byUid.values()].sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
}

export function selectOrbitLearners(
  roomLearners: readonly LearnerAvatar[] | null | undefined,
  activeLearners: readonly LearnerAvatar[] | null | undefined,
  options: { excludeUids?: Iterable<string> } = {},
): OrbitAvatar[] {
  const exclude = new Set(options.excludeUids ?? []);
  const rooms = uniqueLearners(roomLearners, exclude);
  if (rooms.length >= ORBIT_MAX) return rooms.slice(0, ORBIT_MAX).map((item) => toAvatar(item, "room"));
  if (rooms.length >= ORBIT_MIN) return rooms.map((item) => toAvatar(item, "room"));
  const picked: OrbitAvatar[] = rooms.map((item) => toAvatar(item, "room"));
  const seen = new Set(rooms.map((item) => item.uid));
  for (const item of uniqueLearners(activeLearners, exclude)) {
    if (picked.length >= ORBIT_MIN) break;
    if (seen.has(item.uid)) continue;
    seen.add(item.uid);
    picked.push(toAvatar(item, "active"));
  }
  for (const fallback of ORBIT_FALLBACKS) {
    if (picked.length >= ORBIT_MIN) break;
    picked.push(fallback);
  }
  return picked;
}

/** Split into 2 rings: inner 4 (10–11 avatars) or 5 (12), the rest on the outer ring (6–7). */
export function splitOrbitRings<T>(items: readonly T[]): { inner: T[]; outer: T[] } {
  const innerCount = items.length >= 12 ? 5 : 4;
  return { inner: items.slice(0, innerCount), outer: items.slice(innerCount) };
}
