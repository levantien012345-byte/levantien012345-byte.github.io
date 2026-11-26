import assert from "node:assert/strict";
import test from "node:test";
import { courseNodes, visualState } from "./course";
import { lessonExtra } from "./content/extras";
import { allTopics, dailyTopics, practiceCharacters, workTopics } from "./content";
import {
  buildQuiz,
  completeDaily,
  dailyLesson,
  dateKey,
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

test("the lesson map opens in order and keeps paid lessons behind the package", () => {
  const nodes = courseNodes();
  assert.equal(nodes.length, 18);
  assert.equal(nodes[0].code, "L1-1");
  assert.equal(nodes[0].topic.slug, "chao-hoi");
  assert.equal(visualState(nodes[0], nodes, emptyProgress(), false), "current");
  assert.equal(visualState(nodes[1], nodes, emptyProgress(), false), "locked");
  const meeting = nodes.find((node) => node.topic.slug === "hop");
  assert.ok(meeting);
  const progress = emptyProgress();
  for (const node of nodes) {
    if (node.order >= meeting.order) break;
    progress.lessons[node.topic.slug] = { score: 80 };
  }
  assert.equal(visualState(meeting, nodes, progress, false), "premium");
  assert.equal(visualState(meeting, nodes, progress, true), "current");
  for (const node of nodes) assert.ok(lessonExtra(node.topic.slug), node.topic.slug);
});

test("completing today twice does not pay twice", () => {
  const today = "2026-11-26";
  const first = completeDaily(emptyProgress(), today, 80);
  const second = completeDaily(first.state, today, 100);
  assert.equal(first.gained, 30);
  assert.equal(second.gained, 0);
});
