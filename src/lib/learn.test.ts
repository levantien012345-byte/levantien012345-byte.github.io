import assert from "node:assert/strict";
import test from "node:test";
import { courseNodes, visualState } from "./course";
import { level2Cost, level3Cost, maxFreeXu } from "./economy";
import { LEVEL1_SENTENCES, WORD_COUNTS } from "../data/course-stats";
import { readFileSync } from "node:fs";
import { DEFAULT_LOCALE, LOCALES, translate, uiCoverage } from "../i18n";
import { marksFromAssessment, mockAssessment, mockWrongIndexes } from "./pronunciation";
import { allTopics, dailyTopics, practiceCharacters, workTopics } from "./content";
import {
  buildQuiz,
  completeDaily,
  dailyLesson,
  dateKey,
  awardSentence,
  emptyProgress,
  grant,
  isTopicUnlocked,
  levelFor,
  markWord,
  scoreUtterance,
  shiftDateKey,
} from "./learn";
import { createMemoryStore, createPurchaseProvider, MockPurchaseProvider, PRODUCT_ID } from "./purchase";

test("dates use Vietnam time", () => {
  assert.equal(dateKey(new Date("2026-01-15T18:00:00Z")), "2026-01-16");
  assert.equal(dateKey(new Date("2026-01-15T10:00:00Z")), "2026-01-15");
  assert.equal(shiftDateKey("2026-01-31", 1), "2026-02-01");
});

test("the daily lesson stays the same for one date", () => {
  const first = dailyLesson(allTopics, "2026-11-26");
  const second = dailyLesson(allTopics, "2026-11-26");
  assert.equal(first.topic.slug, second.topic.slug);
  assert.deepEqual(first.words.map((word) => word.id), second.words.map((word) => word.id));
  assert.equal(first.words.length, 6);
  assert.equal(first.topic.group, "daily");
});

test("workplace lessons lock after the two free ones", () => {
  assert.deepEqual(workTopics.slice(0, 2).map((topic) => topic.slug), ["phong-van", "chao-dong-nghiep"]);
  for (const topic of workTopics.slice(0, 2)) assert.equal(isTopicUnlocked(topic, false), true);
  for (const topic of workTopics.slice(2)) assert.equal(isTopicUnlocked(topic, false), false);
  for (const topic of workTopics) assert.equal(isTopicUnlocked(topic, true), true);
  for (const topic of dailyTopics) assert.equal(isTopicUnlocked(topic, false), true);
});

