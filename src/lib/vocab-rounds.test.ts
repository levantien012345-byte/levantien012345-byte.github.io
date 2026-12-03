import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { blankDistractorOk, blankParts, cardImage, cardLine, gradeTry, pairReveal, planUsageRounds, planVocabRounds, practiceLines, questionsInRound, retryQuiz, reviewSteps, roundTotals, segmentByWords, stepWordIds, type RoundWord } from "./vocab-rounds";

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

test("l3-01 teaches one word at a time, then reviews the round", () => {
  const steps = planUsageRounds(words);
  for (let round = 1; round <= 5; round += 1) {
    const chunk = words.slice((round - 1) * 5, round * 5);
    const body = steps.filter((step) => step.round === round);
    const units = body.filter((step) => step.id.startsWith("learn-") || step.id.startsWith("usage-") || step.id.startsWith("q-"));
    chunk.forEach((item, index) => {
      const slice = units.slice(index * 3, index * 3 + 3);
      assert.deepEqual(slice.map((step) => step.kind), ["learn", "usage", slice[2].kind]);
      assert.equal(slice[0].kind === "learn" && slice[0].wordId, item.id);
      assert.equal(slice[1].kind === "usage" && slice[1].wordId, item.id);
      assert.equal(slice[1].kind === "usage" && slice[1].lines.length, 1);
      assert.equal(slice[2].kind === "learn" || slice[2].kind === "usage", false);
      assert.ok(stepWordIds(slice[2]).includes(item.id));
    });
    const summary = body.filter((step) => step.id.startsWith("match-") || step.id.startsWith("sum-") || step.id.startsWith("rev-"));
    assert.ok(summary.length >= 1 && summary.length <= 2, `round ${round} summary ${summary.length}`);
    const quizzes = body.filter((step) => step.kind !== "learn" && step.kind !== "usage");
    for (let index = 1; index < quizzes.length; index += 1) assert.notEqual(quizzes[index].kind, quizzes[index - 1].kind, `round ${round}`);
  }
  assert.ok(steps.some((step) => step.round === 2 && step.id.startsWith("rev-")));
  assert.equal(planVocabRounds(words).some((step) => step.kind === "usage"), false);
});

test("every l3-01 fill-in has one answer and no distractor from the sentence", () => {
  const course = JSON.parse(readFileSync(new URL("../../public/course/level-3.json", import.meta.url), "utf8")) as { lessons: { id: string; parts: { words: RoundWord[] }[] }[] };
  const words = course.lessons.find((lesson) => lesson.id === "l3-01")!.parts.flatMap((part) => part.words);
  const known = words.flatMap((word) => (word.examples ?? []).map((line) => line.hanzi));
  const steps = planUsageRounds(words).filter((step) => step.kind === "blank");
  assert.ok(steps.length > 0);
  for (const step of steps) {
    const answer = words.find((word) => word.id === step.wordId)!.hanzi;
    assert.equal(step.chips.filter((chip) => chip === answer).length, 1);
    assert.equal(step.hanzi.includes(answer), true);
    for (const chip of step.chips) {
      if (chip === answer) continue;
      assert.equal(blankDistractorOk(step.hanzi, answer, chip, known), true, `${chip} fits ${step.hanzi}`);
      assert.equal(step.hanzi.includes(chip), false);
    }
  }
  const height = "我的身高大约一米六五。";
  assert.equal(blankDistractorOk(height, "身高", "大约", known), false);
  assert.equal(blankDistractorOk(height, "身高", "厘米", known), true);
  assert.equal(blankDistractorOk("这个箱子有点儿重。", "重", "体重", known), false);
  assert.equal(blankDistractorOk("这个箱子有点儿重。", "重", "超重", known), false);
});

test("a wrong answer is revealed only on the second miss", () => {
  assert.deepEqual(gradeTry(0, false), { tries: 1, pass: false, reveal: false, combo: false });
  assert.deepEqual(gradeTry(1, false), { tries: 2, pass: false, reveal: true, combo: false });
  assert.deepEqual(gradeTry(0, true), { tries: 0, pass: true, reveal: false, combo: true });
  assert.deepEqual(gradeTry(1, true), { tries: 1, pass: true, reveal: false, combo: false });
  assert.deepEqual(pairReveal(0), { misses: 1, reveal: false });
  assert.deepEqual(pairReveal(1), { misses: 2, reveal: true });
});

test("lesson words stay whole inside a sentence", () => {
  const parts = segmentByWords("他的身高是一米八。", ["身高", "米", "厘米"]);
  assert.ok(parts.some((part) => part.text === "身高" && part.tappable));
  assert.equal(parts.some((part) => part.text === "身"), false);
  assert.ok(segmentByWords("一米大约有一百厘米。", ["米", "厘米"]).some((part) => part.text === "厘米"));
});

function exampleIsLongest(item: RoundWord, hanzi: string) {
  const lines = (item.examples ?? []).map((line) => line.hanzi);
  return lines.includes(hanzi) && hanzi.length === Math.max(...lines.map((line) => line.length));
}
