import assert from "node:assert/strict";
import test from "node:test";

process.env.NEXT_PUBLIC_UNLOCK_MODE = "xu";

/* eslint-disable @typescript-eslint/no-require-imports */
require("./review-unlock").setReviewUnlock(false);
const rules = require("./unlock-xu") as typeof import("./unlock-xu");
const learn = require("./learn") as typeof import("./learn");
const index = require("../data/course-index.json") as { levels: { level: number; lessons: { id: string }[] }[] };

rules.setLearningPassCheck(() => false);
const ORDER = index.levels.flatMap((level) => level.lessons.map((lesson) => lesson.id));
const fresh = () => learn.emptyProgress();
type P = ReturnType<typeof fresh>;
const withXu = (progress: P, xu: number, studyXu = 0): P => ({ ...progress, xu, studyXu });

test("Build 16: 2-stage costs and points per xu", () => {
  assert.equal(rules.topicCost("l1-00"), 0);
  assert.equal(rules.topicCost("l1-01"), 6);
  for (const slug of ORDER.slice(2, 9)) assert.equal(rules.topicCost(slug), 8, slug);
  for (const slug of ORDER.slice(9, 19)) assert.equal(rules.topicCost(slug), 20, slug);
  for (const slug of ORDER.slice(0, 9)) assert.equal(rules.vocabPointsPerXu(slug), 5, slug);
  for (const slug of ORDER.slice(9, 19)) assert.equal(rules.vocabPointsPerXu(slug), 10, slug);
  assert.equal(rules.vocabPointsPerXu(ORDER[19]), 10);
  assert.equal(rules.vocabPointsPerXu("not-a-topic"), 0);
});

test("Build 16: finishing Vocabulary passes the topic and pays points as study xu once per topic", () => {
  let progress = fresh();
  const first = rules.claimVocabXu(progress, "l1-01", 23);
  assert.equal(first.xu, 4);
  assert.equal(first.pointsPerXu, 5);
  assert.equal(first.alreadyClaimed, false);
  progress = first.progress;
  assert.equal(rules.topicPassed(progress, "l1-01"), true);
  assert.equal(progress.xu, 4);
  assert.equal(progress.studyXu, 4);
  assert.equal(progress.xuEarned, 4);
  assert.equal(progress.vocabXuClaimed?.["l1-01"], true);
  // v37: replaying the same topic pays only the improvement (20 xu earned - 4 xu already paid).
  const again = rules.claimVocabXu(progress, "l1-01", 100);
  assert.equal(again.xu, 16);
  assert.equal(again.alreadyClaimed, false);
  assert.equal(again.progress.xu, 20);
  // A later replay that is not better than the best paid run pays nothing.
  const worse = rules.claimVocabXu(again.progress, "l1-01", 30);
  assert.equal(worse.xu, 0);
  assert.equal(worse.alreadyClaimed, true);
  assert.equal(worse.progress.xu, 20);
  // A run worth 0 xu passes the topic but keeps the claim for a better run.
  const weak = rules.claimVocabXu(fresh(), "l1-00", 4);
  assert.equal(weak.xu, 0);
  assert.equal(weak.alreadyClaimed, false);
  assert.equal(rules.topicPassed(weak.progress, "l1-00"), true);
  assert.equal(rules.claimVocabXu(weak.progress, "l1-00", 10).xu, 2);
  // Stage 2 (topic 10 onward): 10 points = 1 xu.
  const hard = rules.claimVocabXu(fresh(), ORDER[9], 39);
  assert.equal(hard.xu, 3);
  assert.equal(hard.pointsPerXu, 10);
  // Topic 20 onward also pays Vocabulary xu (10 points = 1 xu) so subscribers can unlock sequentially with xu.
  assert.equal(rules.claimVocabXu(fresh(), ORDER[19], 100).xu, 10);
});

test("Build 16: opening a topic drops leftover study xu but keeps flower/ad xu", () => {
  let paid = rules.payTopicCost(withXu(fresh(), 12, 12), 8);
  assert.equal(paid.xu, 0);
  assert.equal(paid.studyXu, 0);
  paid = rules.payTopicCost(withXu(fresh(), 35, 5), 20);
  assert.equal(paid.xu, 15);
  assert.equal(paid.studyXu, 0);
  paid = rules.payTopicCost(withXu(fresh(), 30, 10), 8);
  assert.equal(paid.xu, 20);
  assert.equal(paid.studyXu, 0);
  // Older saves without studyXu: everything counts as kept xu.
  const legacy = { ...fresh(), xu: 10 } as P;
  delete legacy.studyXu;
  assert.equal(rules.payTopicCost(legacy, 8).xu, 2);
  // studyXu bigger than the balance is clamped.
  assert.equal(rules.payTopicCost(withXu(fresh(), 5, 50), 3).xu, 0);
});

test("Build 16: sequential unlock with Vocabulary xu; no skipping; no carry-over", () => {
  let progress = fresh();
  // Topic 3 is locked until topic 2 is finished, even with lots of flower xu.
  assert.equal(rules.spendOnTopic(withXu(progress, 999), "l1-02").ok, false);
  assert.equal(rules.spendOnTopic(withXu(progress, 999), "l1-03").ok, false);
  progress = rules.claimVocabXu(progress, "l1-00", 20).progress; // +4 study xu
  progress = rules.claimVocabXu(progress, "l1-01", 30).progress; // +6 study xu = 10
  assert.equal(progress.xu, 10);
  assert.equal(progress.studyXu, 10);
  assert.deepEqual(rules.topicAccess(progress, "l1-02"), { state: "need-xu", cost: 8, previous: "l1-01" });
  // Can't skip to topic 4.
  assert.equal(rules.spendOnTopic(progress, "l1-03").ok, false);
  const opened = rules.spendOnTopic(progress, "l1-02");
  assert.ok(opened.ok);
  if (!opened.ok) return;
  progress = opened.progress;
  assert.equal(progress.xu, 0, "2 leftover study xu are dropped");
  assert.equal(progress.studyXu, 0);
  assert.equal(rules.topicAccess(progress, "l1-02").state, "open");
  assert.equal(rules.topicAccess(progress, "l1-03").state, "need-previous");
  // Flower xu (grantXu adds to xu only) survives an unlock.
  progress = rules.claimVocabXu(progress, "l1-02", 25).progress; // +5 study
  progress = { ...progress, xu: progress.xu + 30 }; // 30 flower/ad xu
  const next = rules.spendOnTopic(progress, "l1-03");
  assert.ok(next.ok);
  if (next.ok) {
    assert.equal(next.progress.xu, 27);
    assert.equal(next.progress.studyXu, 0);
  }
});

test("Build 16: sentence reads count as study xu; save files keep the new fields", () => {
  const read = learn.awardSentence(fresh(), "l1-01-s1", 90, true).state;
  assert.equal(read.xu, 1);
  assert.equal(read.studyXu, 1);
  const empty = fresh();
  assert.equal(empty.studyXu, 0);
  assert.deepEqual(empty.vocabXuClaimed, {});
  const round = JSON.parse(JSON.stringify(rules.claimVocabXu(fresh(), "l1-00", 10).progress)) as P;
  assert.equal(round.studyXu, 2);
  assert.equal(round.vocabXuClaimed?.["l1-00"], true);
  const payXu = rules.payXu(withXu(fresh(), 10, 4), 6);
  assert.equal(payXu.xu, 4);
  assert.equal(payXu.studyXu, 0);
});
