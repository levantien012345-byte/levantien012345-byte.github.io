import assert from "node:assert/strict";
import test from "node:test";
import { readingCounts } from "./score-streak";
import { bareSyllables, scoreSpoken, splitSyllable, syllableSimilarity } from "./spoken-score";

test("an exact reading scores 100 and punctuation is ignored", () => {
  const exact = scoreSpoken("我叫小兰", "我叫小兰");
  assert.equal(exact.score, 100);
  assert.deepEqual(exact.marks, ["good", "good", "good", "good"]);
  const dotted = scoreSpoken("我叫小兰。", "我，叫 小兰");
  assert.equal(dotted.score, 100);
  assert.equal(dotted.transcript, "我叫小兰");
});

test("a near-homophone gets partial credit and stays green", () => {
  assert.deepEqual(bareSyllables("她是学生"), ["ta", "shi", "xue", "sheng"]);
  const heard = scoreSpoken("他是学生", "她是学生");
  assert.ok(heard.score > 65, String(heard.score));
  assert.ok(heard.score < 100, String(heard.score));
  assert.equal(heard.marks[0], "good");
  assert.equal(readingCounts(heard.score), true);
});

test("a different word scores low and does not earn a point", () => {
  const miss = scoreSpoken("苹果", "香蕉");
  assert.ok(miss.score <= 65, String(miss.score));
  assert.deepEqual(miss.marks, ["bad", "bad"]);
  assert.equal(readingCounts(miss.score), false);
  assert.equal(readingCounts(65), false);
  assert.equal(readingCounts(66), true);
});

test("silence scores 0", () => {
  const silent = scoreSpoken("你好", "");
  assert.equal(silent.score, 0);
  assert.deepEqual(silent.marks, []);
});

test("Build 16: a close misrecognition gets partial credit instead of 0", () => {
  assert.equal(scoreSpoken("学生", "学生").score, 100);
  const shui = scoreSpoken("学生", "水");
  assert.ok(shui.score > 0, String(shui.score));
  assert.ok(shui.score >= 25 && shui.score <= 55, String(shui.score));
  assert.ok(scoreSpoken("学生", "雪生").score >= 70);
  for (const heard of ["学", "雪"]) {
    const part = scoreSpoken("学生", heard).score;
    assert.ok(part >= 30 && part <= 60, heard + " " + part);
  }
  const homophone = scoreSpoken("谢谢", "写写").score;
  assert.ok(homophone >= 80 && homophone < 100, String(homophone));
});

test("Build 16: unrelated words still score very low", () => {
  assert.ok(scoreSpoken("苹果", "你好").score <= 15);
  assert.ok(scoreSpoken("我", "三").score <= 15);
  assert.ok(scoreSpoken("苹果", "香蕉").score <= 15);
});

test("Build 16: pinyin syllables are compared by initial and final", () => {
  assert.deepEqual(splitSyllable("xue"), { initial: "x", final: "ve" });
  assert.deepEqual(splitSyllable("yu"), { initial: "", final: "v" });
  assert.deepEqual(splitSyllable("wei"), { initial: "", final: "ui" });
  assert.equal(syllableSimilarity("xue", "xue"), 1);
  assert.ok(syllableSimilarity("xue", "shui") >= 0.7);
  assert.ok(syllableSimilarity("sheng", "shen") >= 0.8);
  assert.ok(syllableSimilarity("zhi", "ji") >= 0.8);
  assert.equal(syllableSimilarity("ping", "ni"), 0);
});
