import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { LOCALES } from "../i18n";
import { MT_PARTS } from "../i18n/mt-parts";
import { grammarChipInfo, hanziOrdinals, karaokeIndexAt, toneChipInfo } from "./grammar-chip";
import { isStudioLesson, studioPack } from "./studio-pack";
import { charPinyinInWord, writingPadAudio, writingPill } from "./writing-pill";

const EN = JSON.parse(readFileSync("src/i18n/en.json", "utf8")) as Record<string, string>;
function table(locale: string) {
  const out: Record<string, string> = {};
  for (let n = 1; n <= ((MT_PARTS as Record<string, number>)[locale] ?? 0); n += 1) Object.assign(out, JSON.parse(readFileSync("public/i18n/" + locale + "-" + n + ".json", "utf8")));
  return out;
}
const TABLES: Record<string, Record<string, string>> = {};
for (const locale of LOCALES) if (locale !== "vi") TABLES[locale] = locale === "en" ? EN : table(locale);
function translated(value: string) {
  const key = value.trim();
  const flip = key.charAt(0) === key.charAt(0).toUpperCase() ? key.toLowerCase() : key.toUpperCase();
  const other = flip.charAt(0) + key.slice(1);
  return LOCALES.filter((locale) => locale !== "vi").filter((locale) => !(key in TABLES[locale]) && !(other in TABLES[locale]));
}

const ids: string[] = [];
for (let level = 1; level <= 4; level += 1) for (let index = 0; index <= 40; index += 1) ids.push("l" + level + "-" + String(index).padStart(2, "0"));

test("v36 Tập viết: lesson deck shows the info pill and only the bottom speaker; standalone pad keeps its speaker", () => {
  assert.deepEqual(writingPadAudio("lesson"), { topSpeak: false, infoPill: true, bottomSpeak: true });
  assert.deepEqual(writingPadAudio("standalone"), { topSpeak: true, infoPill: false, bottomSpeak: false });
  const source = readFileSync("src/components/writing.tsx", "utf8");
  assert.match(source, /lessonPill\n/);
  assert.match(source, /writingPadAudio\(lessonPill \? "lesson" : "standalone"\)\.topSpeak \? <div className="mt-3 flex justify-center"><SpeakButton/);
  assert.match(source, /infoPill \? <WritingInfoPill item=\{item\} \/> : null/);
  const deck = source.slice(source.indexOf("export function LessonWriteDeck"), source.indexOf("function introChar"));
  assert.equal((deck.match(/<Volume2/g) ?? []).length, 1, "lesson deck keeps exactly one round speaker");
  assert.match(source, /data-writing-pill/);
});

test("v36 Tập viết: pill shows the character pinyin (tiě for 铁 in 地铁) and a meaning", () => {
  const pill = writingPill({ char: "铁", sample: "地铁", pinyin: "dìtiě", meaning: "tàu điện ngầm" });
  assert.equal(pill.char, "铁");
  assert.equal(pill.pinyin, "tiě");
  assert.ok(pill.meaning.trim());
  assert.equal(charPinyinInWord("好", "你好", "nǐ hǎo"), "hǎo");
  const single = writingPill({ char: "马", sample: "马", pinyin: "mǎ", meaning: "ngựa" });
  assert.equal(single.pinyin, "mǎ");
  assert.equal(single.meaning, "ngựa");
});

test("v36 Tập viết: every lesson character gets a pinyin and a meaning translated in all 20 languages", () => {
  let count = 0;
  const problems: string[] = [];
  for (const level of [1, 2, 3, 4]) {
    const data = JSON.parse(readFileSync("public/course/level-" + level + ".json", "utf8"));
    const lessons = (Array.isArray(data) ? data : (data.lessons ?? Object.values(data))) as { id: string; parts: { words: { hanzi: string; pinyin: string; meaning: { vi: string } }[] }[] }[];
    for (const lesson of lessons) {
      if (!isStudioLesson(lesson.id)) continue;
      const seen = new Set<string>();
      for (const part of lesson.parts) for (const word of part.words) for (const char of [...word.hanzi]) {
        if (!/\p{Script=Han}/u.test(char) || seen.has(char)) continue;
        seen.add(char);
        count += 1;
        const pill = writingPill({ char, sample: word.hanzi, pinyin: word.pinyin, meaning: word.meaning.vi });
        if (!pill.pinyin.trim() || /\p{Script=Han}/u.test(pill.pinyin)) problems.push(lesson.id + " " + char + " pinyin");
        if (!pill.meaning.trim()) problems.push(lesson.id + " " + char + " meaning");
        const missing = translated(pill.meaning);
        if (missing.length) problems.push(lesson.id + " " + char + " " + pill.meaning + " missing " + missing.join(","));
      }
    }
  }
  assert.ok(count > 2000, "checked " + count);
  assert.deepEqual(problems.slice(0, 10), []);
});

