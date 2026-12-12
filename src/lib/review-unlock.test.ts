import assert from "node:assert/strict";
import test from "node:test";

process.env.NEXT_PUBLIC_UNLOCK_MODE = "xu";

/* eslint-disable @typescript-eslint/no-require-imports */
const review = require("./review-unlock") as typeof import("./review-unlock");
const rules = require("./unlock-xu") as typeof import("./unlock-xu");
const learn = require("./learn") as typeof import("./learn");
const course = require("./course") as typeof import("./course");
const index = require("../data/course-index.json") as { levels: { level: number; lessons: { id: string }[] }[] };
const ORDER = index.levels.flatMap((level) => level.lessons.map((lesson) => lesson.id));
rules.setLearningPassCheck(() => false);

test("Build 15: the review switch is off again in the repo (topics locked back to the normal rules)", () => {
  assert.equal(review.REVIEW_UNLOCK_FIRST_20_TOPICS, false);
  assert.equal(review.reviewOpenCount(), 0);
  assert.equal(review.isReviewUnlocked("l1-05"), false);
});

test("review switch on (tests only): l1-00 .. l1-19 are open on a brand-new device, no xu, no package", () => {
  review.setReviewUnlock(true);
  const progress = learn.emptyProgress();
  assert.equal(ORDER[0], "l1-00");
  assert.equal(ORDER[19], "l1-19");
  for (const slug of ORDER.slice(0, 20)) {
    assert.equal(progress.xu, 0);
    assert.equal(rules.topicAccess(progress, slug).state, "open", slug);
    assert.equal(rules.courseTopicOpen(progress, slug), true, slug);
    assert.equal(rules.lessonUnlocked(progress, false, 1, slug), true, slug);
  }
  const nodes = course.courseNodes();
  for (const slug of ORDER.slice(0, 20)) {
    const node = nodes.find((item) => item.topic.slug === slug)!;
    assert.equal(course.visualState(node, nodes, progress, false), "current", `${slug} shows no lock`);
  }
  assert.equal(learn.isTopicUnlocked({ free: false, group: "course", slug: ORDER[10] } as never, false, progress), true);
});

test("review switch on (tests only): topic 21 onward still follows the normal rules (learning package)", () => {
  review.setReviewUnlock(true);
  const progress = learn.emptyProgress();
  assert.equal(rules.topicAccess(progress, ORDER[20]).state, "need-pass");
  assert.equal(rules.topicAccess(progress, "l2-01").state, "need-pass");
  const nodes = course.courseNodes();
  assert.equal(course.visualState(nodes.find((item) => item.topic.slug === ORDER[20])!, nodes, progress, false), "premium");
  assert.equal(rules.isPaidTopic(ORDER[19]), true, "the paid rule itself is untouched");
  assert.equal(rules.isPaidTopic(ORDER[18]), false);
});

test("review switch off: back to the normal rules", () => {
  review.setReviewUnlock(false);
  const progress = learn.emptyProgress();
  assert.equal(review.reviewOpenCount(), 0);
  assert.equal(rules.topicAccess(progress, "l1-02").state, "need-previous");
  assert.equal(rules.topicAccess(progress, "l1-00").state, "open");
  assert.equal(rules.topicAccess(progress, "l1-01").state, "open");
  assert.equal(rules.topicAccess(progress, ORDER[15]).state, "need-previous", "topic 16 is an xu topic again");
  assert.equal(rules.topicAccess(progress, ORDER[18]).state, "need-previous", "topic 19 is an xu topic");
  assert.equal(rules.topicAccess(progress, ORDER[19]).state, "need-pass", "topic 20 needs a package");
  review.setReviewUnlock(false);
});
