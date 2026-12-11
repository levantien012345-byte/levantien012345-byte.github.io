/**
 * Profanity filter for room text and display names (Apple guideline 1.2).
 * Runs on the sender before a message is written and again on every receiver before it is shown,
 * so a modified client still cannot put a listed word on someone else's screen.
 */

/** Vietnamese words matched with their accents (their unaccented spelling is also an ordinary word). */
const VI_ACCENTED = ["địt", "đụ", "đéo", "lồn", "buồi", "cặc", "đĩ", "đĩ điếm", "đù má", "đụ má", "đm", "đcm", "đmm", "óc chó", "chó đẻ", "mẹ mày", "con điếm"];
/** Latin-script words and abbreviations, matched as whole words after accents are removed. */
const LATIN_WORDS = [
  "fuck", "fucking", "fucker", "fck", "fuk", "wtf", "shit", "bitch", "cunt", "dick", "pussy", "asshole", "bastard", "nigger", "nigga",
  "faggot", "fag", "whore", "slut", "motherfucker", "cock", "porn", "porno", "rape", "retard",
  "dm", "dmm", "dcm", "vcl", "vkl", "vl", "clm", "cmm", "dit", "ditme", "dit me", "du ma", "dume", "lon", "buoi", "cac", "deo", "dis me",
];
/** Unaccented Vietnamese words that are also normal words: only blocked when the accented form above is used. */
const AMBIGUOUS_UNACCENTED = new Set(["lon", "buoi", "cac", "deo", "dit", "vl"]);
/** Long Latin words also caught with dots, spaces or repeats between the letters (f.u.c.k, fuuuck). */
const SQUEEZED = ["fuck", "shit", "bitch", "cunt", "pussy", "asshole", "nigger", "faggot", "whore", "motherfucker"];
/** Thai and Chinese: no word spaces, so these are matched anywhere in the text. */
const ANYWHERE = [
  "ควย", "เหี้ย", "สัส", "เย็ด", "หี", "แตด", "ไอ้สัตว์", "อีดอก", "อีตัว", "ระยำ", "ชาติหมา",
  "操你", "肏", "傻逼", "傻b", "傻屄", "他妈的", "你妈", "婊子", "屄", "鸡巴", "草泥马", "王八蛋", "狗日", "滚蛋", "贱人",
];

const MASK = "***";

export function stripAccents(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
}

function escape(word: string) {
  return word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const LETTER = "\\p{L}\\p{N}";
const wordPattern = (words: string[]) => new RegExp(`(?<![${LETTER}])(?:${words.map(escape).join("|")})(?![${LETTER}])`, "giu");
const VI_RE = wordPattern(VI_ACCENTED.sort((a, b) => b.length - a.length));
const LATIN_STRICT = LATIN_WORDS.filter((word) => !AMBIGUOUS_UNACCENTED.has(word)).sort((a, b) => b.length - a.length);
const ANYWHERE_RE = new RegExp(ANYWHERE.map(escape).join("|"), "gi");
const SQUEEZED_RE = new RegExp(`(?<![${LETTER}])(?:${SQUEEZED.map((word) => [...word].map((ch) => `${escape(ch)}+`).join("[\\s._*\\-]*")).join("|")})(?:s|ing|er|ed)?(?![${LETTER}])`, "giu");
const LINK_RE = /\b(?:https?:\/\/|www\.)\S+|\b[\w.-]+\.(?:com|net|org|vn|io|me|ly|gg|xyz|app)\b\S*/gi;

/** Masks listed words, and web links (no links in rooms). Returns the cleaned text and whether anything was masked. */
export function cleanText(input: string) {
  let out = input.replace(LINK_RE, MASK);
  out = out.replace(VI_RE, MASK).replace(ANYWHERE_RE, MASK).replace(SQUEEZED_RE, MASK);
  // Latin words: compare on the unaccented text, then mask the same span in the original (same length after NFC per char).
  const plain = stripAccents(out.normalize("NFC")).toLowerCase();
  const re = wordPattern(LATIN_STRICT);
  const spans: [number, number][] = [];
  for (const match of plain.matchAll(re)) spans.push([match.index ?? 0, (match.index ?? 0) + match[0].length]);
  if (spans.length) {
    const chars = [...out.normalize("NFC")];
    const plainChars = [...plain];
    if (chars.length === plainChars.length) {
      // map code-point spans
      let rebuilt = "";
      let cursor = 0;
      const cpIndex = (unit: number) => [...plain.slice(0, unit)].length;
      for (const [from, to] of spans) {
        const a = cpIndex(from);
        const b = cpIndex(to);
        rebuilt += chars.slice(cursor, a).join("") + MASK;
        cursor = b;
      }
      out = rebuilt + chars.slice(cursor).join("");
    } else {
      out = plain.replace(re, MASK);
    }
  }
  return { text: out, masked: out !== input };
}

export function hasProfanity(input: string) {
  return cleanText(input).masked;
}

/** Display names: trimmed, at most `max` characters, and rejected (null) when they contain a listed word or a link. */
export function cleanName(input: string, max = 20) {
  const name = [...input.replace(/\s+/g, " ").trim()].slice(0, max).join("");
  if (!name) return null;
  return hasProfanity(name) ? null : name;
}
