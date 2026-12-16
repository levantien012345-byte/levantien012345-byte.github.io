"use client";
/**
 * Karaoke highlighting from real word timings (edge-tts WordBoundary, scripts/build-word-timings.py).
 * Timings sit next to each recording: /audio/<id>.json and /audio/slow/<id>.json.
 * The highlight follows the shared lesson <audio> element's currentTime, so it stays in sync at any
 * playback rate and after pause/resume (a held story line freezes the audio, and with it the highlight).
 * When a timing file is missing, the characters light up in proportion to the clip length.
 */
import { useEffect, useState } from "react";
import { vocabClipIdSync } from "./clip-id";
import { takeLessonAudio } from "./speech";

/** [charStart, charEnd, startMs, endMs]: code-point range of the text and when it is spoken in the clip. */
export type WordSpan = [number, number, number, number];
export type WordTiming = { v: number; d: number; w: WordSpan[] };
export type CharRange = [number, number];

/** Lessons with karaoke highlighting: the Level 1 "Mở đầu" topic (l1-00) and L1-1 .. L1-24 and L2-1 .. L2-20. */
export const KARAOKE_LESSONS = new Set<string>(["l1-00", "l1-01", "l1-02", "l1-03", "l1-04", "l1-05", "l1-06", "l1-07", "l1-08", "l1-09", "l1-10", "l1-11", "l1-12", "l1-13", "l1-14", "l1-15", "l1-16", "l1-17", "l1-18", "l1-19", "l1-20", "l1-21", "l1-22", "l1-23", "l1-24", "l2-01", "l2-02", "l2-03", "l2-04", "l2-05", "l2-06", "l2-07", "l2-08", "l2-09", "l2-10", "l2-11", "l2-12", "l2-13", "l2-14", "l2-15", "l2-16", "l2-17", "l2-18", "l2-19", "l2-20"]);

export function karaokeLesson(lessonId?: string | null) {
  return Boolean(lessonId && KARAOKE_LESSONS.has(lessonId));
}

const HAN = /[\u3400-\u9fff]/;
const loading = new Map<string, Promise<WordTiming | null>>();
const loaded = new Map<string, WordTiming | null>();

function key(id: string, slow: boolean) {
  return (slow ? "slow:" : "") + id;
}

export function timingUrl(id: string, slow: boolean) {
  // Timing files are small and always ship with the site itself (the preview keeps non-v2 audio such as
  // l1-00 on the live origin, where no timing files exist).
  return (slow ? "/audio/slow/" : "/audio/") + id + ".json";
}

export function validTiming(value: unknown): value is WordTiming {
  if (!value || typeof value !== "object") return false;
  const timing = value as WordTiming;
  return typeof timing.d === "number" && Array.isArray(timing.w) && timing.w.every((span) => Array.isArray(span) && span.length === 4 && span.every((n) => typeof n === "number"));
}

export function loadWordTiming(text: string, slow = false): Promise<WordTiming | null> {
  const id = vocabClipIdSync(text);
  const k = key(id, slow);
  const pending = loading.get(k);
  if (pending) return pending;
  const task = fetch(timingUrl(id, slow))
    .then((response) => (response.ok ? response.json() : null))
    .then((value) => (validTiming(value) ? value : null))
    .catch(() => null)
    .then((timing) => {
      loaded.set(k, timing);
      return timing;
    });
  loading.set(k, task);
  return task;
}

/** Warm the timing files of a lesson's lines so the first highlight is not late. */
export function preloadWordTimings(texts: string[]) {
  for (const text of texts) {
    void loadWordTiming(text, false);
    void loadWordTiming(text, true);
  }
}

/** Fallback: every Hanzi gets an equal share of the clip (the clip has 0.1 s of padding at both ends). */
export function proportionalTiming(text: string, durationMs: number): WordTiming {
  const chars = [...text];
  const han = chars.map((char, index) => (HAN.test(char) ? index : -1)).filter((index) => index >= 0);
  const start = 100;
  const end = Math.max(start + 1, durationMs - 100);
  const per = han.length ? (end - start) / han.length : 0;
  return { v: 0, d: durationMs, w: han.map((index, k) => [index, index + 1, Math.round(start + k * per), Math.round(start + (k + 1) * per)] as WordSpan) };
}

