import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { lookupGloss } from "./intro-lexicon";
import { segmentWithExtra } from "./intro-lexicon";
import { L1_NOTES } from "./l1-notes";
import { L2_NOTES } from "./l2-notes";
import { L3_01_NOTES } from "./l3-01-notes";
import { L4_NOTES } from "./l4-notes";
import { ROUND_LESSONS, blankDistractorOk, blankParts, chunkWords, bubbleVisible, cardImage, cardLine, choiceControl, choiceStrikes, columnPick, fourChoicesClearSheet, gradeTry, listenPinyinVisible, listenTapSubmits, locksLastPairAutomatically, pairReveal, placePopover, planLaterLevels, planUsageRounds, planVocabRounds, practiceLines, questionsInRound, revealedChoiceFaces, retryQuiz, reviewSteps, roundTotals, segmentByWords, stepWordIds, toggleWord, usesMiniRounds, type ChoicePhase, type RoundWord } from "./vocab-rounds";
import { isV2Lesson } from "./v2-lessons";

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

test("every level 4 lesson teaches one word, one sentence, then one game", () => {
  const course = JSON.parse(readFileSync(new URL("../../public/course/level-4.json", import.meta.url), "utf8")) as { lessons: { id: string; parts: { words: RoundWord[] }[] }[] };
  assert.equal(course.lessons.length, 24);
  for (const lesson of course.lessons) {
    assert.equal(usesMiniRounds(lesson.id), true, lesson.id);
    assert.equal(ROUND_LESSONS.has(lesson.id), true, lesson.id);
    const words = lesson.parts.flatMap((part) => part.words);
    const steps = planUsageRounds(words);
    for (let round = 1; round <= 5; round += 1) {
      const chunk = words.slice((round - 1) * 5, round * 5);
      const body = steps.filter((step) => step.round === round);
      const units = body.filter((step) => step.id.startsWith("learn-") || step.id.startsWith("usage-") || step.id.startsWith("q-"));
      chunk.forEach((item, index) => {
        const slice = units.slice(index * 3, index * 3 + 3);
        assert.deepEqual(slice.map((step) => step.kind), ["learn", "usage", slice[2].kind], `${lesson.id} ${item.hanzi}`);
        assert.equal(slice[1].kind === "usage" && slice[1].lines.length, 1);
        assert.equal(slice[2].kind === "learn" || slice[2].kind === "usage", false);
      });
      const summary = body.filter((step) => step.id.startsWith("match-") || step.id.startsWith("sum-") || step.id.startsWith("rev-"));
      assert.ok(summary.length >= 1 && summary.length <= 2, `${lesson.id} round ${round}`);
    }
    const kinds = new Set(steps.map((step) => step.kind));
    for (const kind of ["learn", "usage", "match"] as const) assert.equal(kinds.has(kind), true, `${lesson.id} ${kind}`);
    assert.ok((["meaning", "listen", "blank", "sent-listen", "judge"] as const).some((kind) => kinds.has(kind)), lesson.id);
    assert.ok(reviewSteps(words, { [words[0].id]: 2 }, true).length >= 1, lesson.id);
  }
  const hold = course.lessons.flatMap((lesson) => lesson.parts.flatMap((part) => part.words)).find((item) => item.hanzi === "挽回");
  const rank = course.lessons.flatMap((lesson) => lesson.parts.flatMap((part) => part.words)).find((item) => item.hanzi === "辈分");
  assert.equal(hold?.image, "1f91d");
  assert.equal(cardImage(hold!), "1f91d");
  assert.equal(rank?.image, undefined);
  assert.equal(cardImage(rank!), undefined);
  assert.equal(usesMiniRounds("l3-02"), false);
  assert.equal(Object.keys(L4_NOTES).length, 600);
  for (const note of Object.values(L4_NOTES)) {
    assert.ok(note.usage.length > 8);
    assert.ok(note.usageTh.length > 8);
    assert.ok(note.examples.length >= 1);
    assert.ok(note.examples.every((line) => line.hanzi && line.pinyin && line.vi && line.th));
  }
});

