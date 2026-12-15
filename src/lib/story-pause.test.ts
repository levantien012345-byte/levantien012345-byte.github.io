import assert from "node:assert/strict";
import test from "node:test";
import { createStoryPause, videoTimeFor } from "./story-pause";

function harness(playing = true) {
  const log: string[] = [];
  const state = { playing };
  const pause = createStoryPause({
    isPlaying: () => state.playing,
    hold: () => {
      log.push("hold");
      state.playing = false;
    },
    release: () => {
      log.push("release");
      state.playing = true;
    },
    abandon: () => log.push("abandon"),
  });
  return { pause, log, state };
}

test("tapping a word while the story plays pauses it; closing the word sheet resumes it", () => {
  const { pause, log } = harness(true);
  pause.sheetOpened();
  assert.deepEqual(log, ["hold"]);
  assert.equal(pause.willResume(), true);
  pause.sheetClosed();
  assert.deepEqual(log, ["hold", "release"]);
  assert.equal(pause.openCount(), 0);
});

test("any way of closing counts the same (X, tap outside, swipe, Android back all call sheetClosed once)", () => {
  for (const _way of ["x", "outside", "swipe", "back"]) {
    const { pause, log } = harness(true);
    pause.sheetOpened();
    pause.sheetClosed();
    assert.deepEqual(log, ["hold", "release"]);
  }
});

test("Breakdown / Analyze sentence: word sheet -> Breakdown -> close word -> close Breakdown resumes only at the end", () => {
  const { pause, log } = harness(true);
  pause.sheetOpened(); // word sheet
  pause.sheetOpened(); // Breakdown opens on top
  pause.sheetClosed(); // word sheet closes
  assert.deepEqual(log, ["hold"], "still paused while Breakdown is open");
  assert.equal(pause.openCount(), 1);
  pause.sheetClosed(); // Breakdown closes
  assert.deepEqual(log, ["hold", "release"]);
});

test("a story the learner had paused stays paused after the sheet closes", () => {
  const { pause, log } = harness(false);
  pause.sheetOpened();
  pause.sheetClosed();
  assert.deepEqual(log, []);
});

test("pressing pause while a sheet is open keeps the story paused when the sheet closes", () => {
  const { pause, log } = harness(true);
  pause.sheetOpened();
  pause.userPaused();
  pause.sheetClosed();
  assert.deepEqual(log, ["hold", "abandon"]);
});

test("app sent to the background / screen locked while a sheet is open: no auto-resume on return", () => {
  const { pause, log } = harness(true);
  pause.sheetOpened();
  pause.backgrounded();
  pause.sheetClosed();
  assert.deepEqual(log, ["hold", "abandon"]);
});

test("backgrounding with no sheet open changes nothing for the next sheet", () => {
  const { pause, log } = harness(true);
  pause.backgrounded();
  pause.sheetOpened();
  pause.sheetClosed();
  assert.deepEqual(log, ["hold", "release"]);
});

test("extra close events never go negative or resume twice", () => {
  const { pause, log } = harness(true);
  pause.sheetClosed();
  pause.sheetOpened();
  pause.sheetClosed();
  pause.sheetClosed();
  assert.deepEqual(log, ["hold", "release"]);
  assert.equal(pause.openCount(), 0);
});

test("reset (screen leaves) forgets open sheets", () => {
  const { pause, log } = harness(true);
  pause.sheetOpened();
  pause.reset();
  pause.sheetClosed();
  assert.deepEqual(log, ["hold"]);
});

test("video follows the voice: clip time = audio time, wrapped for a looping clip", () => {
  assert.equal(videoTimeFor(1.25, 4), 1.25);
  assert.equal(videoTimeFor(5.5, 4), 1.5);
  assert.equal(videoTimeFor(0, 4), 0);
  assert.equal(videoTimeFor(2, Number.NaN), 0);
  assert.equal(videoTimeFor(-1, 4), 0);
});
