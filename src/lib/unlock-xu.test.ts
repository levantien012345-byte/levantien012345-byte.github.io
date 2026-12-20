import assert from "node:assert/strict";
import test from "node:test";

process.env.NEXT_PUBLIC_UNLOCK_MODE = "xu";

/* eslint-disable @typescript-eslint/no-require-imports */
// These tests cover the normal rules: the Build 12 review switch is off here (see review-unlock.test.ts).
require("./review-unlock").setReviewUnlock(false);
const rules = require("./unlock-xu") as typeof import("./unlock-xu");
// These tests cover the xu mechanics on their own (the pre-1.3 all-xu course). The 15-topic paid boundary
// and the learning packages are tested in paid-topics.test.ts.
rules.setPaidBoundary(Infinity);
rules.setLearningPassCheck(() => false);
const learn = require("./learn") as typeof import("./learn");
const index = require("../data/course-index.json") as { levels: { level: number; lessons: { id: string; sentences: number }[] }[] };
const { workTopics } = require("./content/work") as typeof import("./content/work");

const fresh = () => learn.emptyProgress();
/** 1.1 rule: "finished" means one run of the topic's sentence cards read every sentence correctly. */
const finish = (progress: ReturnType<typeof fresh>, slug: string) => learn.passTopic(progress, "2026-12-11", slug).state;
const withXu = (progress: ReturnType<typeof fresh>, xu: number) => ({ ...progress, xu });

test("a new learner has only Mo dau (l1-00) open", () => {
  const progress = fresh();
  assert.deepEqual(rules.FREE_TOPIC_IDS, ["l1-00"]);
  assert.equal(rules.topicAccess(progress, "l1-00").state, "open");
  assert.equal(rules.topicAccess(progress, "l1-01").state, "need-previous");
  assert.equal(rules.topicAccess(progress, "l1-02").state, "need-previous");
  assert.equal(rules.topicAccess(progress, "l1-12").state, "need-previous");
  assert.equal(rules.topicAccess(progress, "l2-01").state, "need-level");
  assert.equal(rules.topicAccess(progress, "l7-24").state, "need-level");
  assert.equal(learn.isTopicUnlocked({ free: false, group: "work", slug: workTopics[3].slug }, false, progress), false);
});

test("topics open only when the one before is finished AND its xu are paid", () => {
  let progress = fresh();
  // Finished the free topics but no xu yet.
  progress = finish(finish(progress, "l1-00"), "l1-01");
  const cost = rules.topicSentences("l1-01") * 2;
  assert.equal(cost, 8);
  assert.equal(rules.topicCost("l1-02"), 8);
  assert.deepEqual(rules.topicAccess(progress, "l1-02"), { state: "need-xu", cost, previous: "l1-01" });
  const refused = rules.spendOnTopic(progress, "l1-02");
  assert.equal(refused.ok, false);
  assert.equal(rules.topicAccess(progress, "l1-02").state, "need-xu");
  // Still locked: not finished the previous topic, even with plenty of xu.
  const rich = withXu(fresh(), 1000);
  assert.equal(rules.spendOnTopic(rich, "l1-02").ok, false);
  assert.equal(rules.spendOnTopic(rich, "l1-05").ok, false);
  // Paying opens it and takes exactly the cost.
  const paid = rules.spendOnTopic(withXu(progress, cost + 3), "l1-02");
  assert.ok(paid.ok);
  if (paid.ok) {
    assert.equal(paid.progress.xu, 3);
    assert.equal(rules.topicAccess(paid.progress, "l1-02").state, "open");
    assert.equal(rules.topicAccess(paid.progress, "l1-03").state, "need-previous");
  }
});

test("level costs are the previous level's sentence totals", () => {
  const totals = index.levels.map((level) => level.lessons.reduce((sum, lesson) => sum + lesson.sentences, 0));
  assert.deepEqual(totals.slice(0, 6), [99, 96, 165, 168, 265, 384]);
  for (let level = 2; level <= 7; level += 1) assert.equal(rules.levelCost(level), totals[level - 2]);
  assert.equal(rules.levelCost(2), 99);
  assert.equal(rules.levelCost(3), 96);
});

