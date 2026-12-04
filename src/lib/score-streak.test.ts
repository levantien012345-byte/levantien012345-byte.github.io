import assert from "node:assert/strict";
import test from "node:test";
import { emptyPointStore, mergeLessonPoints } from "./lesson-points";
import { applyAnswer, applySequence, emptyStreak, readingCounts, streakBadge, STREAK_CAP } from "./score-streak";

test("three correct, one wrong, one correct is 7 points", () => {
  const state = applySequence([true, true, true, false, true]);
  assert.equal(state.points, 7);
  assert.equal(state.run, 1);
  assert.equal(state.bestRun, 3);
});

test("the multiplier caps at x5", () => {
  let state = emptyStreak();
  const gained: number[] = [];
  for (let index = 0; index < 7; index += 1) {
    const next = applyAnswer(state, true);
    gained.push(next.gained);
    state = next.state;
  }
  assert.deepEqual(gained, [1, 2, 3, 4, 5, 5, 5]);
  assert.equal(state.points, 25);
  assert.equal(state.bestRun, 7);
  assert.equal(streakBadge(1), null);
  assert.equal(streakBadge(2), 2);
  assert.equal(streakBadge(5), 5);
  assert.equal(streakBadge(7), STREAK_CAP);
});

test("a wrong answer resets the multiplier and scores 0", () => {
  const hot = applySequence([true, true]);
  const next = applyAnswer(hot, false);
  assert.equal(next.gained, 0);
  assert.equal(next.state.run, 0);
  assert.equal(next.state.points, 3);
  assert.equal(applyAnswer(next.state, true).gained, 1);
});

test("a mic score of 65 earns nothing and 66 earns a point", () => {
  assert.equal(readingCounts(65), false);
  assert.equal(readingCounts(66), true);
  assert.equal(readingCounts(0), false);
  assert.equal(readingCounts(100), true);
  const missed = applyAnswer(emptyStreak(), readingCounts(65));
  assert.equal(missed.gained, 0);
  assert.equal(missed.state.run, 0);
  const hit = applyAnswer(emptyStreak(), readingCounts(66));
  assert.equal(hit.gained, 1);
  assert.equal(hit.state.points, 1);
});

test("lesson best and the overall total keep the higher run", () => {
  const first = mergeLessonPoints(emptyPointStore(), "l1-01", 7, 3);
  const lower = mergeLessonPoints(first, "l1-01", 4, 1);
  assert.equal(lower.lessons["l1-01"].best, 7);
  assert.equal(lower.lessons["l1-01"].bestStreak, 3);
  const second = mergeLessonPoints(lower, "l3-05", 10, 4);
  assert.equal(second.overall, 17);
  const better = mergeLessonPoints(second, "l1-01", 12, 5);
  assert.equal(better.lessons["l1-01"].best, 12);
  assert.equal(better.lessons["l1-01"].bestStreak, 5);
  assert.equal(better.overall, 22);
});
