import test from "node:test";
import assert from "node:assert/strict";
import { ORBIT_FALLBACKS, selectOrbitLearners, splitOrbitRings, type LearnerAvatar } from "./orbit-learners";

const people = (prefix: string, n: number, start = 1000): LearnerAvatar[] =>
  Array.from({ length: n }, (_, i) => ({ uid: `${prefix}${i}`, face: "panda", at: start + i }));
const count = (list: { source: string }[], source: string) => list.filter((item) => item.source === source).length;

test("orbit: nobody online → 10 distinct default cartoon avatars", () => {
  const orbit = selectOrbitLearners([], []);
  assert.equal(orbit.length, 10);
  assert.equal(count(orbit, "fallback"), 10);
  assert.equal(new Set(orbit.map((item) => item.key)).size, 10);
  assert.equal(new Set(ORBIT_FALLBACKS.map((item) => (item.kind === "image" ? item.src : item.key))).size, 10);
});

test("orbit: 3 in rooms + 4 studying → 3 room + 4 active + 3 fallback = 10", () => {
  const orbit = selectOrbitLearners(people("r", 3), people("a", 4));
  assert.equal(orbit.length, 10);
  assert.deepEqual([count(orbit, "room"), count(orbit, "active"), count(orbit, "fallback")], [3, 4, 3]);
  assert.deepEqual(orbit.slice(0, 3).map((item) => item.key), ["u:r2", "u:r1", "u:r0"]);
});

test("orbit: 11 in rooms → 11 room-only (studying learners ignored)", () => {
  const orbit = selectOrbitLearners(people("r", 11), people("a", 5));
  assert.equal(orbit.length, 11);
  assert.equal(count(orbit, "room"), 11);
});

test("orbit: 18 in rooms → the 12 most recent, room-only", () => {
  const orbit = selectOrbitLearners(people("r", 18), people("a", 5));
  assert.equal(orbit.length, 12);
  assert.equal(count(orbit, "room"), 12);
  assert.deepEqual(orbit.map((item) => item.key), Array.from({ length: 12 }, (_, i) => `u:r${17 - i}`));
});

test("orbit: 10 in rooms → 10 room-only; duplicates, hidden profiles and excluded uids are dropped", () => {
  const rooms = [...people("r", 10), { uid: "r0", face: "fox", at: 5 }, { uid: "hx", face: "cat", hidden: true }];
  const orbit = selectOrbitLearners(rooms, []);
  assert.equal(orbit.length, 10);
  assert.equal(count(orbit, "room"), 10);
  // a learner in a room is not shown twice as a studying learner
  const mixed = selectOrbitLearners(people("r", 2), [...people("r", 2), ...people("a", 3)], { excludeUids: ["a0"] });
  assert.deepEqual([count(mixed, "room"), count(mixed, "active"), count(mixed, "fallback")], [2, 2, 6]);
});

test("orbit: real photo is used when present, else the system face", () => {
  const photo = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
  const orbit = selectOrbitLearners([{ uid: "p1", face: "fox", photo, at: 2 }, { uid: "p2", face: "owl", at: 1 }], null);
  assert.equal(orbit[0].kind, "photo");
  assert.deepEqual(orbit[1], { key: "u:p2", source: "room", kind: "face", face: "owl" });
});

test("orbit rings: 10 → 4+6, 11 → 4+7, 12 → 5+7", () => {
  const ring = (n: number) => { const s = splitOrbitRings(Array.from({ length: n }, (_, i) => i)); return [s.inner.length, s.outer.length]; };
  assert.deepEqual(ring(10), [4, 6]);
  assert.deepEqual(ring(11), [4, 7]);
  assert.deepEqual(ring(12), [5, 7]);
});
