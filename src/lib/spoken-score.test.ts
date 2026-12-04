import assert from "node:assert/strict";
import test from "node:test";
import { readingCounts } from "./score-streak";
import { bareSyllables, scoreSpoken } from "./spoken-score";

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
