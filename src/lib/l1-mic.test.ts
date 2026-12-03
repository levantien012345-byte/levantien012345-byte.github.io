import assert from "node:assert/strict";
import test from "node:test";
import { contourScore } from "./l1-mic";
import { placeLevel1Popover } from "./l1-popover";

test("the level 1 card sits under the sentence when the toolbar leaves room", () => {
  const placed = placeLevel1Popover({
    wordTop: 240,
    wordBottom: 280,
    wordLeft: 40,
    sentenceTop: 230,
    sentenceBottom: 290,
    viewportWidth: 390,
    viewportHeight: 700,
    layoutHeight: 844,
    offsetTop: 70,
    safeTop: 12,
    safeBottom: 20,
  });
  assert.equal(placed.top, 298);
  assert.ok(placed.top >= 290);
  assert.ok(placed.top + placed.maxHeight <= 700 - 20 - (844 - 70 - 700));
});

test("the level 1 card moves above the sentence when the toolbar fills the space below", () => {
  const placed = placeLevel1Popover({
    wordTop: 620,
    wordBottom: 660,
    wordLeft: 40,
    sentenceTop: 600,
    sentenceBottom: 670,
    viewportWidth: 390,
    viewportHeight: 760,
    layoutHeight: 844,
    offsetTop: 0,
    safeTop: 12,
    safeBottom: 16,
  });
  assert.ok(placed.top + placed.maxHeight <= 600);
  assert.ok(placed.top >= 12);
});

test("an in-browser score is low for silence and higher when the shape matches", () => {
  const reference = [0.02, 0.2, 0.5, 0.4, 0.15, 0.05, 0.3, 0.45];
  assert.ok(contourScore([0.001, 0.001, 0.001, 0.001], reference) < 20);
  assert.ok(contourScore(reference, reference) > 70);
});
