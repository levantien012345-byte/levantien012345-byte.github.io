/**
 * v36: breakdown of a Ngữ pháp "Cấu trúc" chip (Hanzi, pinyin, meaning, part of speech, usage)
 * and the per-character karaoke step for the "Ví dụ" sentence.
 */
import { pinyin as toPinyin } from "pinyin-pro";
import { lookupGloss } from "./intro-lexicon";
import { L1_NOTES } from "./l1-notes";
import { L2_NOTES } from "./l2-notes";
import { L3_01_NOTES } from "./l3-01-notes";
import { L4_NOTES } from "./l4-notes";
import { pinyinPieces } from "./word-timing";

export const HAN_RE = /[\u3400-\u9fff]/;

export type GrammarChipInfo = {
  /** Text shown big on the card (the chip label, or the tone's example character). */
  hanzi: string;
  /** Chinese to play when the card's speaker is tapped. */
  speak: string;
  pinyin: string;
  /** Vietnamese meaning; the caller translates it with text(). */
  meaning: string;
  /** The meaning split into separately translatable Vietnamese pieces. */
  meaningParts: string[];
  /** Vietnamese part of speech ("" when unknown). */
  pos: string;
  /** Vietnamese usage note ("" when none is known). */
  usage: string;
  usageTh?: string;
  /** A lesson example that uses this chip, shown when there is no usage note. */
  example?: { hanzi: string; vi: string; th?: string };
};

export type ChipExample = { hanzi: string; vi: string; th?: string };

const TONE_SAMPLE = [
  { char: "妈", pinyin: "mā" },
  { char: "麻", pinyin: "má" },
  { char: "马", pinyin: "mǎ" },
  { char: "骂", pinyin: "mà" },
];

const TONE_USAGE: Record<number, { usage: string; usageTh: string }> = {
  1: { usage: "Thanh 1 cao và bằng, giữ giọng ở mức cao từ đầu đến cuối, như trong “妈 (mā)”.", usageTh: "เสียง 1 สูงและราบ รักษาระดับเสียงสูงตั้งแต่ต้นจนจบ เช่น “妈 (mā)”" },
  2: { usage: "Thanh 2 đi lên, giọng nâng từ giữa lên cao, giống dấu sắc tiếng Việt, như trong “麻 (má)”.", usageTh: "เสียง 2 ขึ้น จากระดับกลางขึ้นไปสูง คล้ายไม้เอกขึ้น เช่น “麻 (má)”" },
  3: { usage: "Thanh 3 hạ rồi nâng, giọng xuống thấp rồi mới nâng lên, như trong “马 (mǎ)”.", usageTh: "เสียง 3 ลงแล้วขึ้น เสียงลงต่ำก่อนแล้วค่อยขึ้น เช่น “马 (mǎ)”" },
  4: { usage: "Thanh 4 đi xuống, giọng rơi nhanh từ cao xuống thấp, giống dấu nặng tiếng Việt, như trong “骂 (mà)”.", usageTh: "เสียง 4 ลง เสียงตกลงอย่างรวดเร็วจากสูงลงต่ำ เช่น “骂 (mà)”" },
};

/** Pinyin of a chip with no dictionary entry: from the lesson lines that contain it, else pinyin-pro. */
function fallbackPinyin(label: string, lines: { hanzi: string; pinyin: string }[]) {
  const han = [...label].filter((char) => HAN_RE.test(char)).join("");
  if (!han) return "";
  for (const line of lines) {
    const pieces = line.pinyin ? pinyinPieces(line.hanzi, line.pinyin) : null;
    if (!pieces) continue;
    const chars = [...line.hanzi];
    const start = indexOfChars(chars, [...han]);
    if (start < 0) continue;
    const end = start + [...han].length;
    const syllables = pieces.filter((piece) => piece.chars && piece.chars[0] >= start && piece.chars[1] <= end).map((piece) => piece.text);
    if (syllables.length === [...han].length) return lowerFirst(syllables.join(" "));
  }
  return lowerFirst(toPinyin(han, { toneType: "symbol" }));
}

function lowerFirst(value: string) {
  return value.charAt(0).toLowerCase() + value.slice(1);
}

function indexOfChars(chars: string[], needle: string[]) {
  for (let i = 0; i + needle.length <= chars.length; i += 1) {
    if (needle.every((char, k) => chars[i + k] === char)) return i;
  }
  return -1;
}

function plainPinyin(value: string) {
  // Dictionary pinyin is written without spaces ("búyào"); keep it readable as stored.
  return value.trim();
}