test("every level 1 lesson teaches one word, one sentence, then one game", () => {
  const course = JSON.parse(readFileSync(new URL("../../public/course/level-1.json", import.meta.url), "utf8")) as { lessons: { id: string; parts: { words: RoundWord[] }[] }[] };
  assert.equal(course.lessons.length, 25);
  const textOnly = new Set(["meaning", "blank", "sent-listen"]);
  for (const lesson of course.lessons) {
    assert.equal(usesMiniRounds(lesson.id), true, lesson.id);
    assert.equal(ROUND_LESSONS.has(lesson.id), true, lesson.id);
    const words = lesson.parts.flatMap((part) => part.words);
    const seen = new Map<string, string>();
    for (const word of words) {
      if (!word.image) {
        assert.equal(cardImage(word), undefined, word.hanzi);
        continue;
      }
      assert.equal(cardImage(word), word.image, word.hanzi);
      assert.equal(seen.has(word.image), false, `${lesson.id} ${word.hanzi}`);
      seen.set(word.image, word.hanzi);
    }
    const steps = planUsageRounds(words);
    const units = steps.filter((step) => step.id.startsWith("learn-") || step.id.startsWith("usage-") || step.id.startsWith("q-"));
    assert.equal(units.length, words.length * 3, lesson.id);
    words.forEach((item, index) => {
      const slice = units.slice(index * 3, index * 3 + 3);
      assert.equal(slice[0].kind, "learn", `${lesson.id} ${item.hanzi}`);
      assert.equal(slice[1].kind, "usage", `${lesson.id} ${item.hanzi}`);
      assert.equal(slice[1].kind === "usage" && slice[1].lines.length, 1);
      assert.equal(slice[1].kind === "usage" && slice[1].lines[0].hanzi.includes(item.hanzi), true, item.hanzi);
      const quiz = slice[2];
      if (item.image) {
        assert.ok(quiz.kind === "listen" || quiz.kind === "judge", `${lesson.id} ${item.hanzi} ${quiz.kind}`);
        if (quiz.kind === "listen") {
          assert.equal(quiz.pictures, true);
          const images = quiz.optionIds.map((id) => words.find((word) => word.id === id)?.image).filter(Boolean);
          assert.equal(new Set(images).size, images.length, `${lesson.id} ${item.hanzi}`);
        }
        if (quiz.kind === "judge") assert.equal(quiz.image, item.image);
      } else {
        assert.equal(textOnly.has(quiz.kind), true, `${lesson.id} ${item.hanzi} ${quiz.kind}`);
      }
    });
    for (const round of new Set(steps.map((step) => step.round))) {
      const summary = steps.filter((step) => step.round === round && (step.id.startsWith("match-") || step.id.startsWith("sum-") || step.id.startsWith("rev-")));
      assert.ok(summary.length >= 1 && summary.length <= 2, `${lesson.id} round ${round}`);
    }
  }
  const water = course.lessons.flatMap((lesson) => lesson.parts.flatMap((part) => part.words)).find((item) => item.hanzi === "水");
  const today = course.lessons.flatMap((lesson) => lesson.parts.flatMap((part) => part.words)).find((item) => item.hanzi === "今天");
  assert.equal(water?.image, "1f964");
  assert.equal(today?.image, "1f4c5");
  assert.equal(usesMiniRounds("l3-02"), false);
  assert.equal(usesMiniRounds("l5-01"), false);
  const later = planLaterLevels(
    [
      { id: "l5-01-w1", hanzi: "合住", pinyin: "hézhù", pos: "động từ", meaning: { vi: "ở chung", th: "อยู่ร่วมกัน" } },
      { id: "l5-01-w2", hanzi: "分租", pinyin: "fēnzū", pos: "động từ", meaning: { vi: "thuê từng phần", th: "เช่าแยก" } },
    ],
    [{ hanzi: "合住比分租省一点。", pinyin: "Hézhù bǐ fēnzū shěng yìdiǎn.", meaning: { vi: "Ở chung rẻ hơn.", th: "อยู่ร่วมกันถูกกว่า" } }],
  );
  assert.equal(later[0]?.kind, "learn");
  assert.equal(later[1]?.kind, "usage");
  if (later[1]?.kind === "usage") assert.equal(later[1].lines[0]?.hanzi, "合住比分租省一点。");
  assert.equal(later.at(-1)?.kind, "match");
  assert.equal(ROUND_LESSONS.has("l5-01") && ROUND_LESSONS.has("l6-01") && ROUND_LESSONS.has("l7-24"), true);
});

