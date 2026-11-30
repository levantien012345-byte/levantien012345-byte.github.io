import assert from "node:assert/strict";
import test from "node:test";
import { scoreReading, splitPinyin } from "./pinyin-score";
import { segmentIntro } from "./intro-lexicon";

const SENTENCES = ["妈，早饭好了。", "妈在楼下等我。", "妈不吃太麻的菜。", "妈说手麻，休息一下。", "妈带小孩去看马。", "这匹马的腿麻了。", "妈很少骂我。", "他骂了那匹马。", "汉语有四个声调。", "第一声高而平。", "写汉字要看笔画。"];

test("splits toned compounds into one syllable per character", () => {
  assert.deepEqual(splitPinyin("zǎofàn").map((item) => `${item.bare}${item.tone}`), ["zao3", "fan4"]);
  assert.deepEqual(splitPinyin("yíxià").map((item) => `${item.bare}${item.tone}`), ["yi2", "xia4"]);
  assert.deepEqual(splitPinyin("mā"), [{ bare: "ma", tone: 1 }]);
});

test("every intro sentence has one syllable per character", () => {
  for (const sentence of SENTENCES) {
    const chars = [...sentence].filter((char) => /[\u3400-\u9fff]/.test(char));
    const syllables = segmentIntro(sentence).flatMap((part) => part.gloss ? splitPinyin(part.gloss.pinyin) : []);
    assert.equal(syllables.length, chars.length, sentence);
  }
});

test("an exact reading scores 100 and does not change when repeated", () => {
  const first = scoreReading("妈，早饭好了。", ["妈早饭好了"]);
  const second = scoreReading("妈，早饭好了。", ["妈早饭好了"]);
  assert.equal(first.score, 100);
  assert.deepEqual(second, first);
  assert.ok(first.marks.every((mark) => mark === "good"));
});

test("the right syllable with the wrong tone is only partial", () => {
  const exact = scoreReading("妈", ["妈"]);
  const tone = scoreReading("妈", ["马"]);
  assert.equal(exact.score, 100);
  assert.ok(tone.score > 0 && tone.score < exact.score);
  assert.equal(tone.marks[0], "unknown");
});

test("silence and a wrong word score 0", () => {
  assert.equal(scoreReading("妈，早饭好了。", []).score, 0);
  assert.equal(scoreReading("妈", ["吃"]).score, 0);
  assert.deepEqual(scoreReading("妈", []).marks, ["bad"]);
});

test("the best of several alternatives is used", () => {
  const scored = scoreReading("早饭", ["吃饭", "早饭"]);
  assert.equal(scored.score, 100);
  assert.equal(scored.transcript, "早饭");
});