test("v36 Ngữ pháp: every Cấu trúc chip in every studio lesson has pinyin, meaning and an analysis", () => {
  let chips = 0;
  const problems: string[] = [];
  for (const id of ids) {
    const pack = studioPack(id);
    if (!pack) continue;
    for (const chip of pack.chips) {
      chips += 1;
      const info = grammarChipInfo(chip, { lessonId: id, lines: pack.lines, examples: pack.grammar });
      if (!info.pinyin.trim() || /\p{Script=Han}/u.test(info.pinyin)) problems.push(id + " " + chip.label + " pinyin");
      if (!info.meaning.trim()) problems.push(id + " " + chip.label + " meaning");
      if (!info.usage && !info.example) problems.push(id + " " + chip.label + " no analysis");
      for (const piece of info.meaningParts) {
        const missing = translated(piece);
        if (missing.length) problems.push(id + " " + chip.label + " meaning " + piece + " missing " + missing.join(","));
      }
      if (info.usage) {
        const missing = translated(info.usage);
        if (missing.length) problems.push(id + " " + chip.label + " usage missing " + missing.join(","));
      }
    }
  }
  assert.ok(chips >= 380, "chips " + chips);
  assert.deepEqual(problems.slice(0, 10), []);
});

test("v36 Ngữ pháp: l2-05 chips match the approved mockup (坐 zuò, 骑 qí, 开 kāi, 几站 jǐ zhàn)", () => {
  const pack = studioPack("l2-05")!;
  const infos = pack.chips.map((chip) => grammarChipInfo(chip, { lessonId: "l2-05", lines: pack.lines, examples: pack.grammar }));
  assert.deepEqual(infos.map((info) => info.hanzi + " " + info.pinyin), ["坐 zuò", "骑 qí", "开 kāi", "几站 jǐ zhàn"]);
  assert.deepEqual(infos[0].meaningParts, ["đi bằng", "ngồi"]);
  assert.equal(infos[0].pos, "động từ");
  assert.match(infos[0].usage, /đi bằng/);
});

test("v36 Ngữ pháp: self-intro chips and tone chips (l1-00) have pinyin and translated analysis", () => {
  for (const chip of [{ label: "我叫", hint: "tôi tên là" }, { label: "是", hint: "là" }, { label: "的", hint: "của" }, { label: "吗", hint: "phải không" }]) {
    const info = grammarChipInfo(chip);
    assert.ok(info.pinyin.trim(), chip.label);
    for (const piece of info.meaningParts) assert.deepEqual(translated(piece), [], piece);
  }
  const tones = [
    { tone: 1, label: "Thanh 1", hint: "cao, bằng" },
    { tone: 2, label: "Thanh 2", hint: "đi lên" },
    { tone: 3, label: "Thanh 3", hint: "hạ rồi nâng" },
    { tone: 4, label: "Thanh 4", hint: "đi xuống" },
  ].map(toneChipInfo);
  assert.deepEqual(tones.map((info) => info.pinyin), ["mā", "má", "mǎ", "mà"]);
  for (const info of tones) {
    assert.deepEqual(translated(info.usage), [], info.usage);
    assert.deepEqual(translated(info.meaning), [], info.meaning);
    assert.deepEqual(translated(info.pos), [], info.pos);
  }
});

