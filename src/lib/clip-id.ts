import { sha256Hex } from "./sha256";
import { V2_AUDIO_IDS, V2_CLIP_LESSONS } from "./v2-media";

/**
 * Preview builds only (NEXT_PUBLIC_V2_LOCAL_MEDIA=1): the v2 lessons' new audio and clips come from the preview
 * site itself while every other file comes from NEXT_PUBLIC_AUDIO_ORIGIN / NEXT_PUBLIC_CLIP_L* (the live site).
 */
const v2Local = process.env.NEXT_PUBLIC_V2_LOCAL_MEDIA === "1";

/** Lessons whose Từ vựng cards play bundled files instead of speechSynthesis. */
export const VOCAB_CLIP_LESSONS = new Set([
  ...Array.from({ length: 25 }, (_, index) => `l1-${String(index).padStart(2, "0")}`),
  ...Array.from({ length: 24 }, (_, index) => `l2-${String(index + 1).padStart(2, "0")}`),
  ...Array.from({ length: 24 }, (_, index) => `l3-${String(index + 1).padStart(2, "0")}`),
  ...Array.from({ length: 24 }, (_, index) => `l4-${String(index + 1).padStart(2, "0")}`),
]);

/**
 * Stable file id for the exact string passed to speak().
 * SHA-256 of the UTF-8 text, first 16 hex characters. No newline.
 * File: /audio/<id>.mp3
 */
/** Same id as the async helper, available inside a tap before any await. */
export function vocabClipIdSync(text: string) {
  return sha256Hex(new TextEncoder().encode(text)).slice(0, 16);
}

export async function vocabClipId(text: string) {
  return vocabClipIdSync(text);
}

const audioOrigin = process.env.NEXT_PUBLIC_AUDIO_ORIGIN ?? "";
const slowOrigin = process.env.NEXT_PUBLIC_SLOW_ORIGIN || audioOrigin;

export function vocabClipUrl(id: string) {
  return `${v2Local && V2_AUDIO_IDS.has(id) ? "" : audioOrigin}/audio/${id}.mp3`;
}

/** Same id as the normal clip. A missing file falls back to slow speech. */
export function vocabSlowUrl(id: string) {
  return `${v2Local && V2_AUDIO_IDS.has(id) ? "" : slowOrigin}/audio/slow/${id}.mp3`;
}

export function vocabPackUrl(file: string) {
  return `${audioOrigin}/audio/${file}`;
}

export function slowPackUrl(file: string) {
  return `${slowOrigin}/audio/slow/${file}`;
}

/** Empty unless a preview hosts that level's clips on another origin. */
export function clipOrigin(lessonId: string) {
  if (v2Local && V2_CLIP_LESSONS.has(lessonId)) return "";
  if (lessonId.startsWith("l1")) return process.env.NEXT_PUBLIC_CLIP_L1 ?? "";
  if (lessonId.startsWith("l2")) return process.env.NEXT_PUBLIC_CLIP_L2 ?? "";
  if (lessonId.startsWith("l3")) return process.env.NEXT_PUBLIC_CLIP_L3 ?? "";
  if (lessonId.startsWith("l4")) return process.env.NEXT_PUBLIC_CLIP_L4 ?? "";
  return "";
}