test("every level 1 word and tapped token has a written analysis", () => {
  const course = JSON.parse(readFileSync(new URL("../../public/course/level-1.json", import.meta.url), "utf8")) as { lessons: { id: string; parts: { words: RoundWord[] }[] }[] };
  assert.equal(course.lessons.length, 25);
  for (const lesson of course.lessons) {
    const words = lesson.parts.flatMap((part) => part.words);
    const lexicon = words.map((word) => word.hanzi);
    for (const word of words) {
      const note = L1_NOTES[word.hanzi];
      assert.ok(note, `${lesson.id} ${word.hanzi}`);
      assert.ok(note.usage.length > 8, word.hanzi);
      assert.ok(note.usageTh.length > 0, word.hanzi);
      assert.ok(note.examples.length >= 1, word.hanzi);
      for (const line of word.examples ?? []) {
        for (const part of segmentWithExtra(line.hanzi, lexicon)) {
          if (!/[\u3400-\u9fff]/.test(part.text)) continue;
          assert.ok(L1_NOTES[part.text]?.usage, `${lesson.id} ${part.text} in ${line.hanzi}`);
        }
      }
    }
  }
  assert.equal(L1_NOTES["兰"]?.examples[0]?.hanzi.includes("兰"), true);
  assert.ok(L1_NOTES["好"]?.usage);
  assert.equal(L1_NOTES["水"]?.usage.includes("nước"), true);
  assert.equal(L1_NOTES["水"]?.usageTh.includes("น้ำ"), true);
});

test("every level 2 lesson teaches one word, one sentence, then one game", () => {
  const course = JSON.parse(readFileSync(new URL("../../public/course/level-2.json", import.meta.url), "utf8")) as { lessons: { id: string; parts: { words: RoundWord[] }[] }[] };
  assert.equal(course.lessons.length, 24);
  const textOnly = new Set(["meaning", "blank", "sent-listen"]);
  for (const lesson of course.lessons) {
    assert.equal(usesMiniRounds(lesson.id), true, lesson.id);
    assert.equal(ROUND_LESSONS.has(lesson.id), true, lesson.id);
    const words = lesson.parts.flatMap((part) => part.words);
    const seen = new Map<string, string>();
    for (const word of words) {
      assert.ok(L2_NOTES[word.hanzi]?.usage, word.hanzi);
      if (!word.image) {
        assert.equal(cardImage(word), undefined, word.hanzi);
        continue;
      }
      assert.equal(cardImage(word), word.image, word.hanzi);
      assert.equal(seen.has(word.image), false, `${lesson.id} ${word.hanzi}`);
      seen.set(word.image, word.hanzi);
    }
    const steps = planUsageRounds(words);
    const rounds = new Set(steps.map((step) => step.round));
    // v2 lessons (update 10) teach 8 words, so they run fewer rounds than the older 12–13-word lessons.
    assert.equal(rounds.size, isV2Lesson(lesson.id) ? chunkWords(words).length : 3, lesson.id);
    const units = steps.filter((step) => step.id.startsWith("learn-") || step.id.startsWith("usage-") || step.id.startsWith("q-"));
    assert.equal(units.length, words.length * 3, lesson.id);
    words.forEach((item, index) => {
      const slice = units.slice(index * 3, index * 3 + 3);
      assert.equal(slice[0].kind, "learn", `${lesson.id} ${item.hanzi}`);
      assert.equal(slice[1].kind, "usage", `${lesson.id} ${item.hanzi}`);
      assert.equal(slice[1].kind === "usage" && slice[1].lines[0].hanzi.includes(item.hanzi), true, item.hanzi);
      const quiz = slice[2];
      if (item.image) assert.ok(quiz.kind === "listen" || quiz.kind === "judge", `${lesson.id} ${item.hanzi}`);
      else assert.equal(textOnly.has(quiz.kind), true, `${lesson.id} ${item.hanzi} ${quiz.kind}`);
    });
  }
  assert.equal(usesMiniRounds("l1-01"), true);
  assert.equal(usesMiniRounds("l3-02"), false);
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
  assert.deepEqual(gradeTry(0, false, 3), { tries: 1, pass: false, reveal: false, combo: false });
  assert.deepEqual(gradeTry(1, false, 3), { tries: 2, pass: false, reveal: false, combo: false });
  assert.deepEqual(gradeTry(2, false, 3), { tries: 3, pass: false, reveal: true, combo: false });
  assert.equal(gradeTry(0, true, 3).combo, true);
  assert.equal(gradeTry(1, true, 3).combo, false);
  assert.equal(gradeTry(2, true, 3).pass, true);
  assert.equal(gradeTry(2, true, 3).combo, false);
  assert.equal(choiceStrikes("listen"), 3);
  assert.equal(choiceStrikes("blank"), 3);
  assert.equal(choiceStrikes("judge"), 2);
  assert.equal(choiceStrikes("match"), 2);
  assert.equal(choiceStrikes("meaning"), 2);
  assert.equal(listenPinyinVisible(false), false);
  assert.equal(listenPinyinVisible(true), true);
});