test("v36 Ngữ pháp: karaoke step follows playback fraction, skipping punctuation", () => {
  assert.equal(karaokeIndexAt(0, 4), -1);
  assert.equal(karaokeIndexAt(0.01, 4), 0);
  assert.equal(karaokeIndexAt(0.3, 4), 1);
  assert.equal(karaokeIndexAt(0.74, 4), 2);
  assert.equal(karaokeIndexAt(0.99, 4), 3);
  assert.equal(karaokeIndexAt(1, 4), 4);
  assert.equal(karaokeIndexAt(0.5, 0), -1);
  const { ordinal, count } = hanziOrdinals("我坐地铁。");
  assert.equal(count, 4);
  assert.deepEqual([...ordinal.entries()], [[0, 0], [1, 1], [2, 2], [3, 3]]);
  const punct = hanziOrdinals("你好！我叫小兰。");
  assert.equal(punct.count, 6);
  assert.equal(punct.ordinal.has(2), false);
});

test("v36: new UI strings exist in all 20 languages; chips are buttons and the example has a karaoke bar", () => {
  for (const key of ["Nghĩa", "Chạm từng thẻ để xem phân tích", "Cách dùng", "Cấu trúc", "Ví dụ"]) assert.deepEqual(translated(key), [], key);
  const source = readFileSync("src/components/intro-stage.tsx", "utf8");
  const grammar = source.slice(source.indexOf("export function IntroGrammar("), source.indexOf("const TONE_MARK"));
  assert.match(grammar, /data-grammar-chip/);
  assert.match(grammar, /aria-expanded=\{picked === k\}/);
  assert.match(grammar, /current === k \? null : k/);
  assert.match(grammar, /<ChipBreakdown/);
  assert.match(grammar, /<KaraokeBar/);
  assert.match(grammar, /karaoke\.start\(\)/);
  assert.match(source, /bg-\[#fef3c7\] ring-2 ring-\[#f59e0b\]/);
  assert.match(source, /bg-\[#ecfdf5\]/);
});

test("v36 Ngữ pháp: higher levels L5–L7 (GrammarScreen) split every pattern into chips with pinyin and 20-language meanings", async () => {
  const { patternPieces, patternChipInfo } = await import("./grammar-chip");
  let lessons = 0;
  const problems: string[] = [];
  for (const level of [5, 6, 7]) {
    const data = JSON.parse(readFileSync("public/course/level-" + level + ".json", "utf8"));
    const list = (Array.isArray(data) ? data : (data.lessons ?? Object.values(data))) as { id: string; grammar: { title: { vi: string }; pattern: string; explain: { vi: string; th?: string }; examples: { hanzi: string; pinyin: string; meaning: { vi: string; th?: string } }[] } }[];
    for (const lesson of list) {
      if (isStudioLesson(lesson.id)) continue;
      lessons += 1;
      const pieces = patternPieces(lesson.grammar.pattern, lesson.grammar.title.vi);
      if (!pieces.length) problems.push(lesson.id + " no pieces");
      for (const piece of pieces) {
        const info = patternChipInfo(piece, { id: lesson.id, explain: lesson.grammar.explain, examples: lesson.grammar.examples });
        if (!info.pinyin.trim() || /\p{Script=Han}/u.test(info.pinyin)) problems.push(lesson.id + " " + piece.label + " pinyin");
        if (!info.meaningParts.length) problems.push(lesson.id + " " + piece.label + " meaning");
        if (!info.usage) problems.push(lesson.id + " " + piece.label + " usage");
        for (const part of info.meaningParts) {
          const missing = translated(part);
          if (missing.length) problems.push(lesson.id + " " + piece.label + " " + part + " missing " + missing.join(","));
        }
      }
      for (const example of lesson.grammar.examples) if (!hanziOrdinals(example.hanzi).count) problems.push(lesson.id + " example without Hanzi");
    }
  }
  assert.equal(lessons, 72);
  assert.deepEqual(problems.slice(0, 10), []);
  const source = readFileSync("src/components/lesson-screens.tsx", "utf8");
  const screen = source.slice(source.indexOf("function LevelGrammar("), source.indexOf("export function ReadingScreen()"));
  assert.match(screen, /data-grammar-chip/);
  assert.match(screen, /<ChipBreakdown/);
  assert.match(screen, /<ColoredSentence hanzi=\{hanzi\} karaoke=/);
  assert.match(screen, /<KaraokeBar/);
  assert.match(screen, /data-grammar-example-speak/);
});
