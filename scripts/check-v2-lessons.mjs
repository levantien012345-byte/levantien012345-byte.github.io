/** Checks every v2 lesson: 8 lines, the level's word count (L1 6–7 … L7 15) with examples, translations, no word repeated within the level,
 * no emoji repeated within the lesson, no character reused from another v2 lesson. Exit 1 on any problem. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { checkLevelWordCounts, checkV2Lesson, levelDuplicates } from "./lib/v2-rules.mjs";

const root = process.cwd();
const dir = join(root, "scripts/course-src/v2");
const lessons = readdirSync(dir).filter((f) => /^l\d+-\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
const casts = lessons.map((l) => ({ lesson: l.id, names: l.characters.map((c) => c.name) }));
let problems = [];
for (const lesson of lessons) {
  const level = Number(lesson.id.match(/^l(\d+)-/)[1]);
  const course = JSON.parse(readFileSync(join(root, `public/course/level-${level}.json`), "utf8"));
  const levelWords = course.lessons.flatMap((l) => l.parts.flatMap((p) => p.words.map((w) => ({ lesson: l.id, hanzi: w.hanzi }))));
  const found = checkV2Lesson(lesson, levelWords, casts);
  for (const note of found.filter((p) => p.startsWith("note: "))) console.warn(note);
  problems = problems.concat(found.filter((p) => !p.startsWith("note: ")));
  // The v2 lesson itself must not share a word with another lesson of its level (older lessons are reported only).
  for (const dup of levelDuplicates(levelWords)) {
    if (dup.lessons.includes(lesson.id)) problems.push(`${lesson.id}: ${dup.hanzi} repeats in ${dup.lessons.join(", ")}`);
    else console.warn(`note: older lessons share ${dup.hanzi}: ${dup.lessons.join(", ")}`);
  }
}
// Per-level word counts across the whole course: errors for v2 lessons, warnings for the older ones.
const v2Ids = new Set(lessons.map((l) => l.id));
let warned = 0;
for (let level = 1; level <= 7; level++) {
  const course = JSON.parse(readFileSync(join(root, `public/course/level-${level}.json`), "utf8"));
  const { errors, warnings } = checkLevelWordCounts(level, course.lessons, v2Ids);
  problems = problems.concat(errors);
  warned += warnings.length;
  if (warnings.length) console.warn(`note: level ${level}: ${warnings.length} older lessons outside the new word count (e.g. ${warnings[0]})`);
}
if (warned) console.warn(`note: ${warned} older lessons are outside the per-level word counts; they are unchanged.`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`v2 lessons ok: ${lessons.map((l) => l.id).join(", ")}`);
