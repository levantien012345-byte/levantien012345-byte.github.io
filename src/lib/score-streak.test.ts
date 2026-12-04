import assert from "node:assert/strict";
import test from "node:test";
import { emptyPointStore, mergeLessonPoints } from "./lesson-points";
import { applyAnswer, applySequence, applySkipPenalty, claimSkip, emptyStreak, readingCounts, scoreFirstTry, scoreMatchBoard, scoreUsageRead, streakBadge, STREAK_CAP } from "./score-streak";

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

test("a choice scores only on the first try", () => {
  const first = scoreFirstTry(emptyStreak(), true, true);
  assert.equal(first.gained, 1);
  assert.equal(first.state.points, 1);
  const missed = scoreFirstTry(first.state, false, true);
  assert.equal(missed.gained, 0);
  assert.equal(missed.state.run, 0);
  assert.equal(missed.state.points, 1);
  const retry = scoreFirstTry(missed.state, true, false);
  assert.equal(retry.gained, 0);
  assert.equal(retry.state.points, 1);
  assert.equal(retry.state.run, 0);
});

test("leaving a speaking item subtracts one point and does not go below zero", () => {
  const hot = applySequence([true, true]);
  const skipped = applySkipPenalty(hot);
  assert.equal(skipped.lost, 1);
  assert.equal(skipped.state.points, 2);
  assert.equal(skipped.state.run, 0);
  assert.equal(skipped.state.bestRun, 2);
  const floor = applySkipPenalty(emptyStreak());
  assert.equal(floor.lost, 0);
  assert.equal(floor.state.points, 0);
  assert.equal(floor.state.run, 0);
  const after = applyAnswer(skipped.state, readingCounts(66));
  assert.equal(after.gained, 1);
  assert.equal(after.state.points, 3);
});

test("a usage sentence earns once, then re-reads do not add or reset", () => {
  const low = scoreUsageRead(applySequence([true, true]), 65, false);
  assert.equal(low.gained, 0);
  assert.equal(low.passed, false);
  assert.equal(low.state.run, 0);
  assert.equal(low.state.points, 3);
  const pass = scoreUsageRead(low.state, 66, false);
  assert.equal(pass.gained, 1);
  assert.equal(pass.passed, true);
  assert.equal(pass.state.points, 4);
  assert.equal(pass.state.run, 1);
  const again = scoreUsageRead(pass.state, 40, true);
  assert.equal(again.gained, 0);
  assert.equal(again.state.points, 4);
  assert.equal(again.state.run, 1);
  const higher = scoreUsageRead(pass.state, 100, true);
  assert.equal(higher.gained, 0);
  assert.equal(higher.state.points, 4);
  assert.equal(higher.state.run, 1);
});

test("a matching screen earns only when every pair is right", () => {
  const clean = scoreMatchBoard(emptyStreak(), 0);
  assert.equal(clean.perfect, true);
  assert.equal(clean.gained, 1);
  assert.equal(clean.state.points, 1);
  assert.equal(clean.state.run, 1);
  const hot = applySequence([true, true]);
  const messy = scoreMatchBoard(hot, 1);
  assert.equal(messy.perfect, false);
  assert.equal(messy.gained, 0);
  assert.equal(messy.state.run, 0);
  assert.equal(messy.state.points, 3);
  const again = scoreMatchBoard(messy.state, 4);
  assert.equal(again.state.points, 3);
  assert.equal(again.state.run, 0);
  const recovered = scoreMatchBoard(messy.state, 0);
  assert.equal(recovered.gained, 1);
  assert.equal(recovered.state.points, 4);
});

test("the same speaking item is penalized only once", () => {
  const spoken = new Set<string>();
  const first = claimSkip(spoken, new Set(), "learn-名字");
  assert.equal(first.penalize, true);
  const again = claimSkip(spoken, first.penalized, "learn-名字");
  assert.equal(again.penalize, false);
  spoken.add("learn-名字");
  const afterScore = claimSkip(spoken, new Set(), "learn-名字");
  assert.equal(afterScore.penalize, false);
  const other = claimSkip(spoken, first.penalized, "usage-1-名字");
  assert.equal(other.penalize, true);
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
