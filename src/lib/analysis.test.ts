import assert from "node:assert/strict";
import test from "node:test";
import { lookupIntro, resolveAnalysis } from "./intro-lexicon";

test("analysis opens lesson words that are not in the original intro list", () => {
  assert.equal(lookupIntro("朋友"), null);
  const friend = resolveAnalysis("朋友");
  assert.ok(friend);
  assert.equal(friend.hanzi, "朋友");
  assert.ok(friend.pinyin.length > 0);
  assert.match(friend.vi, /bạn/);

  const body = resolveAnalysis("身体");
  assert.ok(body);
  assert.match(body.vi, /cơ thể|sức khỏe/);

  const manner = resolveAnalysis("样");
  assert.ok(manner);
  assert.equal(manner.pinyin, "yàng");
  assert.match(manner.vi, /kiểu/);
});

test("analysis stays empty until a real word is available", () => {
  assert.equal(resolveAnalysis(null), null);
  assert.equal(resolveAnalysis("   "), null);
  assert.equal(resolveAnalysis("???"), null);
  assert.ok(resolveAnalysis("妈妈"));
});
