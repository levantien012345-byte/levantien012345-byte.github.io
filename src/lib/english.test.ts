import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { setEnglish, translate } from "../i18n";
import { detectLocale } from "../i18n/locale";

const EN = JSON.parse(readFileSync("src/i18n/en.json", "utf8")) as Record<string, string>;
setEnglish(EN);

// Any accented Latin letter: a Vietnamese string that comes back unchanged was not translated.
const VIETNAMESE = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹàáèéìíòóùúýãõĩũ]/i;
// Letters only Vietnamese uses: these must never survive in the English text (café, sauté and pinyin may).
const VIETNAMESE_ONLY = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;

test("device language picks the catalog: one of the 20 languages, everything else is English", () => {
  assert.equal(detectLocale(["vi-VN"]), "vi");
  assert.equal(detectLocale(["th-TH", "en"]), "th");
  assert.equal(detectLocale(["en-US"]), "en");
  assert.equal(detectLocale(["ja-JP", "vi"]), "ja");
  assert.equal(detectLocale(["sv-SE", "vi"]), "en");
  assert.equal(detectLocale([]), "en");
});

test("English interface strings, with placeholders filled", () => {
  assert.equal(translate("en", "Học tập"), "Learn");
  assert.equal(translate("en", "Học xong bài trước để mở"), "Finish the previous lesson to unlock");
  assert.equal(translate("en", "Cấp {n}", { n: 3 }), "Level 3");
  assert.equal(translate("en", { vi: "Xin chào, mời ngồi.", th: "" }), "Hello, have a seat.");
  for (const [vi, en] of Object.entries(EN)) {
    for (const key of vi.match(/\{\w+\}/g) ?? []) assert.ok(en.includes(key), `${vi} -> ${en} lost ${key}`);
  }
});

function viStrings(node: unknown, out: string[]) {
  if (typeof node === "string") {
    if (VIETNAMESE.test(node)) out.push(node);
  } else if (Array.isArray(node)) node.forEach((item) => viStrings(item, out));
  else if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) if (key !== "th" && key !== "pinyin") viStrings(value, out);
  }
  return out;
}

for (let level = 1; level <= 7; level += 1) {
  test(`level ${level}: no Vietnamese course text is left in English`, () => {
    const pack = JSON.parse(readFileSync(`public/course/level-${level}.json`, "utf8"));
    const left = viStrings(pack, []).filter((vi) => {
      const en = translate("en", vi).replaceAll("Lê Văn Tiên", "");
      if (/[āēīōūǎěǐǒǔǖǘǚǜ]/.test(vi)) return false; // pinyin
      return en === vi || VIETNAMESE_ONLY.test(en);
    });
    assert.deepEqual(left.slice(0, 5), [], `${left.length} untranslated`);
  });
}