test("the word card stays inside the phone screen and off the answer sheet", () => {
  const card = { width: 220, height: 176 };
  for (const [width, height] of [[390, 844], [375, 667]] as const) {
    const low = placePopover({ anchorTop: height - 70, anchorBottom: height - 40, anchorLeft: 24, ...card, viewportWidth: width, viewportHeight: height, safeTop: 12, safeBottom: 34 });
    assert.ok(low.top >= 12, `top ${low.top}`);
    assert.ok(low.top + card.height <= height - 34, `bottom ${low.top + card.height}`);
    assert.ok(low.top + card.height <= height - 70, "covers the tapped word");
    const high = placePopover({ anchorTop: 80, anchorBottom: 120, anchorLeft: width - 40, ...card, viewportWidth: width, viewportHeight: height, safeTop: 12, safeBottom: 34 });
    assert.ok(high.top >= 120, "covers the word from above");
    assert.ok(high.left + card.width <= width - 8);
    const sheet = placePopover({ anchorTop: height - 160, anchorBottom: height - 120, anchorLeft: 16, ...card, viewportWidth: width, viewportHeight: height, safeTop: 12, safeBottom: 34, obstacleTop: height - 220, anchorInObstacle: true });
    assert.ok(sheet.top + card.height <= height - 220, `sheet overlap ${sheet.top}`);
    assert.ok(sheet.top >= 12 && sheet.left >= 8);
    const explanation = { top: 280, bottom: 520, left: 16, right: width - 16 };
    const beside = placePopover({ anchorTop: 430, anchorBottom: 470, anchorLeft: 40, ...card, viewportWidth: width, viewportHeight: height, safeTop: 12, safeBottom: 34, blocked: [explanation] });
    const box = { top: beside.top, bottom: beside.top + card.height, left: beside.left, right: beside.left + card.width };
    assert.ok(box.top >= 12 && box.bottom <= height - 34);
    assert.equal(box.top < explanation.bottom && box.bottom > explanation.top && box.left < explanation.right && box.right > explanation.left, false);
  }
});

