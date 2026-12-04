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

/**
 * 0–100. Half the score is hanzi edit distance, half is toneless pinyin,
 * so a near-homophone is not a zero and not a perfect match.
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
  const blended = similarity(targetHan, heardHan) * 0.5 + similarity(targetSound, heardSound) * 0.5;
  const score = Math.round(Math.max(0, Math.min(100, blended * 100)));
  const aligned = align(targetHan, heardHan, targetSound, heardSound);
  return { score, transcript, marks: aligned.heardMarks, targetMarks: aligned.targetMarks };
}
