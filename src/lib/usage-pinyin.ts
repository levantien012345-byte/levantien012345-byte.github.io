import { pinyin } from "pinyin-pro";

/** Levels 1–7. Every Câu vận dụng screen, including the tone lesson and later rounds. */
export function usagePinyinEnabled(lessonId?: string) {
  return Boolean(lessonId && /^l[1-7]-/.test(lessonId));
}

export type PinyinPiece = { text: string; highlight: boolean; tight?: boolean };

const HAN = /[\u3400-\u9fff]/;

/**
 * Textbook readings where the character dictionary tone is not the word's tone.
 * Longer words are applied first so 不客气 wins over 客气.
 */
const WORD_SYLLABLES: Array<[string, string[]]> = ([
  ["不客气", ["bù", "kè", "qi"]],
  ["名字", ["míng", "zi"]],
  ["学生", ["xué", "sheng"]],
  ["清楚", ["qīng", "chu"]],
  ["明白", ["míng", "bai"]],
  ["谢谢", ["xiè", "xie"]],
  ["麻烦", ["má", "fan"]],
  ["朋友", ["péng", "you"]],
  ["地方", ["dì", "fang"]],
  ["早上", ["zǎo", "shang"]],
  ["晚上", ["wǎn", "shang"]],
  ["时候", ["shí", "hou"]],
  ["告诉", ["gào", "su"]],
  ["耽误", ["dān", "wu"]],
  ["起来", ["qǐ", "lai"]],
  ["左边", ["zuǒ", "bian"]],
  ["还是", ["hái", "shi"]],
  ["走走", ["zǒu", "zou"]],
  ["好好", ["hǎo", "hāo"]],
  ["多少", ["duō", "shao"]],
  ["知道", ["zhī", "dao"]],
  ["肚子", ["dù", "zi"]],
  ["袋子", ["dài", "zi"]],
  ["裤子", ["kù", "zi"]],
  ["鞋子", ["xié", "zi"]],
  ["裙子", ["qún", "zi"]],
  ["帽子", ["mào", "zi"]],
  ["箱子", ["xiāng", "zi"]],
  ["妻子", ["qī", "zi"]],
  ["年假", ["nián", "jià"]],
  ["补觉", ["bǔ", "jiào"]],
  ["去过", ["qù", "guo"]],
  ["客气", ["kè", "qi"]],
] as Array<[string, string[]]>).sort((left, right) => right[0].length - left[0].length);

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
  for (let index = 0; index < chars.length; index += 1) {
    const char = chars[index];
    const prev = chars[index - 1] ?? "";
    const next = chars[index + 1] ?? "";
    if (char === "谁") syllables[index] = "shéi";
    if (char === "个" && !"性别体子".includes(next)) syllables[index] = "ge";
    if (char === "里" && HAN.test(prev) && !"这那哪阿".includes(prev)) syllables[index] = "li";
    if (char === "空" && prev === "有") syllables[index] = "kòng";
    if (char === "儿") {
      const family = next === "子" || next === "童" || next === "科" || next === "歌" || prev === "女" || prev === "幼";
      if (!family && HAN.test(prev)) syllables[index] = "er";
    }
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
