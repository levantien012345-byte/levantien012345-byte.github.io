import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { LOCALES } from "../i18n";
import { MT_PARTS } from "../i18n/mt-parts";
import { isStudioLesson } from "./studio-pack";

const source = readFileSync("src/components/writing.tsx", "utf8");
const deck = source.slice(source.indexOf("export function LessonWriteDeck"), source.indexOf("function introChar"));

test("v37 Tập viết: after tracing a character the button becomes Tiếp tục / Hoàn thành and only advances", () => {
  assert.match(deck, /onClear=\{\(misses\) => \{ recordChar\(current\.char, misses\); removePractice\(practiceId\); setClearedCursor\(cursor\); \}\}/);
  const next = deck.slice(deck.indexOf("{cleared ? ("), deck.indexOf("data-writing-skip"));
  assert.match(next, /onClick=\{\(\) => advance\(\)\}/);
  assert.doesNotMatch(next, /charge\(\)/, "continuing after a finished character never charges practice");
  assert.match(next, /cursor \+ 1 < chars\.length \? text\("Tiếp tục"\) : text\("Hoàn thành"\)/);
  assert.match(next, /bg-cinnabar/);
  assert.match(deck, /data-writing-skip="true"[^>]*onClick=\{\(\) => \{ charge\(\); advance\(\); \}\}>\{text\("Bỏ qua"\)\}/);
  const advance = deck.slice(deck.indexOf("function advance()"), deck.indexOf("const cleared ="));
  assert.match(advance, /charged\.current = null;/);
  assert.match(advance, /setClearedCursor\(null\);/);
  assert.match(deck, /const cleared = clearedCursor === cursor;/);
});

test("v37 Tập viết: every lesson from l1-00 to l2-20 uses the shared lesson writing deck", () => {
  const ids: string[] = [];
  for (let i = 0; i <= 24; i += 1) ids.push("l1-" + String(i).padStart(2, "0"));
  for (let i = 1; i <= 20; i += 1) ids.push("l2-" + String(i).padStart(2, "0"));
  for (const id of ids) assert.equal(isStudioLesson(id), true, id);
  assert.match(source, /if \(bai && isStudioLesson\(bai\) && part === "bai"\) return <LessonWriteDeck lessonId=\{bai\} \/>;/);
});

test("v37 Tập viết: Tiếp tục and Hoàn thành exist in all 20 languages", () => {
  const en = JSON.parse(readFileSync("src/i18n/en.json", "utf8")) as Record<string, string>;
  for (const key of ["Tiếp tục", "Hoàn thành"]) {
    assert.ok(en[key], key + " en");
    for (const locale of LOCALES) {
      if (locale === "vi" || locale === "en") continue;
      const table: Record<string, string> = {};
      for (let n = 1; n <= ((MT_PARTS as Record<string, number>)[locale] ?? 0); n += 1) Object.assign(table, JSON.parse(readFileSync("public/i18n/" + locale + "-" + n + ".json", "utf8")));
      assert.ok(table[key], locale + " " + key);
    }
  }
});
