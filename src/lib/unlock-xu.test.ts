import assert from "node:assert/strict";
import test from "node:test";

process.env.NEXT_PUBLIC_UNLOCK_MODE = "xu";

/* eslint-disable @typescript-eslint/no-require-imports */
const rules = require("./unlock-xu") as typeof import("./unlock-xu");
const learn = require("./learn") as typeof import("./learn");
const index = require("../data/course-index.json") as { levels: { level: number; lessons: { id: string; sentences: number }[] }[] };
const { workTopics } = require("./content/work") as typeof import("./content/work");

const fresh = () => learn.emptyProgress();
const finish = (progress: ReturnType<typeof fresh>, slug: string) => ({ ...progress, lessons: { ...progress.lessons, [slug]: { score: 100 } } });
const withXu = (progress: ReturnType<typeof fresh>, xu: number) => ({ ...progress, xu });

test("a new learner has exactly the two free level-1 topics open", () => {
  const progress = fresh();
  assert.deepEqual(rules.FREE_TOPIC_IDS, ["l1-00", "l1-01"]);
  assert.equal(rules.topicAccess(progress, "l1-00").state, "open");
  assert.equal(rules.topicAccess(progress, "l1-01").state, "open");
  assert.equal(rules.topicAccess(progress, "l1-02").state, "need-previous");
  assert.equal(rules.topicAccess(progress, "l1-12").state, "need-previous");
  assert.equal(rules.topicAccess(progress, "l2-01").state, "need-level");
  assert.equal(rules.topicAccess(progress, "l7-24").state, "need-level");
  assert.equal(learn.isTopicUnlocked({ free: false, group: "work", slug: workTopics[3].slug }, true, progress), false);
});

test("topics open only when the one before is finished AND its xu are paid", () => {
  let progress = fresh();
  // Finished the free topics but no xu yet.
  progress = finish(finish(progress, "l1-00"), "l1-01");
  const cost = rules.topicSentences("l1-01");
  assert.ok(cost > 0);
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

/** xu a lesson can pay from its word games: 2 per question (the same plans the app plays). */
function gameXu(level: number, id: string) {
  const { readFileSync } = require("node:fs") as typeof import("node:fs");
  const plans = require("./vocab-rounds") as typeof import("./vocab-rounds");
  const data = JSON.parse(readFileSync(`public/course/level-${level}.json`, "utf8")) as { lessons: { id: string; parts: { words: never[]; sentences: never[] }[] }[] };
  const lesson = data.lessons.find((item) => item.id === id)!;
  const words = lesson.parts.flatMap((part) => part.words);
  const sentences = lesson.parts.flatMap((part) => part.sentences);
  const steps = level >= 5 ? plans.planLaterLevels(words, sentences) : plans.usesMiniRounds(id) ? plans.planUsageRounds(words) : plans.planVocabRounds(words);
  return steps.filter((step: { kind: string }) => step.kind !== "learn" && step.kind !== "usage").length * 2;
}

test("a learner who studies normally can always afford the next topic and level", () => {
  // Worst case we model: every sentence read once (+1 each) and only HALF of the game xu earned.
  let progress = fresh();
  let lowest = Infinity;
  let lowestAt = "";
  for (const level of index.levels) {
    if (level.level > 1) {
      const bought = rules.spendOnLevel(progress, level.level);
      assert.ok(bought.ok, `level ${level.level} should open (xu ${progress.xu})`);
      if (bought.ok) progress = bought.progress;
    }
    level.lessons.forEach((lesson, position) => {
      if (!(level.level === 1 && position < 2) && position !== 0) {
        const bought = rules.spendOnTopic(progress, lesson.id);
        assert.ok(bought.ok, `${lesson.id} should open (xu ${progress.xu})`);
        if (bought.ok) progress = bought.progress;
      }
      assert.equal(rules.topicAccess(progress, lesson.id).state, "open");
      progress = { ...finish(progress, lesson.id), xu: progress.xu + lesson.sentences + Math.floor(gameXu(level.level, lesson.id) / 2) };
      if (progress.xu < lowest) { lowest = progress.xu; lowestAt = lesson.id; }
    });
  }
  assert.ok(lowest >= 0, `lowest balance ${lowest} at ${lowestAt}`);
  assert.equal(rules.levelOpen(progress, 7), true);
  console.log(`  lowest xu balance on the way: ${lowest} (after ${lowestAt}), end: ${progress.xu}`);
});

test("old devices keep what they already opened", () => {
  const words: Record<string, { known: boolean }> = {};
  for (let i = 1; i <= 4; i += 1) words[`l1-05-w${i}`] = { known: true };
  const legacy = { ...fresh(), level2Unlocked: true, words, passed: { "l2-03-s1": 80 } } as ReturnType<typeof fresh>;
  const moved = rules.migrateUnlocks(legacy);
  for (const id of ["l1-00", "l1-01", "l1-02", "l1-03", "l1-04", "l1-05"]) assert.equal(rules.topicAccess(moved, id).state, "open", id);
  assert.equal(rules.topicAccess(moved, "l1-06").state, "need-previous");
  assert.equal(rules.levelOpen(moved, 2), true);
  for (const id of ["l2-01", "l2-02", "l2-03"]) assert.equal(rules.topicAccess(moved, id).state, "open", id);
  assert.equal(rules.topicAccess(moved, "l2-04").state, "need-previous");
  assert.equal(rules.levelOpen(moved, 3), false);
  assert.equal(rules.migrateUnlocks(moved), moved);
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