test("level 3 unlocks with xu once level 2 is finished, in order", () => {
  let progress = fresh();
  assert.equal(rules.levelAccess(progress, 3).state, "need-previous-level");
  assert.equal(rules.spendOnLevel(withXu(progress, 5000), 3).ok, false);
  // Level 2 open but not finished: still blocked.
  progress = { ...progress, level2Unlocked: true, levelsUnlocked: { "2": true } };
  assert.equal(rules.levelAccess(progress, 3).state, "need-previous-level");
  for (const lesson of index.levels[1].lessons) progress = finish(progress, lesson.id);
  assert.deepEqual(rules.levelAccess(progress, 3), { state: "need-xu", cost: 96 });
  assert.equal(rules.spendOnLevel(withXu(progress, 95), 3).ok, false);
  const result = rules.spendOnLevel(withXu(progress, 100), 3);
  assert.ok(result.ok);
  if (result.ok) {
    assert.equal(result.progress.xu, 4);
    assert.equal(rules.levelOpen(result.progress, 3), true);
    assert.equal(rules.topicAccess(result.progress, "l3-01").state, "open");
    assert.equal(rules.topicAccess(result.progress, "l3-02").state, "need-previous");
    assert.equal(rules.levelAccess(result.progress, 4).state, "need-previous-level");
  }
});

test("xu come only from correct sentence reads: 1 per sentence per run", () => {
  let progress = fresh();
  let result = learn.awardSentence(progress, "l1-01-s1", 85, true);
  assert.equal(result.coin, 1);
  progress = result.state;
  // Same sentence again in the same run (pay=false): no xu.
  result = learn.awardSentence(progress, "l1-01-s1", 95, false);
  assert.equal(result.coin, 0);
  // Wrong read: no xu.
  result = learn.awardSentence(result.state, "l1-01-s2", 20, true);
  assert.equal(result.coin, 0);
  assert.equal(result.state.xu, 1);
  // A word answer never pays xu.
  assert.equal(learn.awardWord(result.state, "l1-01-w1", 100).state.xu, 1);
});

test("Build 16: topics 3-9 cost 8 xu, topics 10-19 cost 20 xu; later topics keep the 2-run formula", () => {
  const order = index.levels.flatMap((level) => level.lessons);
  order.forEach((lesson, position) => {
    if (position < 1) return assert.equal(rules.topicCost(lesson.id), 0, lesson.id);
    if (position === 1) return assert.equal(rules.topicCost(lesson.id), 6, lesson.id);
    if (position < 9) return assert.equal(rules.topicCost(lesson.id), 8, lesson.id);
    if (position < 19) return assert.equal(rules.topicCost(lesson.id), 20, lesson.id);
  });
  for (const level of index.levels.slice(0, 2)) {
    level.lessons.forEach((lesson, position) => {
      if (position === 0 || rules.courseOrder(lesson.id) < 19) return;
      const previous = level.lessons[position - 1];
      assert.equal(rules.topicCost(lesson.id), previous.sentences * 2, lesson.id);
    });
  }
});

test("a learner who reads every topic twice can always afford the next topic; levels need extra runs", () => {
  // Model: each topic is read twice in full (2 x its sentences in xu), and when a level costs more,
  // the learner re-reads topics of the finished level until the price is reached. Count those extra runs.
  let progress = fresh();
  const extraRuns: Record<number, number> = {};
  for (const level of index.levels) {
    if (level.level > 1) {
      const previous = index.levels[level.level - 2].lessons;
      const perRun = Math.round(previous.reduce((sum, lesson) => sum + lesson.sentences, 0) / previous.length);
      let runs = 0;
      while (progress.xu < rules.levelCost(level.level)) { progress = { ...progress, xu: progress.xu + perRun }; runs += 1; }
      extraRuns[level.level] = runs;
      const bought = rules.spendOnLevel(progress, level.level);
      assert.ok(bought.ok, `level ${level.level} should open (xu ${progress.xu})`);
      if (bought.ok) progress = bought.progress;
    }
    level.lessons.forEach((lesson, position) => {
      if (!(level.level === 1 && position < 1) && position !== 0) {
        const bought = rules.spendOnTopic(progress, lesson.id);
        assert.ok(bought.ok, `${lesson.id} should open (xu ${progress.xu})`);
        if (bought.ok) progress = bought.progress;
      }
      assert.equal(rules.topicAccess(progress, lesson.id).state, "open");
      // Build 16: topics 10-19 cost 20 xu, so in that stage the learner tops up to 20 (flower/ad xu or Vocabulary points).
      progress = { ...finish(progress, lesson.id), xu: progress.xu + Math.max(lesson.sentences * 2, rules.courseOrder(lesson.id) < 19 ? rules.STAGE2_TOPIC_COST : 0) };
      assert.ok(progress.xu >= 0);
    });
  }
  assert.equal(rules.levelOpen(progress, 7), true);
  console.log(`  extra full runs to afford each level: ${JSON.stringify(extraRuns)}`);
});

