import assert from "node:assert/strict";
import test from "node:test";
import { endsAt, formatClock, freeSeats, hasRoomOwnerPerks, isOfferer, isRoomOver, lobbyRooms, lobbyTimeLeft, pickTopic, rankMatchRooms, rememberParticipants, remainingMs, shouldStart, summaryPeople, type RoomMeta } from "./logic";

const base: RoomMeta = { kind: "match", cap: 4, owner: "", topic: "", title: "", createdAt: 0, status: "waiting", startAt: 0, ext: 0 };

test("10 minutes, +10 per extension", () => {
  assert.equal(endsAt({ startAt: 1000, ext: 0 }), 1000 + 600_000);
  assert.equal(endsAt({ startAt: 1000, ext: 2 }), 1000 + 1_800_000);
  assert.equal(remainingMs({ startAt: 0, ext: 0 }, 5), null);
  assert.equal(remainingMs({ startAt: 0 + 1, ext: 0 }, 700_000), 0);
  assert.equal(formatClock(599_001), "10:00");
  assert.equal(formatClock(61_000), "01:01");
});

test("1.3: every room starts its 10:00 clock as soon as 1 person is in it", () => {
  assert.equal(shouldStart(base, 0), false);
  assert.equal(shouldStart(base, 1), true);
  assert.equal(shouldStart({ ...base, kind: "topic" }, 1), true);
  assert.equal(shouldStart({ ...base, kind: "owner", cap: 10 }, 1), false, "v46: owner rooms are unlimited while the host is inside");
  assert.equal(shouldStart({ ...base, status: "live" }, 4), false);
});

test("1.3: the room is over at 00:00 (+10 per extension), late joiners count down to the same end", () => {
  const start = 1_000_000;
  assert.equal(isRoomOver({ startAt: 0, ext: 0 }, start * 10), false, "not started");
  assert.equal(isRoomOver({ startAt: start, ext: 0 }, start + 599_999), false);
  assert.equal(isRoomOver({ startAt: start, ext: 0 }, start + 600_000), true);
  assert.equal(isRoomOver({ startAt: start, ext: 1 }, start + 600_000), false, "+10 phút");
  assert.equal(isRoomOver({ startAt: start, ext: 1 }, start + 1_200_000), true);
  assert.equal(remainingMs({ startAt: start, ext: 0 }, start + 240_000), 360_000, "a late joiner sees 06:00");
  assert.equal(formatClock(lobbyTimeLeft({ startAt: 0, ext: 0 }, start)), "10:00");
  assert.equal(formatClock(lobbyTimeLeft({ startAt: start, ext: 0 }, start + 61_000)), "08:59");
});

test("1.3: the lobby lists every open room (all kinds), free seats first; ended and empty rooms are hidden", () => {
  const now = 50 * 60_000;
  const list = lobbyRooms({
    match: { kind: "match", cap: 4, n: 2, createdAt: now - 1000, startAt: now - 1000, ext: 0, topic: "du-lich" },
    full: { kind: "topic", cap: 4, n: 4, createdAt: now - 500, startAt: now - 500, ext: 0 },
    owner: { kind: "owner", cap: 10, n: 1, createdAt: now - 2000, startAt: now - 2000, ext: 0, title: "Phỏng vấn" },
    ended: { kind: "topic", cap: 4, n: 2, createdAt: now - 700_000, startAt: now - 700_000, ext: 0 },
    extended: { kind: "topic", cap: 4, n: 2, createdAt: now - 700_000, startAt: now - 700_000, ext: 1 },
    empty: { kind: "topic", cap: 4, n: 0, createdAt: now - 100, startAt: now - 100, ext: 0 },
  }, now).map(([id]) => id);
  assert.deepEqual(list, ["match", "owner", "extended", "full"]);
});

