import assert from "node:assert/strict";
import test from "node:test";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

process.env.NEXT_PUBLIC_UNLOCK_MODE = "xu";

/* eslint-disable @typescript-eslint/no-require-imports */
const review = require("./review-unlock") as typeof import("./review-unlock");
const rules = require("./unlock-xu") as typeof import("./unlock-xu");
const learn = require("./learn") as typeof import("./learn");
const course = require("./course") as typeof import("./course");
const guard = require("../../scripts/review-unlock-guard.mjs") as typeof import("../../scripts/review-unlock-guard.mjs");
const index = require("../data/course-index.json") as { levels: { level: number; lessons: { id: string; ready: boolean; words: number }[] }[] };
const ALL = index.levels.flatMap((level) => level.lessons);
rules.setLearningPassCheck(() => false);

test("REVIEW_UNLOCK_ALL on: every lesson with content is open on a new device (no xu, no previous lesson, no lock)", () => {
  review.setReviewUnlockAll(true);
  const progress = learn.emptyProgress();
  const nodes = course.courseNodes();
  for (const lesson of ALL.filter((item) => item.ready && item.words > 0)) {
    assert.equal(rules.topicAccess(progress, lesson.id).state, "open", lesson.id);
    assert.equal(rules.courseTopicOpen(progress, lesson.id), true, lesson.id);
    const node = nodes.find((item) => item.topic.slug === lesson.id)!;
    assert.equal(rules.lessonUnlocked(progress, false, node.level, lesson.id), true, lesson.id);
    assert.equal(course.visualState(node, nodes, progress, false), "current", `${lesson.id} shows no lock`);
  }
  assert.equal(progress.xu, 0, "nothing was spent");
  review.setReviewUnlockAll(false);
});

test("REVIEW_UNLOCK_ALL off: the normal rules behind it are unchanged", () => {
  review.setReviewUnlockAll(false);
  const progress = learn.emptyProgress();
  assert.notEqual(rules.topicAccess(progress, "l1-05").state, "open");
  assert.equal(rules.topicAccess(progress, "l2-01").state, "need-pass");
  assert.equal(review.isReviewUnlocked("l1-05"), false);
});

test("lessons without content are never opened by the switch", () => {
  review.setReviewUnlockAll(true);
  assert.equal(review.isReviewUnlocked("l9-99"), false);
  assert.equal(review.lessonHasContent("l9-99"), false);
  review.setReviewUnlockAll(false);
});

test("guard: a build for main or a store fails while the switch is on", () => {
  const on = "export const REVIEW_UNLOCK_ALL = true;";
  const off = "export const REVIEW_UNLOCK_ALL = false;";
  assert.match(guard.reviewGuardError(on, { GITHUB_REF: "refs/heads/main" }, ""), /REVIEW_UNLOCK_ALL/);
  assert.match(guard.reviewGuardError(on, { GITHUB_REF_NAME: "main" }, ""), /main/);
  assert.match(guard.reviewGuardError(on, {}, "main"), /main/);
  assert.match(guard.reviewGuardError(on, { NEXT_PUBLIC_UNLOCK_MODE: "xu" }, "v2-trial"), /store/);
  assert.match(guard.reviewGuardError(on, { NEXT_PUBLIC_HANZI_GZ: "1" }, "v2-trial"), /native/);
  assert.match(guard.reviewGuardError(on, { GITHUB_WORKFLOW: "Store iOS" }, "v2-trial"), /store/);
  assert.equal(guard.reviewGuardError(on, {}, "v2-trial"), "", "a preview branch may build with the switch on");
  assert.equal(guard.reviewGuardError(off, { GITHUB_REF: "refs/heads/main", NEXT_PUBLIC_UNLOCK_MODE: "xu" }, "main"), "");
});

test("guard: the repo file on the main branch must have the switch off", () => {
  let branch = "";
  try {
    branch = execSync("git rev-parse --abbrev-ref HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return;
  }
  const source = readFileSync("src/lib/review-unlock.ts", "utf8");
  if (branch === "main") assert.equal(guard.reviewSwitchOn(source), false);
});