test("a four-card tap submits, and the answer sheet shows every choice", () => {
  assert.equal(listenTapSubmits("card"), true);
  assert.equal(listenTapSubmits("hanzi"), true);
  assert.equal(listenTapSubmits("speaker"), false);
  assert.equal(listenTapSubmits("gloss"), false);
  assert.equal(bubbleVisible(false), true);
  assert.equal(bubbleVisible(true), false);
  const options = [
    { hanzi: "身高", pinyin: "shēn gāo", meaning: { vi: "chiều cao", th: "ส่วนสูง" } },
    { hanzi: "体重", pinyin: "tǐ zhòng", meaning: { vi: "cân nặng", th: "น้ำหนัก" } },
    { hanzi: "机场", pinyin: "jī chǎng", meaning: { vi: "sân bay", th: "สนามบิน" } },
    { hanzi: "旅客", pinyin: "lǚ kè", meaning: { vi: "hành khách", th: "ผู้โดยสาร" } },
  ];
  assert.deepEqual(revealedChoiceFaces(options, false), []);
  const faces = revealedChoiceFaces(options, true);
  assert.equal(faces.length, 4);
  assert.deepEqual(faces.map((face) => face.hanzi), ["身高", "体重", "机场", "旅客"]);
  assert.ok(faces.every((face) => face.pinyin && face.vi));
  for (const [width, height] of [[390, 844], [375, 667]] as const) {
    assert.equal(fourChoicesClearSheet(height, 192, 220, 108), true, `listen ${width}x${height}`);
    assert.equal(fourChoicesClearSheet(height, 260, 220, 78), true, `blank ${width}x${height}`);
    assert.equal(fourChoicesClearSheet(height, 260, 220, 200), false, `tall ${width}x${height}`);
  }
});

test("dịch and the speaker stay live on every four-card screen", () => {
  const phases: ChoicePhase[] = ["answering", "locked", "sheet"];
  for (const phase of phases) {
    assert.equal(choiceControl("gloss", phase), "popover", phase);
    assert.equal(choiceControl("speaker", phase), "speak", phase);
    assert.notEqual(choiceControl("gloss", phase), "submit");
    assert.notEqual(choiceControl("speaker", phase), "submit");
  }
  assert.equal(choiceControl("card", "answering"), "submit");
  assert.equal(choiceControl("hanzi", "answering"), "submit");
  assert.equal(choiceControl("card", "locked"), "ignore");
  assert.equal(choiceControl("hanzi", "locked"), "ignore");
  assert.equal(choiceControl("card", "sheet"), "ignore");
  assert.equal(choiceControl("hanzi", "sheet"), "ignore");
  const pictured = ["身高", "体重", "机场", "旅客"].map((hanzi, index) => word(index + 1, hanzi));
  for (const hanzi of ["体重", "机场", "旅客"]) pictured.find((item) => item.hanzi === hanzi)!.image = hanzi === "体重" ? "2696" : hanzi === "机场" ? "1f6eb" : "1f9d1";
  const rounds = new Set<number>();
  for (const step of planUsageRounds(pictured.concat(words.slice(4)))) {
    if (step.kind !== "listen") continue;
    rounds.add(step.round);
    assert.equal(step.optionIds.length, 4);
    for (const phase of phases) assert.equal(choiceControl("gloss", phase), "popover");
  }
  assert.ok(rounds.size >= 1);
  const retry = retryQuiz(pictured[0], pictured, "meaning", 0, true);
  assert.equal(retry.kind === "listen" || retry.round > roundTotals(pictured).groups, true);
  if (retry.kind === "listen") {
    for (const phase of phases) {
      assert.equal(choiceControl("speaker", phase), "speak");
      assert.equal(choiceControl("gloss", phase), "popover");
    }
  }
});

test("the same word closes the card and the last pair stays for the player", () => {
  assert.equal(toggleWord({ hanzi: "他", sentence: "他的身高是一米八。" }, "他", "他的身高是一米八。"), null);
  assert.deepEqual(toggleWord({ hanzi: "他", sentence: "他的身高是一米八。" }, "身高", "他的身高是一米八。"), { hanzi: "身高", sentence: "他的身高是一米八。" });
  assert.equal(locksLastPairAutomatically(true, 2, 3), false);
  assert.equal(locksLastPairAutomatically(false, 2, 3), true);
});

