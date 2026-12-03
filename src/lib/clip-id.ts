import { sha256Hex } from "./sha256";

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

export function vocabClipUrl(id: string) {
  return `/audio/${id}.mp3`;
}

/** Same id as the normal clip. A missing file falls back to slow speech. */
export function vocabSlowUrl(id: string) {
  return `/audio/slow/${id}.mp3`;
}
