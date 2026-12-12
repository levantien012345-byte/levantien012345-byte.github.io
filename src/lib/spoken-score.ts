import { pinyin } from "pinyin-pro";

export type HeardMark = "good" | "bad";

const HAN = /[\u3400-\u9fff]/;

/** Hanzi only. Punctuation and spaces do not count. */
export function hanziOf(text: string) {
  return [...text].filter((char) => HAN.test(char));
}

/** One toneless pinyin syllable per hanzi. Offline, from the bundled dictionary. */
export function bareSyllables(text: string) {
  const hans = hanziOf(text).join("");
  if (!hans) return [];
  const list = pinyin(hans, { toneType: "none", type: "array", nonZh: "removed" });
  return Array.isArray(list) ? list.map((item) => item.toLowerCase()) : [];
}

export function levenshtein(left: string[], right: string[]) {
  const rows = left.length + 1;
  const cols = right.length + 1;
  const grid = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (let row = 0; row < rows; row += 1) grid[row][0] = row;
  for (let col = 0; col < cols; col += 1) grid[0][col] = col;
  for (let row = 1; row < rows; row += 1) {
    for (let col = 1; col < cols; col += 1) {
      const cost = left[row - 1] === right[col - 1] ? 0 : 1;
      grid[row][col] = Math.min(grid[row - 1][col] + 1, grid[row][col - 1] + 1, grid[row - 1][col - 1] + cost);
    }
  }
  return grid[rows - 1][cols - 1];
}

