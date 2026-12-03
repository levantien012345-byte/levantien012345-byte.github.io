import assert from "node:assert/strict";
import test from "node:test";
import { blankParts, cardImage, cardLine, planUsageRounds, planVocabRounds, practiceLines, questionsInRound, retryQuiz, reviewSteps, roundTotals, stepWordIds, type RoundWord } from "./vocab-rounds";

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

test("the card keeps the longest sentence and practice uses the other one", () => {
  for (const item of words) {
    const card = cardLine(item);
    const practice = practiceLines(item);
    assert.ok(card);
    assert.ok(practice.every((line) => line.hanzi !== card.hanzi));
    assert.ok(exampleIsLongest(item, card.hanzi));
  }
  const steps = planVocabRounds(words);
  for (const step of steps) {
    if (step.kind !== "blank" && step.kind !== "sent-listen" && step.kind !== "judge" && step.kind !== "sent-match") continue;
    const owners = step.kind === "sent-match" ? step.items.map((item) => ({ id: item.wordId, hanzi: item.hanzi })) : [{ id: step.wordId, hanzi: step.kind === "judge" ? step.audio : step.hanzi }];
    for (const owner of owners) {
      const item = words.find((word) => word.id === owner.id)!;
      const card = cardLine(item)!;
      if (practiceLines(item).some((line) => line.hanzi !== card.hanzi)) assert.notEqual(owner.hanzi, card.hanzi);
    }
    if (step.kind === "blank") {
      const item = words.find((word) => word.id === step.wordId)!;
      assert.ok(step.chips.includes(item.hanzi));
      const filled = blankParts(step.hanzi, item.hanzi, "数字");
      assert.equal(`${filled.before}${filled.token}${filled.after}`, step.hanzi.replace(item.hanzi, "数字"));
      assert.equal(filled.token, "数字");
      assert.ok(filled.before.endsWith(step.hanzi.slice(0, step.hanzi.indexOf(item.hanzi)).slice(-1)) || filled.before === step.hanzi.slice(0, step.hanzi.indexOf(item.hanzi)));
    }
  }
  const box = blankParts("这个箱子有点儿重。", "重", "数字");
  assert.equal(box.before, "这个箱子有点儿");
  assert.equal(box.token, "数字");
  assert.equal(box.after, "。");
  const earlier = blankParts("这个箱子有点儿重。", "重", "箱子");
  assert.equal(earlier.before, "这个箱子有点儿");
  assert.equal(earlier.token, "箱子");
});

test("l3-01 shows cards, then usage, then one or two mixed questions", () => {
  const steps = planUsageRounds(words);
  const round = steps.filter((step) => step.round === 1);
  assert.deepEqual(round.slice(0, 5).map((step) => step.kind), ["learn", "learn", "learn", "learn", "learn"]);
  assert.deepEqual(round.slice(5, 10).map((step) => step.kind), ["usage", "usage", "usage", "usage", "usage"]);
  assert.equal(round.filter((step) => step.kind === "usage").every((step) => step.kind === "usage" && step.lines.length >= 1 && step.lines.length <= 2), true);
  const quizzes = round.filter((step) => step.kind !== "learn" && step.kind !== "usage");
  for (const item of words.slice(0, 5)) {
    const mine = quizzes.filter((step) => stepWordIds(step).includes(item.id) && !step.id.startsWith("rev-"));
    assert.ok(mine.length >= 1 && mine.length <= 2, `${item.id} has ${mine.length}`);
  }
  for (let round = 1; round <= 5; round += 1) {
    const quizzesInRound = steps.filter((step) => step.round === round && step.kind !== "learn" && step.kind !== "usage");
    for (let index = 1; index < quizzesInRound.length; index += 1) assert.notEqual(quizzesInRound[index].kind, quizzesInRound[index - 1].kind, `round ${round}`);
    const pictured = words.slice((round - 1) * 5, round * 5).filter((item) => cardImage(item));
    if (pictured.length) assert.ok(quizzesInRound.some((step) => step.kind === "judge" || step.kind === "listen"));
  }
  for (const step of quizzes) {
    if (step.kind !== "judge") continue;
    assert.ok(step.image);
    assert.equal(step.image, cardImage(words.find((item) => item.id === step.wordId)!));
  }
  const later = questionsInRound(steps, 2).filter((step) => step.kind !== "usage");
  assert.ok(later.some((step) => step.id.startsWith("rev-")));
  assert.equal(planVocabRounds(words).some((step) => step.kind === "usage"), false);
});

function exampleIsLongest(item: RoundWord, hanzi: string) {
  const lines = (item.examples ?? []).map((line) => line.hanzi);
  return lines.includes(hanzi) && hanzi.length === Math.max(...lines.map((line) => line.length));
}
