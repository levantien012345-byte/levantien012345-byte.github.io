import assert from "node:assert/strict";
import test from "node:test";
import { ROSE_MAX_AGE_MS, anchorAbove, isRoseGift, pointOnArc, resolveRoseFlight, roseFrames, shouldAnimateGift, shouldAnimateRose, type Box } from "./rose";

const view = { width: 390, height: 844 };
const a: Box = { left: 20, top: 90, width: 56, height: 56 };
const b: Box = { left: 300, top: 90, width: 56, height: 56 };

test("rose: only fresh roses sent after I joined are animated", () => {
  const joined = 1_000_000;
  assert.equal(shouldAnimateRose({ at: joined + 500, type: "rose" }, joined, joined + 1_000), true);
  assert.equal(shouldAnimateRose({ at: joined + 500 }, joined, joined + 1_000), true, "older flower gifts show as roses too");
  assert.equal(shouldAnimateRose({ at: joined - 5_000, type: "rose" }, joined, joined + 100), false, "sent before I joined");
  assert.equal(shouldAnimateRose({ at: joined + 1, type: "rose" }, joined, joined + 1 + ROSE_MAX_AGE_MS + 1), false, "older than 10 seconds");
  assert.equal(shouldAnimateRose({ at: joined + 1, type: "star" }, joined, joined + 2), false, "other gift types");
  assert.equal(isRoseGift({ type: "rose" }), true);
});

test("rose: lands right above the recipient avatar and starts above the sender avatar", () => {
  const flight = resolveRoseFlight(a, b, view);
  assert.deepEqual(flight.start, anchorAbove(a));
  assert.deepEqual(flight.end, anchorAbove(b));
  assert.ok(flight.control.y < flight.start.y && flight.control.y < flight.end.y, "the arc rises above both avatars");
  assert.deepEqual(pointOnArc(flight, 0), flight.start);
  assert.deepEqual(pointOnArc(flight, 1), flight.end);
  const frames = roseFrames(flight);
  assert.equal(frames[0].offset, 0);
  assert.equal(frames[frames.length - 1].offset, 1);
  assert.equal(frames[frames.length - 1].opacity, 0, "fades out at the end");
  for (let i = 1; i < frames.length; i += 1) assert.ok(frames[i].offset >= frames[i - 1].offset, "offsets never go back");
});

test("rose: missing avatars fall back to the top-left / centre and never throw", () => {
  const noSender = resolveRoseFlight(null, b, view);
  assert.equal(noSender.start.x < 100, true);
  assert.deepEqual(noSender.end, anchorAbove(b));
  const noRecipient = resolveRoseFlight(a, null, view);
  assert.equal(noRecipient.end.x, view.width / 2);
  const neither = resolveRoseFlight(null, null, view);
  assert.ok(Number.isFinite(neither.control.x) && Number.isFinite(neither.control.y));
  assert.ok(roseFrames(neither).every((frame) => Number.isFinite(frame.x) && Number.isFinite(frame.y) && frame.y >= 0));
  // an avatar scrolled partly above the screen still keeps the rose on screen
  assert.ok(anchorAbove({ left: 10, top: -30, width: 50, height: 50 }).y >= 0);
});

test("gifts v23: bomb and egg are animated too, with the same freshness rules", () => {
  const joined = 1_000_000;
  assert.equal(shouldAnimateGift({ at: joined + 500, type: "bomb" }, joined, joined + 1_000), true);
  assert.equal(shouldAnimateGift({ at: joined + 500, type: "egg" }, joined, joined + 1_000), true);
  assert.equal(shouldAnimateGift({ at: joined + 500, type: "rose" }, joined, joined + 1_000), true);
  assert.equal(shouldAnimateGift({ at: joined - 5_000, type: "bomb" }, joined, joined + 100), false, "sent before I joined");
  assert.equal(shouldAnimateGift({ at: joined + 1, type: "egg" }, joined, joined + 1 + ROSE_MAX_AGE_MS + 1), false, "older than 10 seconds");
  assert.equal(shouldAnimateGift({ at: joined + 1, type: "star" }, joined, joined + 2), false, "unknown gift type");
});
