import assert from "node:assert/strict";
import test from "node:test";
import { cardImage, planVocabRounds, questionsInRound, retryQuiz, reviewSteps, roundTotals, stepWordIds, type RoundWord } from "./vocab-rounds";

function word(index: number, hanzi = `字${index}`): RoundWord {
  return {
    id: `w${index}`,
    hanzi,
    pinyin: `zi${index}`,
    pos: "danh từ",
    image: hanzi === "重" ? "1f4c6" : hanzi === "身高" ? "1f4cf" : "1f4c6",
    meaning: { vi: `nghĩa ${index}`, th: `ความหมาย ${index}` },
    examples: [
      { hanzi: `今天${hanzi}很好。`, pinyin: "jīntiān", meaning: { vi: `Hôm nay ${index}.`, th: "วันนี้" } },
      { hanzi: `${hanzi}很重要。`, pinyin: "hěn", meaning: { vi: `Rất ${index}.`, th: "มาก" } },
    ],
  };
}

const words = Array.from({ length: 25 }, (_, index) => word(index + 1, index === 5 ? "重" : index === 0 ? "身高" : `字${index + 1}`));

test("each round is five cards and about ten to twelve questions", () => {
  const totals = roundTotals(words);
  assert.equal(totals.groups, 5);
  const steps = planVocabRounds(words);
  assert.deepEqual(steps.slice(0, 5).map((step) => step.kind), ["learn", "learn", "learn", "learn", "learn"]);
  for (let round = 1; round <= 5; round += 1) {
    const questions = questionsInRound(steps, round);
    assert.ok(questions.length >= 10 && questions.length <= 12, `round ${round} has ${questions.length}`);
    const chunk = words.slice((round - 1) * 5, round * 5);
    for (const item of chunk) {
      const wordLevel = questions.filter((step) => (step.kind === "meaning" || step.kind === "listen" || step.kind === "match") && stepWordIds(step).includes(item.id));
      const sentence = questions.filter((step) => (step.kind === "blank" || step.kind === "sent-listen" || step.kind === "judge" || step.kind === "sent-match") && stepWordIds(step).includes(item.id));
      assert.ok(wordLevel.length <= 1, `${item.id} word quizzes ${wordLevel.length}`);
      assert.ok(sentence.length >= 1 && sentence.length <= 2, `${item.id} sentence quizzes ${sentence.length}`);
    }
  }
  for (let index = 1; index < steps.length; index += 1) {
    const previous = steps[index - 1];
    const current = steps[index];
    if (previous.kind !== "learn" && current.kind !== "learn") assert.notEqual(previous.kind, current.kind);
  }
});

test("irrelevant pictures are hidden and a miss changes the quiz", () => {
  assert.equal(cardImage(words.find((item) => item.hanzi === "重")!), undefined);
  assert.equal(cardImage(words.find((item) => item.hanzi === "身高")!), "1f4cf");
  const again = retryQuiz(words[0], words, "meaning", 0);
  assert.notEqual(again.kind, "meaning");
  const review = reviewSteps(words, { w3: 2, w9: 1 });
  assert.equal(stepWordIds(review[0])[0], "w3");
});
