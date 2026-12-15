import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { checkV2Lesson, levelDuplicates } from "../../scripts/lib/v2-rules.mjs";
import { translatePairLabel } from "./target-language";
import { V2_LESSONS } from "./v2-lessons";

type Lesson = { id: string; parts: { words: { hanzi: string }[] }[] };

function levelWords(level: number) {
  const course = JSON.parse(readFileSync(`public/course/level-${level}.json`, "utf8")) as { lessons: Lesson[] };
  return course.lessons.flatMap((lesson) => lesson.parts.flatMap((part) => part.words.map((word) => ({ lesson: lesson.id, hanzi: word.hanzi }))));
}

const files = readdirSync("scripts/course-src/v2").filter((name) => /^l\d+-\d+\.json$/.test(name));
const lessons = files.map((name) => JSON.parse(readFileSync(`scripts/course-src/v2/${name}`, "utf8")));
const casts = lessons.map((lesson) => ({ lesson: lesson.id, names: lesson.characters.map((c: { name: string }) => c.name) }));

test("v2 lessons: 8 lines, the level's word count with examples, translations, 2–3 own characters, own voices", () => {
  assert.ok(lessons.length > 0);
  for (const lesson of lessons) {
    const level = Number(lesson.id.match(/^l(\d+)-/)[1]);
    assert.deepEqual(checkV2Lesson(lesson, levelWords(level), casts), [], lesson.id);
  }
});

test("v2 lessons: no word repeats within the level, the compiled course matches the source", () => {
  for (const lesson of lessons) {
    const level = Number(lesson.id.match(/^l(\d+)-/)[1]);
    const rows = levelWords(level);
    assert.deepEqual(levelDuplicates(rows).filter((dup) => dup.lessons.includes(lesson.id)), []);
    assert.deepEqual(rows.filter((row) => row.lesson === lesson.id).map((row) => row.hanzi), lesson.words.map((word: { hanzi: string }) => word.hanzi));
  }
});

test("rule check catches a repeated emoji and a repeated word", () => {
  const lesson = structuredClone(V2_LESSONS["l1-01"]);
  lesson.words[1].image = lesson.words[0].image;
  assert.ok(checkV2Lesson(lesson).some((problem: string) => problem.includes("emoji")));
  const other = [{ lesson: "l1-09", hanzi: lesson.words[2].hanzi }];
  assert.ok(checkV2Lesson(V2_LESSONS["l1-01"], other).some((problem: string) => problem.includes("already taught")));
});

test("per-level word counts: v2 lessons must fit, older lessons only warn", async () => {
  const { checkLevelWordCounts, wordsRangeForLevel } = await import("../../scripts/lib/v2-rules.mjs");
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((level) => wordsRangeForLevel(level)), [[6, 7], [8, 8], [9, 9], [10, 11], [12, 12], [13, 14], [15, 15]]);
  const fake = (id: string, n: number) => ({ id, parts: [{ words: Array.from({ length: n }, (_, i) => ({ hanzi: String(i) })) }] });
  const result = checkLevelWordCounts(1, [fake("l1-01", 7), fake("l1-02", 15), fake("l1-03", 6), fake("l1-04", 9)], new Set(["l1-01", "l1-02"]));
  assert.deepEqual(result.errors, ["l1-02: 15 words, level 1 wants 6–7"]);
  assert.deepEqual(result.warnings, ["l1-04: 9 words, level 1 wants 6–7"]);
  for (const lesson of lessons) {
    const dialogue = lesson.lines.map((line: { hanzi: string }) => line.hanzi).join("");
    for (const word of lesson.words) assert.ok(dialogue.includes(word.hanzi), `${lesson.id}: ${word.hanzi} is in the dialogue`);
  }
});

test("translate button shows [target]/[learner language]", () => {
  assert.equal(translatePairLabel("vi"), "ZH/VI");
  assert.equal(translatePairLabel("en"), "ZH/EN");
  assert.equal(translatePairLabel("th"), "ZH/TH");
});

test("every v2 line and word example has normal and slow audio in the repo", async () => {
  const { createHash } = await import("node:crypto");
  const { existsSync } = await import("node:fs");
  const id = (text: string) => createHash("sha256").update(text, "utf8").digest("hex").slice(0, 16);
  for (const lesson of lessons) {
    const texts = [...lesson.lines.map((line: { hanzi: string }) => line.hanzi), ...lesson.words.flatMap((word: { hanzi: string; example: { hanzi: string } }) => [word.hanzi, word.example.hanzi])];
    for (const text of texts) {
      assert.ok(existsSync(`public/audio/${id(text)}.mp3`), `normal audio for ${text}`);
      assert.ok(existsSync(`public/audio/slow/${id(text)}.mp3`), `slow audio for ${text}`);
    }
  }
});