test("old devices keep what they already opened", () => {
  const words: Record<string, { known: boolean }> = {};
  for (let i = 1; i <= 4; i += 1) words[`l1-05-w${i}`] = { known: true };
  const legacy = { ...fresh(), level2Unlocked: true, words, lessons: { "l1-03": { score: 80 } }, passed: { "l2-03-s1": 80 } } as ReturnType<typeof fresh>;
  const moved = rules.migrateUnlocks(legacy);
  for (const id of ["l1-00", "l1-01", "l1-02", "l1-03", "l1-04", "l1-05"]) assert.equal(rules.topicAccess(moved, id).state, "open", id);
  assert.equal(rules.topicAccess(moved, "l1-06").state, "need-previous");
  assert.equal(rules.levelOpen(moved, 2), true);
  for (const id of ["l2-01", "l2-02", "l2-03"]) assert.equal(rules.topicAccess(moved, id).state, "open", id);
  assert.equal(rules.topicAccess(moved, "l2-04").state, "need-previous");
  assert.equal(rules.levelOpen(moved, 3), false);
  assert.equal(rules.migrateUnlocks(moved), moved);
  // Topics finished under 1.0 (quiz done or every word known) count as passed once; started ones do not.
  assert.equal(rules.topicPassed(moved, "l1-03"), true);
  assert.equal(rules.topicPassed(moved, "l1-05"), false);
  assert.equal(rules.topicAccess(rules.migrateUnlocks(fresh()), "l1-02").state, "need-previous");
});

test("the older work track follows the same rule", () => {
  const progress = fresh();
  assert.equal(rules.workAccess(progress, workTopics[0].slug)?.state, "open");
  assert.equal(rules.workAccess(progress, workTopics[1].slug)?.state, "open");
  assert.equal(rules.workAccess(progress, workTopics[2].slug)?.state, "need-previous");
  const known = { ...progress.words };
  for (const word of workTopics[1].words) known[word.id] = { known: true };
  const done = { ...progress, words: known };
  assert.equal(rules.workAccess(done, workTopics[2].slug)?.state, "need-xu");
  assert.equal(rules.spendOnTopic(done, workTopics[2].slug).ok, false);
  const paid = rules.spendOnTopic(withXu(done, workTopics[1].words.length), workTopics[2].slug);
  assert.ok(paid.ok);
  if (paid.ok) {
    assert.equal(paid.progress.xu, 0);
    assert.equal(learn.isTopicUnlocked(workTopics[2], false, paid.progress), true);
  }
});

test("only the single next topic or level shows a price; everything further ahead is a plain lock", () => {
  const courseIds = index.levels.flatMap((level) => level.lessons.map((lesson) => lesson.id));
  const priced = (progress: ReturnType<typeof fresh>) => courseIds.filter((id) => rules.isNextTopic(progress, id));
  const pricedLevels = (progress: ReturnType<typeof fresh>) => index.levels.map((level) => level.level).filter((level) => rules.isNextLevel(progress, level));

  // New learner: l1-01 is next (needs l1-00 passed first). Nothing else, no level.
  let progress = fresh();
  assert.deepEqual(rules.nextUnlock(progress), { kind: "topic", slug: "l1-01" });
  assert.deepEqual(priced(progress), ["l1-01"]);
  assert.deepEqual(pricedLevels(progress), []);
  assert.equal(rules.isNextTopic(progress, "l1-03"), false);
  assert.equal(rules.isNextLevel(progress, 2), false);

  // Passed l1-01 and opened l1-02 + l1-03: the next one is l1-04, even before l1-03 is passed.
  progress = finish(finish(progress, "l1-00"), "l1-01");
  progress = { ...progress, topicsUnlocked: { "l1-01": true, "l1-02": true, "l1-03": true } };
  progress = finish(progress, "l1-02");
  assert.deepEqual(priced(progress), ["l1-04"]);
  assert.equal(rules.topicAccess(progress, "l1-04").state, "need-previous");
  progress = finish(progress, "l1-03");
  assert.deepEqual(priced(progress), ["l1-04"]);
  assert.equal(rules.topicAccess(progress, "l1-04").state, "need-xu");

  // Every level-1 topic opened: the next thing is level 2 as a whole, no topic price anywhere.
  const level1 = index.levels[0].lessons.map((lesson) => lesson.id);
  progress = { ...progress, topicsUnlocked: Object.fromEntries(level1.map((id) => [id, true])) };
  assert.deepEqual(rules.nextUnlock(progress), { kind: "level", level: 2 });
  assert.deepEqual(priced(progress), []);
  assert.deepEqual(pricedLevels(progress), [2]);
  assert.equal(rules.isNextLevel(progress, 3), false);

  // Level 2 opened: its second topic is next; level 3 shows no price.
  progress = { ...progress, levelsUnlocked: { "2": true } };
  assert.deepEqual(priced(progress), [index.levels[1].lessons[1].id]);
  assert.deepEqual(pricedLevels(progress), []);
});

test("work track: only the first locked work topic is the next one", () => {
  const progress = fresh();
  const next = workTopics.filter((topic) => rules.isNextTopic(progress, topic.slug)).map((topic) => topic.slug);
  assert.deepEqual(next, [workTopics[2].slug]);
});
