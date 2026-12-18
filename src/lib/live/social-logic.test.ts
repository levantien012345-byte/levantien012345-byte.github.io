import assert from "node:assert/strict";
import test from "node:test";
import { stripAccents } from "./moderation";
import { matchesName, seenMessageId, shortTime, MOMENT_IMG_MAX_CHARS, ago, buildFeed, canSeeMoment, convId, convOther, fitMomentImage, friendStatus, momentPath, type Moment } from "./social-logic";

const post = (pid: string, uid: string, vis: Moment["vis"], at: number): Moment => ({ pid, uid, name: uid, face: "panda", text: pid, vis, at });

test("a conversation id is the same from both sides and names both members", () => {
  assert.equal(convId("bbb", "aaa"), convId("aaa", "bbb"));
  assert.equal(convId("aaa", "bbb"), "aaa_bbb");
  assert.equal(convOther("aaa_bbb", "aaa"), "bbb");
  assert.equal(convOther("aaa_bbb", "bbb"), "aaa");
  assert.equal(convOther("aaa_bbb", "ccc"), null);
});

test("posts live in one place per visibility", () => {
  assert.equal(momentPath("all", "u1", "p1"), "moments/all/p1");
  assert.equal(momentPath("friends", "u1", "p1"), "moments/friends/u1/p1");
  assert.equal(momentPath("me", "u1", "p1"), "moments/me/u1/p1");
});

test("who can see a post: Chỉ mình tôi, Bạn bè, Tất cả", () => {
  assert.equal(canSeeMoment({ uid: "a", vis: "me" }, "a", false, false), true);
  assert.equal(canSeeMoment({ uid: "a", vis: "me" }, "b", true, false), false);
  assert.equal(canSeeMoment({ uid: "a", vis: "friends" }, "b", true, false), true);
  assert.equal(canSeeMoment({ uid: "a", vis: "friends" }, "c", false, false), false);
  assert.equal(canSeeMoment({ uid: "a", vis: "all" }, "c", false, false), true);
  assert.equal(canSeeMoment({ uid: "a", vis: "all" }, "c", false, true), false, "blocked either way");
});

test("the feed merges own, friends' and public posts, newest first, without duplicates or blocked people", () => {
  const feed = buildFeed([
    [post("p1", "stranger", "all", 1), post("p4", "blocked", "all", 4), post("p5", "me", "all", 5)],
    [post("p2", "friend", "friends", 2), post("p6", "notfriend", "friends", 6)],
    [post("p3", "me", "me", 3), post("p7", "other", "me", 7)],
    [post("p5", "me", "all", 5)],
  ], "me", new Set(["blocked"]), new Set(["friend"]));
  assert.deepEqual(feed.map((item) => item.pid), ["p5", "p3", "p2", "p1"]);
});

test("friend button state", () => {
  const s = { friends: new Set(["f"]), sent: new Set(["s"]), incoming: new Set(["i"]), blocked: new Set(["b"]) };
  assert.equal(friendStatus("me", "me", s), "self");
  assert.equal(friendStatus("me", "f", s), "friend");
  assert.equal(friendStatus("me", "s", s), "sent");
  assert.equal(friendStatus("me", "i", s), "incoming");
  assert.equal(friendStatus("me", "b", s), "blocked");
  assert.equal(friendStatus("me", "x", s), "none");
});

test("Khoảnh khắc photos shrink until they fit about 100 KB", () => {
  const tried: [number, number][] = [];
  const url = fitMomentImage((side, quality) => {
    tried.push([side, quality]);
    const size = Math.round(side * side * quality * 0.4);
    return "data:image/webp;base64," + "A".repeat(size - (size % 4));
  });
  assert.ok(url && url.length <= MOMENT_IMG_MAX_CHARS);
  assert.deepEqual(tried[0], [1080, 0.8]);
  assert.equal(fitMomentImage(() => "data:image/png;base64,AAAA"), null);
});

test("relative time", () => {
  assert.deepEqual(ago(0, 30_000), { n: 0, unit: "vừa xong" });
  assert.deepEqual(ago(0, 5 * 60_000), { n: 5, unit: "phút" });
  assert.deepEqual(ago(0, 3 * 3_600_000), { n: 3, unit: "giờ" });
  assert.deepEqual(ago(0, 50 * 3_600_000), { n: 2, unit: "ngày" });
});

test("inbox search ignores case and Vietnamese accents", () => {
  assert.equal(matchesName("Lê Văn Tiên", "tien", stripAccents), true);
  assert.equal(matchesName("Đại", "dai", stripAccents), true);
  assert.equal(matchesName("Nguyễn Thị Hằng", "THI HANG", stripAccents), true);
  assert.equal(matchesName("Lan", "an", stripAccents), true);
  assert.equal(matchesName("Lan", "minh", stripAccents), false);
  assert.equal(matchesName("Lan", "  ", stripAccents), true);
});

test("Messenger-style times and the Đã xem receipt", () => {
  const now = new Date(2026, 11, 16, 15, 30).getTime();
  assert.equal(shortTime(new Date(2026, 11, 16, 9, 5).getTime(), now), "09:05");
  assert.equal(shortTime(new Date(2026, 11, 15, 22, 0).getTime(), now), "15/12");
  const m = (id: string, from: string, at: number) => ({ id, from, text: id, at });
  const list = [m("a", "me", 1), m("b", "fr", 2), m("c", "me", 3), m("d", "me", 4)];
  assert.equal(seenMessageId(list, "me", 4), "d");
  assert.equal(seenMessageId(list, "me", 3), "c");
  assert.equal(seenMessageId(list, "me", 2), null);
  assert.equal(seenMessageId([...list, m("e", "fr", 5)], "me", 9), null);
});

import { parseReaction, summarizeReactions } from "./social-logic";

test("moment reactions are backward-compatible with boolean likes and summarize top 3", () => {
  assert.equal(parseReaction(true), "like");
  assert.equal(parseReaction("love"), "love");
  assert.equal(parseReaction("angry"), "angry");
  assert.equal(parseReaction("bogus"), null);
  assert.equal(parseReaction(false), null);
  const s = summarizeReactions({ a: "love", b: "love", c: "haha", d: "like", e: "wow" });
  assert.equal(s.total, 5);
  assert.equal(s.top[0], "love");
  assert.equal(s.top.length, 3);
});
