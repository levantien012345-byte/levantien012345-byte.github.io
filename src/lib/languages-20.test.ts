import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import test from "node:test";
import { LOCALES, LOCALE_NAMES, TABLE_LOCALES, setTable, translate, setEnglish } from "../i18n";
import { MT_PARTS } from "../i18n/mt-parts";
import { detectLocale } from "../i18n/locale";
import { translatePairLabel } from "./target-language";
import { lessonStrings } from "../../scripts/lib/lesson-strings.mjs";

const EN = JSON.parse(readFileSync("src/i18n/en.json", "utf8")) as Record<string, string>;

function table(locale: string) {
  const out: Record<string, string> = {};
  for (let n = 1; n <= (MT_PARTS[locale] ?? 0); n += 1) Object.assign(out, JSON.parse(readFileSync("public/i18n/" + locale + "-" + n + ".json", "utf8")));
  return out;
}

test("20 interface languages, each with its own name in the picker", () => {
  assert.equal(LOCALES.length, 20);
  assert.equal(new Set(LOCALES).size, 20);
  for (const code of LOCALES) assert.ok(LOCALE_NAMES[code]?.trim(), code);
  assert.equal(LOCALE_NAMES.ja, "日本語");
  assert.equal(LOCALE_NAMES.ar, "العربية");
  assert.equal(LOCALE_NAMES.tr, "Türkçe");
  assert.equal(LOCALE_NAMES.pl, "Polski");
  assert.equal(LOCALE_NAMES.hi, "हिन्दी");
  assert.equal(TABLE_LOCALES.length, 18); // the 17 machine-translated languages plus Thai
});

test("every lesson with content: each Vietnamese line, word meaning, example and explanation has all 20 languages", () => {
  const strings = lessonStrings();
  assert.ok(strings.length > 800, "lesson strings found: " + strings.length);
  const missing: string[] = [];
  for (const vi of strings) if (!EN[vi]) missing.push("en: " + vi);
  for (const locale of TABLE_LOCALES) {
    const rows = table(locale);
    for (const vi of strings) if (!rows[vi]?.trim()) missing.push(locale + ": " + vi);
  }
  assert.deepEqual(missing.slice(0, 20), [], missing.length + " missing");
  // Thai is written in the lesson files next to each Vietnamese line.
  const thMissing: string[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === "object") {
      const item = node as Record<string, unknown>;
      if (typeof item.vi === "string" && item.vi && !(typeof item.th === "string" && item.th.trim())) thMissing.push(item.vi);
      Object.values(item).forEach(walk);
    }
  };
  for (const name of readdirSync("scripts/course-src/v2").filter((file) => /^l\d+-\d+\.json$/.test(file))) {
    const lesson = JSON.parse(readFileSync("scripts/course-src/v2/" + name, "utf8"));
    walk({ lines: lesson.lines, words: lesson.words });
  }
  const course = JSON.parse(readFileSync("public/course/level-1.json", "utf8")) as { lessons: { id: string }[] };
  walk(course.lessons.find((lesson) => lesson.id === "l1-00"));
  assert.deepEqual(thMissing, []);
});

test("each language downloads on its own, in files under 1.5 MB", () => {
  for (const locale of TABLE_LOCALES) {
    assert.ok((MT_PARTS[locale] ?? 0) >= 1, locale);
    for (let n = 1; n <= (MT_PARTS[locale] ?? 0); n += 1) {
      const file = "public/i18n/" + locale + "-" + n + ".json";
      assert.ok(existsSync(file), file);
      assert.ok(statSync(file).size < 1_500_000, file);
    }
  }
});

test("a table language shows its own line, then English, then the Vietnamese", () => {
  setEnglish(EN);
  setTable("ja", { "Học tập": "学習" });
  assert.equal(translate("ja", "Học tập"), "学習");
  assert.equal(translate("ja", { vi: "Học tập", th: "" }), "学習");
  assert.equal(translate("ja", "Học xong bài trước để mở"), EN["Học xong bài trước để mở"]);
  assert.equal(translate("ja", "zzz không có"), "zzz không có");
});

test("device language and translate button for the new languages", () => {
  assert.equal(detectLocale(["ja-JP", "vi"]), "ja");
  assert.equal(detectLocale(["ar-EG"]), "ar");
  assert.equal(detectLocale(["fil-PH"]), "fil");
  assert.equal(detectLocale(["tl-PH"]), "fil");
  assert.equal(detectLocale(["sv-SE"]), "en");
  assert.equal(translatePairLabel("ja"), "ZH/JA");
  assert.equal(translatePairLabel("fr"), "ZH/FR");
});

test("v32: Turkish, Polish, and Hindi are supported; unsupported languages like Dutch fall back to English", async () => {
  const { isLocale } = await import("../i18n");
  for (const [code, tag] of [["tr", "tr-TR"], ["pl", "pl-PL"], ["hi", "hi-IN"]] as const) {
    assert.ok((LOCALES as readonly string[]).includes(code), code);
    assert.equal(isLocale(code), true, code);
    assert.equal(detectLocale([tag]), code, code);
    assert.ok((MT_PARTS[code] ?? 0) >= 1, code);
  }
  assert.equal(translatePairLabel("tr"), "ZH/TR");
  assert.equal(translatePairLabel("pl"), "ZH/PL");
  assert.equal(translatePairLabel("hi"), "ZH/HI");
  assert.equal(isLocale("nl"), false);
  assert.equal(detectLocale(["nl-NL"]), "en");
  assert.equal(MT_PARTS["nl"], undefined);
  assert.equal(detectLocale(["ar-SA"]), "ar");
});
