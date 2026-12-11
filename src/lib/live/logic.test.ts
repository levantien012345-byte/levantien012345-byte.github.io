import assert from "node:assert/strict";
import test from "node:test";
import { endsAt, formatClock, freeSeats, isOfferer, rankMatchRooms, remainingMs, shouldStart, type RoomMeta } from "./logic";

const base: RoomMeta = { kind: "match", cap: 4, owner: "", topic: "", title: "", createdAt: 0, status: "waiting", startAt: 0, ext: 0 };

test("10 minutes, +10 per extension", () => {
  assert.equal(endsAt({ startAt: 1000, ext: 0 }), 1000 + 600_000);
  assert.equal(endsAt({ startAt: 1000, ext: 2 }), 1000 + 1_800_000);
  assert.equal(remainingMs({ startAt: 0, ext: 0 }, 5), null);
  assert.equal(remainingMs({ startAt: 0 + 1, ext: 0 }, 700_000), 0);
  assert.equal(formatClock(599_001), "10:00");
  assert.equal(formatClock(61_000), "01:01");
});

test("match rooms start at 4, topic rooms at 2", () => {
  assert.equal(shouldStart(base, 3), false);
  assert.equal(shouldStart(base, 4), true);
  assert.equal(shouldStart(base, 2, true), true);
  assert.equal(shouldStart({ ...base, kind: "topic" }, 2), true);
  assert.equal(shouldStart({ ...base, status: "live" }, 4), false);
});

test("seats and ranking", () => {
  assert.deepEqual(freeSeats(4, { s0: "a", s2: "b" }), ["s1", "s3"]);
  const now = 10 * 60_000;
  const order = rankMatchRooms({
    full: { kind: "match", cap: 4, n: 4, createdAt: now - 1000 },
    two: { kind: "match", cap: 4, n: 2, createdAt: now - 2000 },
    three: { kind: "match", cap: 4, n: 3, createdAt: now - 1000 },
    live: { kind: "match", cap: 4, n: 3, createdAt: now - 1000, startAt: now - 1000, ext: 0 },
    ending: { kind: "match", cap: 4, n: 1, createdAt: now - 1000, startAt: now - 590_000, ext: 0 },
    topic: { kind: "topic", cap: 4, n: 1, createdAt: now },
  }, now);
  assert.deepEqual(order, ["three", "two", "live"]);
  assert.equal(isOfferer("a", "b"), true);
});
