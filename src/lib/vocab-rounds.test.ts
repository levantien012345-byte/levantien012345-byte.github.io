import assert from "node:assert/strict";
import test from "node:test";
import { planVocabRounds, retryQuiz, reviewSteps, roundTotals, stepWordIds, type RoundWord } from "./vocab-rounds";

function word(index: number): RoundWord {
  return {
    id: `w${index}`,
    hanzi: `字${index}`,
    pinyin: `zi${index}`,
    pos: "danh từ",
    image: "1f4cf",
    meaning: { vi: `nghĩa ${index}`, th: `ความหมาย ${index}` },
    examples: [{ hanzi: `今天字${index}很好。`, pinyin: "jīntiān", meaning: { vi: `Hôm nay nghĩa ${index}.`, th: "วันนี้" } }],
  };
}

const words = Array.from({ length: 25 }, (_, index) => word(index + 1));

test("level 3 lessons split into rounds of five plus a review", () => {
  const totals = roundTotals(words);
  assert.equal(totals.groups, 5);
  assert.equal(totals.size, 5);
  const steps = planVocabRounds(words);
  const learned = steps.filter((step) => step.kind === "learn").map((step) => step.wordId);
  assert.deepEqual(learned, words.map((item) => item.id));
  assert.deepEqual(steps.slice(0, 5).map((step) => step.kind), ["learn", "learn", "learn", "learn", "learn"]);
  const quizzed = new Set(steps.filter((step) => step.kind !== "learn").flatMap(stepWordIds));
  for (const item of words) assert.ok(quizzed.has(item.id), item.id);
  for (let index = 1; index < steps.length; index += 1) {
    const previous = steps[index - 1];
    const current = steps[index];
    if (previous.kind !== "learn" && current.kind !== "learn") assert.notEqual(previous.kind, current.kind);
  }
});

test("a miss becomes a different quiz and the review prefers weak words", () => {
  const again = retryQuiz(words[0], words, "meaning", 0);
  assert.notEqual(again.kind, "meaning");
  assert.ok(stepWordIds(again).includes(words[0].id));
  const review = reviewSteps(words, { w3: 2, w9: 1 });
  assert.ok(review.length <= 4);
  assert.equal(stepWordIds(review[0])[0], "w3");
  const calm = reviewSteps(words, {});
  assert.equal(calm.length, 4);
});