test("1.3: random topic for regular rooms, owner perks follow the learning package", () => {
  assert.equal(pickTopic(["a", "b", "c"], () => 0), "a");
  assert.equal(pickTopic(["a", "b", "c"], () => 0.99), "c");
  const now = Date.parse("2026-12-11T00:00:00Z");
  assert.equal(hasRoomOwnerPerks({ premium: false, expiresAt: null }, now), false);
  assert.equal(hasRoomOwnerPerks({ premium: true, expiresAt: null }, now), true, "Trọn đời");
  assert.equal(hasRoomOwnerPerks({ premium: true, expiresAt: "2027-01-10T00:00:00Z" }, now), true, "1 tháng, still active");
  assert.equal(hasRoomOwnerPerks({ premium: true, expiresAt: "2026-12-01T00:00:00Z" }, now), false, "expired");
});

test("1.3: session summary keeps everyone seen during the room, minus me and blocked people", () => {
  let seen = rememberParticipants({}, { me: { seat: "s0", name: "Tôi", face: "panda", joinedAt: 1 }, a: { seat: "s1", name: "An", face: "fox", joinedAt: 2 } });
  seen = rememberParticipants(seen, { me: { seat: "s0", name: "Tôi", face: "panda", joinedAt: 1 }, b: { seat: "s2", name: "Bình", face: "cat", joinedAt: 3 } });
  assert.deepEqual(summaryPeople(seen, "me").map((p) => p.name), ["An", "Bình"], "An left early but stays listed");
  assert.deepEqual(summaryPeople(seen, "me", new Set(["b"])).map((p) => p.name), ["An"]);
  const same = rememberParticipants(seen, { a: { seat: "s1", name: "An", face: "fox", joinedAt: 2 } });
  assert.equal(same, seen, "no change, same object");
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

test("Build 14: each +10 phút (meta.ext + 1) adds exactly 10 minutes to the countdown", async () => {
  const { remainingMs, endsAt } = await import("./logic");
  const startAt = 1_000_000;
  const now = startAt + 3 * 60_000;
  const before = remainingMs({ startAt, ext: 0 }, now) ?? 0;
  const after = remainingMs({ startAt, ext: 1 }, now) ?? 0;
  assert.equal(after - before, 10 * 60_000);
  assert.equal(endsAt({ startAt, ext: 3 }) - endsAt({ startAt, ext: 2 }), 10 * 60_000);
  // A room that has not started has no end yet; the +10 rule needs startAt > 0.
  assert.equal(endsAt({ startAt: 0, ext: 1 }), 0);
});

import { GIFT_CATALOG, canExpandRandomRoom, giftSpecFor } from "./logic";
import { tuneOpusSdp } from "./voice";

test("live gifts catalog: rose (5k, +4 xu), bomb (3k, 0 xu), egg (3k, 0 xu)", () => {
  assert.equal(GIFT_CATALOG.length, 3);
  assert.equal(giftSpecFor("rose").vnd, 5000);
  assert.equal(giftSpecFor("rose").xu, 4);
  assert.equal(giftSpecFor("bomb").vnd, 3000);
  assert.equal(giftSpecFor("bomb").xu, 0);
  assert.equal(giftSpecFor("egg").vnd, 3000);
  assert.equal(giftSpecFor("egg").xu, 0);
});

test("random room seat expansion applies only once when a 4-seat match room is full", () => {
  assert.equal(canExpandRandomRoom({ kind: "match", cap: 4 }, 4), true);
  assert.equal(canExpandRandomRoom({ kind: "match", cap: 4 }, 3), false);
  assert.equal(canExpandRandomRoom({ kind: "match", cap: 5 }, 5), false);
  assert.equal(canExpandRandomRoom({ kind: "topic", cap: 4 }, 4), false);
  assert.equal(canExpandRandomRoom({ kind: "owner", cap: 10 }, 10), false);
});

test("tuneOpusSdp enables in-band FEC, 56kbps voice bitrate, and mono", () => {
  const sample = "v=0\r\na=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;useinbandfec=0\r\n";
  const tuned = tuneOpusSdp(sample) ?? "";
  assert.ok(tuned.includes("useinbandfec=1"));
  assert.ok(tuned.includes("maxaveragebitrate=56000"));
  assert.ok(tuned.includes("stereo=0"));
});
