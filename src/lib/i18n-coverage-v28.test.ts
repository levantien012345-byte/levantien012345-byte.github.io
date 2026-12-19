import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { MT_PARTS } from "../i18n/mt-parts";
import { TABLE_LOCALES } from "../i18n";

// v28: every table language (the 14 machine-translated ones plus Thai) covers every English key,
// the word-popup sentence template keeps its placeholders in all 19 non-Vietnamese languages,
// and the Thai lesson strings Tiên reported are real Thai.

const EN = JSON.parse(readFileSync("src/i18n/en.json", "utf8")) as Record<string, string>;
const LANGS = ["th", "ar", "de", "es", "fil", "fr", "hi", "id", "it", "ja", "km", "ko", "lo", "ms", "pl", "pt", "ru", "tr"];
const TEMPLATE = "Trong câu “{sentence}”, “{word}” mang nghĩa “{meaning}”.";

function parts(locale: string) {
  return readdirSync("public/i18n").filter((n) => new RegExp(`^${locale}-\\d+\\.json$`).test(n)).map((n) => Number(n.slice(locale.length + 1, -5))).sort((a, b) => a - b);
}
function table(locale: string) {
  const merged: Record<string, string> = {};
  for (const n of parts(locale)) Object.assign(merged, JSON.parse(readFileSync(join("public/i18n", `${locale}-${n}.json`), "utf8")));
  return merged;
}

test("v28: MT_PARTS matches the /i18n/<lang>-<n>.json files on disk for all 18 table languages", () => {
  assert.deepEqual([...TABLE_LOCALES].sort(), [...LANGS].sort());
  for (const locale of LANGS) {
    const ns = parts(locale);
    assert.deepEqual(ns, Array.from({ length: ns.length }, (_, i) => i + 1), `${locale}: part numbers are not 1..n`);
    assert.equal(MT_PARTS[locale], ns.length, `${locale}: MT_PARTS says ${MT_PARTS[locale]}, disk has ${ns.length}`);
  }
  const files = readdirSync("public/i18n").filter((n) => n.endsWith(".json"));
  for (const f of files) assert.ok(LANGS.includes(f.replace(/-\d+\.json$/, "")), `unexpected table file ${f}`);
});

test("v28: all 18 table languages have every key of src/i18n/en.json", () => {
  const keys = Object.keys(EN);
  assert.ok(keys.length >= 23532, `en.json keys: ${keys.length}`);
  for (const locale of LANGS) {
    const rows = table(locale);
    const missing = keys.filter((k) => typeof rows[k] !== "string" || !rows[k].trim());
    assert.deepEqual(missing.slice(0, 5), [], `${locale}: ${missing.length} missing of ${keys.length}`);
  }
});

test("v28: the word-popup template keeps {sentence}, {word}, {meaning} in all 16 non-Vietnamese languages", () => {
  assert.ok(EN[TEMPLATE], "English template missing");
  const want = ["{meaning}", "{sentence}", "{word}"];
  const ph = (s: string) => (s.match(/\{[a-zA-Z0-9_]+\}/g) ?? []).sort();
  assert.deepEqual(ph(EN[TEMPLATE]), want);
  assert.notEqual(EN[TEMPLATE], TEMPLATE);
  for (const locale of LANGS) {
    const v = table(locale)[TEMPLATE];
    assert.ok(v, `${locale}: template missing`);
    assert.deepEqual(ph(v), want, `${locale}: ${v}`);
    assert.ok(!/Trong câu|mang nghĩa/.test(v), `${locale}: still Vietnamese: ${v}`);
  }
  const index = readFileSync("src/i18n/index.ts", "utf8");
  assert.ok(index.includes(JSON.stringify(TEMPLATE)), "curated Thai UI lacks the template");
  const popup = readFileSync("src/components/vocab-rounds.tsx", "utf8");
  assert.ok(popup.includes(`text(${JSON.stringify(TEMPLATE)}`), "WordPop still hard-codes the Vietnamese template");
});

test("v28: placeholders of every translated line match the English line", () => {
  const ph = (s: string) => (s.match(/\{[a-zA-Z0-9_]+\}/g) ?? []).sort().join(",");
  for (const locale of LANGS) {
    const rows = table(locale);
    const broken = Object.keys(EN).filter((k) => ph(EN[k]) !== ph(rows[k] ?? ""));
    assert.deepEqual(broken.slice(0, 5), [], `${locale}: ${broken.length} lines with changed placeholders`);
  }
});

test("v28: Thai lesson strings from the word popup and quiz are Thai, not Vietnamese", () => {
  const th = table("th");
  const thai = /[\u0e00-\u0e7f]/;
  const vietnamese = /[ăâđêôơưĂÂĐÊÔƠƯ]/;
  for (const key of ["trợ từ", "Ăn sáng chưa?", "Bạn khỏe không?", "mẹ (thanh 1)", "mắng (thanh 4)", "ngựa (thanh 3)", TEMPLATE]) {
    const v = th[key];
    assert.ok(v && thai.test(v), `${key} -> ${v}`);
    assert.ok(!vietnamese.test(v), `${key} -> ${v}`);
  }
  // Nearly every Thai line uses Thai script; the rest are prices, code fragments or English fallbacks.
  const keys = Object.keys(EN);
  const withThai = keys.filter((k) => thai.test(th[k])).length;
  assert.ok(withThai / keys.length > 0.95, `only ${withThai}/${keys.length} Thai lines contain Thai script`);
  const viet = keys.filter((k) => vietnamese.test(th[k]) && !vietnamese.test(EN[k]) && !k.includes("Lê Văn Tiên"));
  assert.ok(viet.length < 50, `${viet.length} Thai lines still look Vietnamese: ${viet.slice(0, 5).join(" | ")}`);
});