const INITIALS = ["zh", "ch", "sh", "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "r", "z", "c", "s"];

/** Toneless pinyin syllable as initial + final, with y/w spellings and ü written out (yu -> v, wei -> ui, xue -> xve). */
export function splitSyllable(raw: string) {
  let syllable = raw.toLowerCase().replace(/ü|u:/g, "v").replace(/[^a-z]/g, "");
  if (syllable.startsWith("y")) {
    const rest = syllable.slice(1);
    syllable = rest.startsWith("u") ? "v" + rest.slice(1) : rest.startsWith("i") ? rest : "i" + rest;
  } else if (syllable.startsWith("w")) {
    const rest = syllable.slice(1);
    syllable = rest.startsWith("u") ? rest : "u" + rest;
  }
  const initial = INITIALS.find((item) => syllable.startsWith(item)) ?? "";
  let final = syllable.slice(initial.length);
  if ((initial === "j" || initial === "q" || initial === "x") && final.startsWith("u")) final = "v" + final.slice(1);
  if (final === "uei") final = "ui";
  if (final === "iou") final = "iu";
  if (final === "uen") final = "un";
  return { initial, final };
}

function pairKey(left: string, right: string) {
  return left < right ? left + "|" + right : right + "|" + left;
}

function closeKey(pair: string) {
  const [left, right] = pair.split("|");
  return pairKey(left, right);
}

/** Initials Vietnamese learners mix up and that the phone often hears for each other. */
const CLOSE_INITIALS = new Map<string, number>([
  ...["x|sh", "s|x", "s|sh", "c|q", "ch|q", "c|ch", "j|zh", "j|z", "z|zh", "l|r", "l|n"].map((key) => [closeKey(key), 0.75] as const),
  ...["b|p", "d|t", "g|k", "j|q", "c|z", "ch|zh", "q|x", "j|x", "f|h", "h|k"].map((key) => [closeKey(key), 0.55] as const),
]);

/** Finals that sound alike (front/back nasals, ü/u, ue/ui...). */
const CLOSE_FINALS = new Map<string, number>(
  ["an|ang", "en|eng", "in|ing", "ian|iang", "uan|uang", "ve|ui", "ve|ei", "ui|ei", "u|v", "i|ie", "o|uo", "eng|ong", "in|ian", "un|vn", "van|uan", "e|ie", "ve|ie"].map((key) => [closeKey(key), 0.75] as const),
);

function initialSimilarity(left: string, right: string) {
  if (left === right) return 1;
  return CLOSE_INITIALS.get(pairKey(left, right)) ?? 0;
}

function finalSimilarity(left: string, right: string) {
  if (left === right) return 1;
  const close = CLOSE_FINALS.get(pairKey(left, right));
  if (close != null) return close;
  const span = Math.max(left.length, right.length);
  if (!span) return 1;
  return (1 - levenshtein([...left], [...right]) / span) * 0.5;
}

/**
 * 0..1 likeness of two toneless syllables: the same syllable is 1, a close initial/final mix-up (xue / shui,
 * sheng / shen) keeps most of it, and anything below half counts as a different syllable (0).
 */
export function syllableSimilarity(left: string, right: string) {
  if (left === right) return 1;
  const a = splitSyllable(left);
  const b = splitSyllable(right);
  if (a.initial + a.final === b.initial + b.final) return 1;
  const raw = initialSimilarity(a.initial, b.initial) * 0.45 + finalSimilarity(a.final, b.final) * 0.55;
  return raw < 0.5 ? 0 : raw;
}

/** Levenshtein over syllables where swapping two close syllables costs less than 1. */
export function soundDistance(left: string[], right: string[]) {
  const rows = left.length + 1;
  const cols = right.length + 1;
  const grid = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (let row = 0; row < rows; row += 1) grid[row][0] = row;
  for (let col = 0; col < cols; col += 1) grid[0][col] = col;
  for (let row = 1; row < rows; row += 1) {
    for (let col = 1; col < cols; col += 1) {
      const cost = 1 - syllableSimilarity(left[row - 1], right[col - 1]);
      grid[row][col] = Math.min(grid[row - 1][col] + 1, grid[row][col - 1] + 1, grid[row - 1][col - 1] + cost);
    }
  }
  return grid[rows - 1][cols - 1];
}

function soundSimilarity(left: string[], right: string[]) {
  const span = Math.max(left.length, right.length);
  if (!span) return 1;
  return Math.max(0, 1 - soundDistance(left, right) / span);
}

function similarity(left: string[], right: string[]) {
  const span = Math.max(left.length, right.length);
  if (!span) return 1;
  return 1 - levenshtein(left, right) / span;
}

function align(target: string[], heard: string[], targetSound: string[], heardSound: string[]) {
  const onTarget = target.map(() => "bad" as HeardMark);
  const onHeard = heard.map(() => "bad" as HeardMark);
  let cursor = 0;
  for (let index = 0; index < heard.length; index += 1) {
    let found = -1;
    const end = Math.min(target.length, cursor + 3);
    for (let at = cursor; at < end; at += 1) {
      const sameChar = heard[index] === target[at];
      const sameSound = Boolean(heardSound[index] && heardSound[index] === targetSound[at]);
      if (sameChar || sameSound) {
        found = at;
        break;
      }
    }
    if (found < 0) continue;
    onHeard[index] = "good";
    onTarget[found] = "good";
    cursor = found + 1;
  }
  return { targetMarks: onTarget, heardMarks: onHeard };
}

/** Hanzi share of the score; the rest is how close the toneless pinyin sounds. */
export const HANZI_WEIGHT = 0.2;
/** Lowest score for a reading whose toneless pinyin is exactly right but the phone wrote other hanzi. */
export const HOMOPHONE_FLOOR = 85;

/**
 * 0–100. Build 16: 20% hanzi edit distance, 80% graded pinyin likeness (close syllables such as xue/shui
 * are partial credit, not 0). Same toneless pinyin with other hanzi scores at least 85; exact is 100.
 */
export function scoreSpoken(target: string, heard: string) {
  const targetHan = hanziOf(target);
  const heardHan = hanziOf(heard);
  const transcript = heardHan.join("");
  if (!targetHan.length || !heardHan.length) {
    return { score: 0, transcript, marks: heardHan.map(() => "bad" as HeardMark), targetMarks: targetHan.map(() => "bad" as HeardMark) };
  }
  const targetSound = bareSyllables(target);
  const heardSound = bareSyllables(heard);
  const hanzi = similarity(targetHan, heardHan);
  const sound = soundSimilarity(targetSound, heardSound);
  let score = Math.round(Math.max(0, Math.min(100, (hanzi * HANZI_WEIGHT + sound * (1 - HANZI_WEIGHT)) * 100)));
  const exact = hanzi === 1;
  if (!exact && targetSound.length && targetSound.join(" ") === heardSound.join(" ")) score = Math.max(score, HOMOPHONE_FLOOR);
  if (!exact) score = Math.min(score, 99);
  const aligned = align(targetHan, heardHan, targetSound, heardSound);
  return { score, transcript, marks: aligned.heardMarks, targetMarks: aligned.targetMarks };
}