/** The word being spoken at ms: the last span that has started. Null before the first word. */
export function spanAt(timing: WordTiming, ms: number): CharRange | null {
  let hit: CharRange | null = null;
  for (const span of timing.w) {
    if (span[2] <= ms) hit = [span[0], span[1]];
    else break;
  }
  return hit;
}

const TONE_VOWELS = "aeiouüvāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ";
const SYLLABLE = new RegExp(`(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?[${TONE_VOWELS}]+(?:ng(?![${TONE_VOWELS}])|n(?![${TONE_VOWELS}g]))?(?:r(?![${TONE_VOWELS}]))?`, "giu");

export type PinyinPiece = { text: string; chars: CharRange | null };

/**
 * Split pinyin into syllables and tie each one to its Hanzi (code-point range in hanzi).
 * Erhua (diǎnr) covers its 儿 too. Returns null when syllables and Hanzi do not line up.
 */
export function pinyinPieces(hanzi: string, pinyin: string): PinyinPiece[] | null {
  const chars = [...hanzi];
  const han = chars.map((char, index) => (HAN.test(char) ? index : -1)).filter((index) => index >= 0);
  const pieces: PinyinPiece[] = [];
  let last = 0;
  let k = 0;
  for (const match of pinyin.matchAll(SYLLABLE)) {
    const at = match.index ?? 0;
    if (at > last) pieces.push({ text: pinyin.slice(last, at), chars: null });
    if (k >= han.length) return null;
    const start = han[k];
    let end = start + 1;
    k += 1;
    const word = match[0].toLowerCase();
    if (word.length > 2 && word.endsWith("r") && !/^[eēéěè]r$/.test(word) && chars[han[k]] === "儿") {
      end = han[k] + 1;
      k += 1;
    }
    pieces.push({ text: match[0], chars: [start, end] });
    last = at + match[0].length;
  }
  if (last < pinyin.length) pieces.push({ text: pinyin.slice(last), chars: null });
  return k === han.length ? pieces : null;
}

export function overlaps(a: CharRange | null, b: CharRange | null) {
  return Boolean(a && b && a[0] < b[1] && b[0] < a[1]);
}

/** Where the shared lesson audio is in this text's clip, or null when it is playing something else. */
export function clipMs(text: string): { ms: number; slow: boolean; durationMs: number; ended: boolean } | null {
  const audio = takeLessonAudio();
  if (!audio || !text) return null;
  if (audio.dataset.clipId !== vocabClipIdSync(text) || audio.dataset.clipSrc !== audio.src) return null;
  const durationMs = Number.isFinite(audio.duration) ? audio.duration * 1000 : 0;
  return { ms: audio.currentTime * 1000, slow: audio.dataset.clipSlow === "1", durationMs, ended: audio.ended };
}

/**
 * Code-point range of the word being spoken in text right now, following the lesson audio.
 * undefined: this text's clip is not on the lesson audio (or it has ended); null: on, before the first word.
 */
export function rangeNow(text: string): CharRange | null | undefined {
  const at = clipMs(text);
  if (!at || at.ended) return undefined;
  if (at.ms <= 0) return null;
  const k = key(vocabClipIdSync(text), at.slow);
  if (!loaded.has(k)) void loadWordTiming(text, at.slow);
  const timing = loaded.get(k) ?? (at.durationMs ? proportionalTiming(text, at.durationMs) : null);
  return timing ? spanAt(timing, at.ms) : null;
}

/** React hook: the highlighted range of text while its clip is on the lesson audio (see rangeNow). */
export function useClipKaraoke(text: string, enabled: boolean): CharRange | null | undefined {
  const [state, setState] = useState<{ text: string; range: CharRange | null | undefined }>({ text: "", range: undefined });
  useEffect(() => {
    if (!enabled || !text) return;
    void loadWordTiming(text, false);
    let frame = 0;
    let current = "";
    const tick = () => {
      const next = rangeNow(text);
      const label = next === undefined ? "off" : next ? next.join(":") : "";
      if (label !== current) {
        current = label;
        setState({ text, range: next });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text, enabled]);
  return enabled && text && state.text === text ? state.range : undefined;
}

/** Hanzi with the spoken word lit (range from useClipKaraoke). */
export function karaokeChars(text: string, range: CharRange | null | undefined) {
  return [...text].map((char, index) => ({ char, index, on: Boolean(range && HAN.test(char) && index >= range[0] && index < range[1]) }));
}
