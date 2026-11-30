import { segmentIntro } from "./intro-lexicon";
import { isHan } from "./learn";

export type Syllable = { bare: string; tone: number };
type CharMark = "good" | "bad" | "unknown";

const TONE_MARKS: Record<string, [string, number]> = {
  ā: ["a", 1], á: ["a", 2], ǎ: ["a", 3], à: ["a", 4],
  ē: ["e", 1], é: ["e", 2], ě: ["e", 3], è: ["e", 4],
  ī: ["i", 1], í: ["i", 2], ǐ: ["i", 3], ì: ["i", 4],
  ō: ["o", 1], ó: ["o", 2], ǒ: ["o", 3], ò: ["o", 4],
  ū: ["u", 1], ú: ["u", 2], ǔ: ["u", 3], ù: ["u", 4],
  ǖ: ["v", 1], ǘ: ["v", 2], ǚ: ["v", 3], ǜ: ["v", 4],
  ü: ["v", 0],
};

/** A correct syllable with the right tone is worth a full point; the right syllable with the wrong tone is partial. */
const TONE_MATCH = 1;
const TONE_MISS = 0.55;

function isCoda(buffer: string, char: string) {
  if (char === "n" && !/[ngr]$/.test(buffer)) return true;
  if (char === "g" && /n$/.test(buffer)) return true;
  if (char === "r" && !/r$/.test(buffer)) return true;
  return false;
}

/** Split a pinyin string such as "zǎofàn" into one syllable per character. */
export function splitPinyin(raw: string): Syllable[] {
  const syllables: Syllable[] = [];
  let buffer = "";
  let tone = 0;
  const flush = () => {
    if (!buffer) return;
    syllables.push({ bare: buffer, tone });
    buffer = "";
    tone = 0;
  };
  for (const original of raw.toLowerCase().replace(/u:/g, "ü")) {
    if (/\s|[^\u00c0-\u024f\u1e00-\u1effa-zü0-9]/i.test(original) && !TONE_MARKS[original]) {
      flush();
      continue;
    }
    const marked = TONE_MARKS[original];
    if (marked) {
      buffer += marked[0];
      if (marked[1]) tone = marked[1];
      continue;
    }
    if (/[1-5]/.test(original)) {
      tone = original === "5" ? 0 : Number(original);
      flush();
      continue;
    }
    const char = original === "ü" ? "v" : original;
    if (!/[a-z]/.test(char)) continue;
    if (tone !== 0 && buffer && !/[aeiouv]/.test(char) && !isCoda(buffer, char)) flush();
    buffer += char;
  }
  flush();
  return syllables;
}

export type ScoredChar = { char: string; mark: CharMark };

function units(text: string): { char: string; syllable: Syllable }[] {
  const units: { char: string; syllable: Syllable }[] = [];
  for (const part of segmentIntro(text)) {
    const chars = [...part.text].filter((char) => isHan(char));
    if (!part.gloss) {
      chars.forEach((char) => units.push({ char, syllable: { bare: "", tone: -1 } }));
      continue;
    }
    const syllables = splitPinyin(part.gloss.pinyin);
    chars.forEach((char, index) => {
      units.push({ char, syllable: syllables[index] ?? { bare: "", tone: -1 } });
    });
  }
  return units;
}

function weight(expected: Syllable, heard: Syllable) {
  if (expected.bare !== heard.bare) return 0;
  if (expected.tone === heard.tone) return TONE_MATCH;
  return TONE_MISS;
}

export function scoreReading(target: string, alternatives: string[]) {
  const expected = units(target);
  if (!expected.length) return { score: 0, marks: [] as CharMark[], transcript: "" };
  let best = { score: 0, marks: expected.map(() => "bad" as CharMark), transcript: "" };
  const heardLists = alternatives.map((item) => item.trim()).filter(Boolean);
  if (!heardLists.length) return best;
  for (const transcript of heardLists) {
    const heard = units(transcript);
    let cursor = 0;
    const marks: CharMark[] = [];
    let total = 0;
    for (const unit of expected) {
      let picked = 0;
      let next = cursor;
      const end = Math.min(heard.length, cursor + 3);
      for (let index = cursor; index < end; index += 1) {
        const value = weight(unit.syllable, heard[index].syllable);
        if (value > picked) {
          picked = value;
          next = index + 1;
        }
      }
      if (picked > 0) cursor = next;
      total += picked;
      marks.push(picked === TONE_MATCH ? "good" : picked > 0 ? "unknown" : "bad");
    }
    const score = Math.round((total / expected.length) * 100);
    if (score > best.score) best = { score, marks, transcript };
  }
  return best;
}