export function grammarChipInfo(
  chip: { label: string; hint: string },
  context: { lessonId?: string; lines?: { hanzi: string; pinyin: string; vi?: string; th?: string }[]; examples?: ChipExample[] } = {},
): GrammarChipInfo {
  const label = chip.label.trim();
  const gloss = lookupGloss(label);
  const level = context.lessonId?.slice(0, 2) ?? "";
  const note = level === "l2" ? L2_NOTES[label] ?? L1_NOTES[label]
    : level === "l1" ? L1_NOTES[label] ?? L2_NOTES[label]
    : level === "l3" ? L3_01_NOTES[label] ?? L4_NOTES[label] ?? L2_NOTES[label] ?? L1_NOTES[label]
    : level === "l4" ? L4_NOTES[label] ?? L3_01_NOTES[label] ?? L2_NOTES[label] ?? L1_NOTES[label]
    : L1_NOTES[label] ?? L2_NOTES[label] ?? L3_01_NOTES[label] ?? L4_NOTES[label];
  const pinyin = gloss?.pinyin ? plainPinyin(gloss.pinyin) : fallbackPinyin(label, [...(context.lines ?? []), ...(context.examples ?? []).map((example) => ({ hanzi: example.hanzi, pinyin: "" }))]);
  // The chip hint is the meaning in this lesson; add the dictionary meaning when it says something more.
  const hint = chip.hint.trim();
  const dict = gloss?.vi?.trim() ?? "";
  const parts = [hint];
  if (dict && !hint.toLowerCase().includes(dict.toLowerCase()) && !dict.toLowerCase().includes(hint.toLowerCase())) parts.push(dict);
  const meaning = parts.filter(Boolean).join(", ");
  const usage = note?.usage ?? (gloss?.usage || "");
  const han = [...label].filter((char) => HAN_RE.test(char)).join("");
  // "一……就" is split in the sentence, so look for its first piece.
  const needle = label.includes("…") ? ([...label.split("…")[0]].filter((char) => HAN_RE.test(char)).join("") || han) : han;
  const pool: ChipExample[] = [...(context.examples ?? []), ...(context.lines ?? []).map((line) => ({ hanzi: line.hanzi, vi: line.vi ?? "", th: line.th }))];
  const example = !usage && needle ? pool.find((item) => item.vi && item.hanzi.includes(needle)) : undefined;
  return {
    hanzi: label,
    speak: han || label,
    pinyin,
    meaning,
    meaningParts: parts.filter(Boolean),
    pos: gloss?.pos && gloss.pos !== "chữ" && gloss.pos !== "từ" ? gloss.pos : "",
    usage,
    usageTh: note?.usageTh,
    ...(example ? { example } : {}),
  };
}

export function toneChipInfo(tone: { tone: number; label: string; hint: string }): GrammarChipInfo {
  const sample = TONE_SAMPLE[tone.tone - 1] ?? TONE_SAMPLE[0];
  const usage = TONE_USAGE[tone.tone];
  return {
    hanzi: sample.char,
    speak: sample.char,
    pinyin: sample.pinyin,
    meaning: tone.hint,
    meaningParts: [tone.hint],
    pos: tone.label,
    usage: usage?.usage ?? "",
    usageTh: usage?.usageTh,
  };
}

/** Index (among the Hanzi only) of the character being spoken at this fraction of the clip; -1 before, count when done. */
export function karaokeIndexAt(fraction: number, count: number) {
  if (count <= 0 || !(fraction > 0)) return -1;
  if (fraction >= 1) return count;
  return Math.min(count - 1, Math.floor(fraction * count));
}

export function hanziOrdinals(text: string) {
  const chars = [...text];
  const ordinal = new Map<number, number>();
  let k = 0;
  chars.forEach((char, index) => {
    if (HAN_RE.test(char)) ordinal.set(index, k++);
  });
  return { chars, ordinal, count: k };
}

/** Meanings for higher-level (L5–L7) pattern pieces that the dictionary does not list. */
export const PATTERN_PIECE_MEANING: Record<string, string> = {
  "凡是": "hễ là, phàm là",
  "越往": "càng về phía",
  "怪不得": "thảo nào, hèn gì",
  "不是": "không phải",
  "而是": "mà là",
  "要么": "hoặc là",
  "不可": "không thể không, phải",
  "只好": "đành phải",
  "变成": "biến thành",
  "也要": "cũng phải",
  "一边": "vừa",
  "何苦": "việc gì phải, hà tất",
  "要不要": "có nên ... không",
  "恍然大悟": "bỗng hiểu ra",
  "从早到晚": "từ sáng đến tối",
  "越来越": "càng ngày càng",
  "的话": "nếu ... thì",
  "多亏": "may nhờ, nhờ có",
  "看来": "xem ra, có vẻ",
  "或是": "hoặc là",
  "就要": "sắp",
  "离不开": "không thể thiếu, không rời được",
  "动不动就": "hễ một tí là",
  "也不": "cũng không",
  "把": "đem (giới từ 把)",
};

export type PatternPiece = { label: string; hint: string };

/** Split a higher-level grammar pattern ("凡是……，都……") into its Hanzi structure pieces. */
export function patternPieces(pattern: string, title = ""): PatternPiece[] {
  const pieces = pattern
    .split(/[…\.。,，、\s\?？!！\/\+]+/)
    .map((part) => [...part].filter((char) => HAN_RE.test(char)).join(""))
    .filter(Boolean);
  const unique = pieces.length ? pieces : [[...pattern].filter((char) => HAN_RE.test(char)).join("")].filter(Boolean);
  return unique.map((label) => {
    const gloss = lookupGloss(label);
    const hint = PATTERN_PIECE_MEANING[label] ?? gloss?.vi?.trim() ?? (unique.length === 1 ? title : "");
    return { label, hint };
  });
}

/** Breakdown for a higher-level pattern chip: dictionary/piece meaning, and the lesson explanation as usage. */
export function patternChipInfo(piece: PatternPiece, lesson: { id: string; explain: { vi: string; th?: string }; examples: { hanzi: string; pinyin: string; meaning: { vi: string; th?: string } }[] }): GrammarChipInfo {
  const base = grammarChipInfo({ label: piece.label, hint: piece.hint }, {
    lessonId: lesson.id,
    lines: lesson.examples.map((example) => ({ hanzi: example.hanzi, pinyin: example.pinyin, vi: example.meaning.vi, th: example.meaning.th })),
    examples: lesson.examples.map((example) => ({ hanzi: example.hanzi, vi: example.meaning.vi, th: example.meaning.th })),
  });
  // A curated pattern meaning stands alone; the dictionary sense of the character can differ (把 "nắm").
  if (PATTERN_PIECE_MEANING[piece.label]) return { ...base, meaning: piece.hint, meaningParts: [piece.hint], usage: lesson.explain.vi, usageTh: lesson.explain.th, example: undefined };
  return { ...base, usage: lesson.explain.vi, usageTh: lesson.explain.th, example: undefined };
}