test("every lesson has original words, examples, and a dialogue", () => {
  const ids = new Set<string>();
  const pinyin = /^[\p{Script=Latin}\s\d'.,:;!?()“”「」-]+$/u;
  for (const topic of allTopics) {
    assert.ok(topic.words.length >= 10, topic.slug);
    assert.ok(topic.dialogue.lines.length >= 4, topic.slug);
    assert.ok(topic.blurb.length > 8, topic.slug);
    for (const word of topic.words) {
      assert.equal(ids.has(word.id), false);
      ids.add(word.id);
      assert.match(word.hanzi, /\p{Script=Han}/u);
      assert.match(word.pinyin, pinyin);
      assert.ok(word.meaning.length > 0);
      assert.match(word.example.hanzi, /\p{Script=Han}/u);
      assert.match(word.example.pinyin, pinyin);
      assert.ok(word.example.meaning.length > 0);
    }
  }
});

test("streak and xp grants do not double up", () => {
  const today = "2026-11-26";
  const yesterday = "2026-11-25";
  let state = emptyProgress();
  const first = grant(state, yesterday, "daily:2026-11-25", 30, true);
  state = first.state;
  assert.equal(state.streak, 1);
  const next = grant(state, today, "quiz:chao-hoi", 20, false);
  state = next.state;
  assert.equal(state.streak, 2);
  const repeat = grant(state, today, "quiz:chao-hoi", 20, false);
  assert.equal(repeat.gained, 0);
  assert.equal(repeat.state.xp, state.xp);
  const gap = grant(state, "2026-12-01", "speak:x", 10, false);
  assert.equal(gap.state.streak, 1);
});

test("knowing a word pays xp only once", () => {
  const today = "2026-11-26";
  const word = dailyTopics[0].words[0];
  const first = markWord(emptyProgress(), today, word.id, true);
  const second = markWord(first.state, today, word.id, true);
  assert.equal(first.gained, 8);
  assert.equal(second.gained, 0);
  assert.equal(levelFor(0).name, "Tân thủ");
  assert.equal(levelFor(40).level, 2);
  assert.equal(levelFor(1299).level, 9);
  assert.equal(levelFor(1300).name, "Tiểu Long");
});

test("quiz options include the answer and a listen question", () => {
  const topic = dailyTopics[0];
  const questions = buildQuiz(topic.words, allTopics.flatMap((item) => item.words), "test-seed", 6);
  assert.equal(questions.length, 6);
  assert.ok(questions.some((question) => question.kind === "listen"));
  for (const question of questions) {
    assert.ok(question.options.length >= 2);
    assert.ok(question.options.some((option) => option.id === question.answerId));
    assert.equal(new Set(question.options.map((option) => option.id)).size, question.options.length);
  }
});

test("mock pronunciation colors each character", () => {
  const assessment = mockAssessment("电话", mockWrongIndexes("电话", "second"));
  assert.equal(assessment.NBest[0].Words.length, 2);
  assert.equal(assessment.NBest[0].Words[0].ErrorType, "None");
  assert.equal(assessment.NBest[0].Words[1].ErrorType, "Mispronunciation");
  assert.deepEqual(marksFromAssessment(assessment), ["good", "bad"]);
});

test("pronunciation score ignores punctuation and spaces", () => {
  assert.equal(scoreUtterance("你好", "你好"), 100);
  assert.equal(scoreUtterance("你好，我是小龙。", "你好我是小龙"), 100);
  assert.equal(scoreUtterance("你好", ""), 0);
  const partial = scoreUtterance("我想吃米饭", "吃米饭");
  assert.ok(partial > 40 && partial < 100);
});

test("mock purchase unlocks and restore reads the same entitlement", async () => {
  const store = createMemoryStore();
  const provider = createPurchaseProvider(store);
  assert.ok(provider instanceof MockPurchaseProvider);
  assert.equal((await provider.getEntitlement()).premium, false);
  const bought = await provider.purchase(PRODUCT_ID);
  assert.equal(bought.ok, true);
  assert.equal((await provider.restore()).premium, true);
  const again = createPurchaseProvider(store);
  assert.equal((await again.getEntitlement()).source, "mock");
});

test("daily characters are available without the package", () => {
  const chars = practiceCharacters();
  assert.ok(chars.length > 40);
  const fromDaily = chars.filter((item) => item.group === "daily");
  assert.ok(fromDaily.every((item) => item.unlockedByFree));
});

test("the lesson map opens in order and keeps paid levels behind a package", () => {
  const nodes = courseNodes().filter((node) => node.level === 1);
  assert.equal(nodes[0].topic.title, "Tổng quan về tiếng Trung");
  assert.equal(nodes[1].code, "L1-1");
  assert.equal(nodes[1].topic.title, "Giới thiệu bản thân");
  assert.equal(visualState(nodes[0], nodes, emptyProgress(), false), "current");
  assert.equal(visualState(nodes[1], nodes, emptyProgress(), false), "locked");
  const level3 = courseNodes().find((node) => node.level === 3);
  assert.ok(level3);
  assert.equal(visualState(level3, courseNodes(), emptyProgress(), false), "premium");
  const level6 = courseNodes().filter((node) => node.level === 6);
  assert.equal(level6.length, 24);
  assert.equal(level6[0].topic.title, "Sửa chữa");
  assert.equal(level6[23].topic.title, "Quản lý tài sản");
  assert.equal(WORD_COUNTS[6], 3000);
  assert.equal(WORD_COUNTS[7], 5000);
  assert.ok(level6[0].topic.words.length > 0);
  assert.equal(courseNodes().some((node) => node.level === 8), false);
  // v2 trial (update 10): l1-01 and l1-02 teach 7 words each (L1 = 6–7 words).
  assert.equal(WORD_COUNTS[1], 168);
  assert.equal(WORD_COUNTS[2], 236);
  assert.equal(WORD_COUNTS[3], 600);
  assert.equal(WORD_COUNTS[4], 600);
  assert.equal(WORD_COUNTS[5], 2000);
  const level5 = courseNodes().filter((node) => node.level === 5);
  assert.equal(level5.length, 24);
  assert.equal(level5[0].topic.title, "Thuê nhà chung");
  assert.equal(level5[3].topic.title, "Bóng bàn");
  assert.ok(level5[3].topic.words.length > 0);
  assert.equal(level5[4].topic.title, "Chơi game");
  assert.ok(level5[4].topic.words.length > 0);
  assert.ok(level5[23].topic.words.length > 0);
  const cost = level2Cost(LEVEL1_SENTENCES);
  const cap = maxFreeXu(LEVEL1_SENTENCES);
  assert.ok(cost <= cap);
  assert.ok(level3Cost(LEVEL1_SENTENCES) > cap);
  const first = awardSentence(emptyProgress(), "l1-01-s1", 80);
  assert.equal(first.coin, 1);
  assert.equal(first.state.xu, 1);
  // 1.1: a new run through the sentence cards pays again (1 per correct sentence); a repeat inside the run does not.
  const replay = awardSentence(first.state, "l1-01-s1", 90, false);
  assert.equal(replay.coin, 0);
  assert.equal(replay.state.xu, 1);
  const nextRun = awardSentence(replay.state, "l1-01-s1", 90, true);
  assert.equal(nextRun.state.xu, 2);
  const miss = awardSentence(emptyProgress(), "l1-01-s2", 20);
  assert.equal(miss.coin, 0);
});

test("the interface offers 20 languages (Vietnamese first), with Thai lesson glosses", () => {
  assert.deepEqual(LOCALES, ["vi", "th", "en", "ja", "ko", "id", "ms", "fil", "km", "lo", "es", "fr", "de", "pt", "it", "ru", "ar", "hi", "tr", "nl"]);
  assert.equal(DEFAULT_LOCALE, "vi");
  assert.equal(translate("vi", "Học tập"), "Học tập");
  assert.equal(translate("th", "{done}/{goal} phút", { done: 0, goal: 30 }), "0/30 นาที");
  assert.match(translate("th", "Học tập"), /[\u0E00-\u0E7F]/);
  assert.ok(uiCoverage("th") > 100);
  const pack = JSON.parse(readFileSync("public/course/level-1.json", "utf8")) as {
    lessons: { titles: { vi: string; th: string }; parts: { words: { meaning: { vi: string; th: string } }[]; sentences: { meaning: { th: string } }[] }[]; reading: { meaning: { th: string } } }[];
  };
  const lesson = pack.lessons.find((item) => item.titles.vi === "Giới thiệu bản thân");
  assert.ok(lesson);
  assert.match(lesson.titles.th, /[\u0E00-\u0E7F]/);
  assert.match(lesson.parts[0].words[0].meaning.th, /[\u0E00-\u0E7F]/);
  assert.match(lesson.parts[0].sentences[0].meaning.th, /[\u0E00-\u0E7F]/);
  assert.match(lesson.reading.meaning.th, /[\u0E00-\u0E7F]/);
  assert.notEqual(lesson.parts[0].words[0].meaning.th, lesson.parts[0].words[0].meaning.vi);
});

test("completing today twice does not pay twice", () => {
  const today = "2026-11-26";
  const first = completeDaily(emptyProgress(), today, 80);
  const second = completeDaily(first.state, today, 100);
  assert.equal(first.gained, 30);
  assert.equal(second.gained, 0);
});
