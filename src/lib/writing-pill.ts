/**
 * v36: the Tập viết info pill (character, pinyin, meaning) that replaces the top "Nghe chữ" speaker
 * in a lesson's writing deck. The standalone /viet/luyen/ pad keeps its own speaker button.
 */
import { pinyin as toPinyin } from "pinyin-pro";
import { lookupGloss } from "./intro-lexicon";
import { pinyinPieces } from "./word-timing";

export type WritingPill = { char: string; pinyin: string; meaning: string };

const HAN_RE = /[\u3400-\u9fff]/;

/** Where each pad shows its speaker / info pill. Exactly one audio button on every writing screen. */
export function writingPadAudio(mode: "lesson" | "standalone") {
  return mode === "lesson"
    ? { topSpeak: false, infoPill: true, bottomSpeak: true }
    : { topSpeak: true, infoPill: false, bottomSpeak: false };
}

/** Pinyin of one character in its lesson word: the word's own syllable first (handles 多音字), then the dictionary, then pinyin-pro. */
export function charPinyinInWord(char: string, word: string, wordPinyin: string) {
  const pieces = wordPinyin ? pinyinPieces(word, wordPinyin) : null;
  if (pieces) {
    const at = [...word].indexOf(char);
    const hit = at >= 0 ? pieces.find((piece) => piece.chars && at >= piece.chars[0] && at < piece.chars[1]) : undefined;
    if (hit?.text) return hit.text.toLowerCase();
  }
  const gloss = lookupGloss(char);
  if (gloss?.pinyin) return gloss.pinyin;
  return toPinyin(char, { toneType: "symbol" });
}

/** Meaning of the character itself when the dictionary knows it; otherwise the meaning of the lesson word it comes from. */
export function charMeaning(char: string, word: string, wordMeaning: string) {
  const gloss = lookupGloss(char);
  if (gloss?.vi?.trim()) return gloss.vi.trim();
  return wordMeaning;
}

export function writingPill(item: { char: string; sample: string; pinyin: string; meaning: string }): WritingPill {
  const chars = [...item.sample].filter((char) => HAN_RE.test(char));
  const single = chars.length <= 1;
  return {
    char: item.char,
    pinyin: single && item.pinyin ? item.pinyin : charPinyinInWord(item.char, item.sample, item.pinyin),
    meaning: single ? item.meaning : charMeaning(item.char, item.sample, item.meaning),
  };
}
