import { pinyin } from "pinyin-pro";

/**
 * Pilot switch. Add a lesson id here to show textbook pinyin under
 * Câu vận dụng. Leave every other lesson off until that rollout.
 */
export const USAGE_PINYIN_LESSONS = new Set(["l1-01"]);

export function usagePinyinEnabled(lessonId?: string) {
  return Boolean(lessonId && USAGE_PINYIN_LESSONS.has(lessonId));
}

export type PinyinPiece = { text: string; highlight: boolean; tight?: boolean };

const HAN = /[\u3400-\u9fff]/;

/** Textbook readings where the character dictionary tone is not the word's tone. */
const WORD_SYLLABLES: Array<[string, string[]]> = [
  ["名字", ["míng", "zi"]],
  ["学生", ["xué", "sheng"]],
];

/** 得 stays dé inside these words. Everywhere else a sandwiched 得 is the particle de. */
const DE_WORDS = ["得到", "获得", "值得", "得意", "得知", "得分", "得失", "得体", "得罪", "得奖", "得病", "取得", "得力", "得当", "难得", "心得"];

const DE_PARTICLE_NEXT = new Set([..."很太不更最真多好快慢对清完早晚高低大小远近长短"]);
const DEI_PREV = new Set(["我", "你", "他", "她", "它", "您", "谁"]);

const PUNCT: Record<string, string> = {
  "。": ".",
  "？": "?",
  "！": "!",
  "，": ",",
  "、": ",",
  "：": ":",
  "；": ";",
  "…": "…",
};

const PINYIN_OPTS = { toneType: "symbol" as const, type: "array" as const, toneSandhi: false, nonZh: "consecutive" as const, segmentit: 2 as const };

function readings(sentence: string) {
  const chars = Array.from(sentence);
  const raw = pinyin(sentence, PINYIN_OPTS);
  const syllables = Array.isArray(raw) && raw.length === chars.length
    ? [...raw]
    : chars.map((char) => {
      const one = pinyin(char, { ...PINYIN_OPTS, type: "string" });
      return typeof one === "string" ? one : char;
    });
  for (const [word, sounds] of WORD_SYLLABLES) {
    let from = 0;
    while (from < chars.length) {
      const slice = chars.slice(from, from + word.length).join("");
      if (slice === word) {
        sounds.forEach((sound, offset) => {
          syllables[from + offset] = sound;
        });
        from += word.length;
      } else {
        from += 1;
      }
    }
  }
  for (let index = 0; index < chars.length; index += 1) {
    if (chars[index] !== "得") continue;
    const prev = chars[index - 1] ?? "";
    const next = chars[index + 1] ?? "";
    if (DE_WORDS.includes(chars[index] + next) || DE_WORDS.includes(prev + chars[index])) continue;
    if (DE_PARTICLE_NEXT.has(next) || (HAN.test(prev) && HAN.test(next) && !DEI_PREV.has(prev))) {
      syllables[index] = "de";
      continue;
    }
    if (DEI_PREV.has(prev) && HAN.test(next)) syllables[index] = "děi";
  }
  return { chars, syllables };
}

function capitalize(text: string) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/** Syllables under a usage sentence. The learned word is marked for the orange highlight. */
export function usagePinyinPieces(sentence: string, focus = ""): PinyinPiece[] {
  const { chars, syllables } = readings(sentence);
  const spans: Array<[number, number]> = [];
  if (focus) {
    let from = 0;
    while (from < sentence.length) {
      const at = sentence.indexOf(focus, from);
      if (at < 0) break;
      spans.push([at, at + focus.length]);
      from = at + focus.length;
    }
  }
  const pieces: PinyinPiece[] = [];
  let started = false;
  chars.forEach((char, index) => {
    if (!HAN.test(char)) {
      const mark = PUNCT[char] ?? char;
      if (!mark.trim()) return;
      pieces.push({ text: mark, highlight: false, tight: true });
      return;
    }
    const sound = syllables[index] || char;
    const text = started ? sound : capitalize(sound);
    started = true;
    const highlight = spans.some(([start, end]) => index >= start && index < end);
    pieces.push({ text, highlight });
  });
  return pieces;
}

export function usagePinyinText(sentence: string, focus = "") {
  return usagePinyinPieces(sentence, focus).map((piece, index) => `${index > 0 && !piece.tight ? " " : ""}${piece.text}`).join("");
}