test("a matching column can switch or clear its pick", () => {
  assert.equal(columnPick(null, "a", []), "a");
  assert.equal(columnPick("a", "b", []), "b");
  assert.equal(columnPick("a", "a", []), null);
  assert.equal(columnPick("a", "b", ["b"]), "a");
});

test("lesson words stay whole inside a sentence", () => {
  const parts = segmentByWords("他的身高是一米八。", ["身高", "米", "厘米"]);
  assert.ok(parts.some((part) => part.text === "身高" && part.tappable));
  assert.equal(parts.some((part) => part.text === "身"), false);
  assert.ok(segmentByWords("一米大约有一百厘米。", ["米", "厘米"]).some((part) => part.text === "厘米"));
});

test("every l3-01 word and sentence on screen has audio and a meaning", () => {
  const course = JSON.parse(readFileSync(new URL("../../public/course/level-3.json", import.meta.url), "utf8")) as { lessons: { id: string; parts: { words: RoundWord[] }[] }[] };
  const lessonWords = course.lessons.find((lesson) => lesson.id === "l3-01")!.parts.flatMap((part) => part.words);
  const lexicon = lessonWords.map((word) => word.hanzi);
  const spoken = new Set<string>();
  const tokens = new Set<string>();
  const addSentence = (sentence: string | undefined) => {
    if (!sentence || !/[\u3400-\u9fff]/.test(sentence) || spoken.has(sentence)) return;
    spoken.add(sentence);
    for (const part of segmentByWords(sentence, lexicon)) {
      if (!part.tappable) continue;
      tokens.add(part.text);
      spoken.add(part.text);
    }
  };
  for (const word of lessonWords) {
    addSentence(word.hanzi);
    for (const line of word.examples ?? []) addSentence(line.hanzi);
  }
  for (const note of Object.values(L3_01_NOTES)) for (const line of note.examples) addSentence(line.hanzi);
  for (const step of planUsageRounds(lessonWords)) {
    if (step.kind === "learn" || step.kind === "meaning" || step.kind === "listen") addSentence(lessonWords.find((word) => word.id === step.wordId)?.hanzi);
    if (step.kind === "usage") step.lines.forEach((line) => addSentence(line.hanzi));
    if (step.kind === "blank" || step.kind === "sent-listen") addSentence(step.hanzi);
    if (step.kind === "judge") {
      addSentence(step.audio);
      addSentence(step.shown);
    }
    if (step.kind === "match") step.wordIds.forEach((id) => addSentence(lessonWords.find((word) => word.id === id)?.hanzi));
  }
  for (const token of [...tokens]) for (const line of lookupGloss(token)?.examples ?? []) addSentence(line.hanzi);
  const root = new URL("../../public/audio/", import.meta.url);
  const missingAudio: string[] = [];
  const missingGloss: string[] = [];
  for (const text of spoken) {
    const id = createHash("sha256").update(text).digest("hex").slice(0, 16);
    if (!existsSync(new URL(`${id}.mp3`, root))) missingAudio.push(text);
  }
  for (const token of tokens) {
    if (!lessonWords.some((word) => word.hanzi === token) && !lookupGloss(token)?.vi) missingGloss.push(token);
  }
  assert.deepEqual(missingAudio, []);
  assert.deepEqual(missingGloss, []);
  const kinds = new Set(planUsageRounds(lessonWords).map((step) => step.kind));
  for (const kind of ["learn", "usage", "meaning", "blank", "judge", "listen", "sent-listen", "match"] as const) assert.equal(kinds.has(kind), true);
});

function exampleIsLongest(item: RoundWord, hanzi: string) {
  const lines = (item.examples ?? []).map((line) => line.hanzi);
  return lines.includes(hanzi) && hanzi.length === Math.max(...lines.map((line) => line.length));
}
