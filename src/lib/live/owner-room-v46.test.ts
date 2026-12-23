import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { endsAt, isOwnerUnlimited, isRoomOver, lobbyRooms, ownerLeftUnlimited, remainingMs, shouldStart, type LobbyEntry, type RoomMeta } from "./logic";

const ownerRoom: RoomMeta = { kind: "owner", cap: 10, owner: "host", topic: "", title: "", createdAt: 0, status: "waiting", startAt: 0, ext: 0 };

test("v46: owner rooms never start the clock just because people are seated; match/topic rooms still do", () => {
  assert.equal(shouldStart(ownerRoom, 1), false);
  assert.equal(shouldStart(ownerRoom, 10), false);
  assert.equal(shouldStart({ ...ownerRoom, kind: "match", cap: 4 }, 1), true);
  assert.equal(shouldStart({ ...ownerRoom, kind: "topic", cap: 4 }, 1), true);
  assert.equal(isOwnerUnlimited(ownerRoom), true);
  assert.equal(isOwnerUnlimited({ ...ownerRoom, startAt: 5 }), false);
  assert.equal(isOwnerUnlimited({ kind: "match", startAt: 0 }), false);
  assert.equal(remainingMs(ownerRoom, 10_000_000), null, "no countdown while unlimited");
  assert.equal(isRoomOver(ownerRoom, 10_000_000_000), false, "unlimited room never runs out");
});

test("v46: countdown after the host leaves runs 10 minutes, +10 phút adds 10 more", () => {
  const left = 5_000_000; // host left at this time
  assert.equal(remainingMs({ startAt: left, ext: 0 }, left + 60_000), 540_000);
  assert.equal(isRoomOver({ startAt: left, ext: 0 }, left + 600_000), true);
  assert.equal(endsAt({ startAt: left, ext: 1 }), left + 1_200_000, "+10 phút during the countdown");
  assert.equal(isRoomOver({ startAt: left, ext: 1 }, left + 1_199_999), false);
});

test("v46: fallback detects the host gone while someone else is still inside", () => {
  assert.equal(ownerLeftUnlimited(ownerRoom, { host: {}, g: {} }, {}, { s0: "host", s1: "g" }), false, "host seated");
  assert.equal(ownerLeftUnlimited(ownerRoom, { g: {} }, { host: {} }, { s1: "g" }), false, "host listening");
  assert.equal(ownerLeftUnlimited(ownerRoom, { g: {} }, {}, { s1: "g" }), true, "host gone, guest seated");
  assert.equal(ownerLeftUnlimited(ownerRoom, {}, { l: {} }, {}), true, "host gone, only a listener left");
  assert.equal(ownerLeftUnlimited(ownerRoom, {}, {}, {}), false, "nobody left");
  assert.equal(ownerLeftUnlimited({ ...ownerRoom, startAt: 9 }, { g: {} }, {}, { s1: "g" }), false, "already counting");
  assert.equal(ownerLeftUnlimited({ ...ownerRoom, kind: "match" }, { g: {} }, {}, {}), false);
});

test("v46: lobby keeps unlimited owner rooms with people up to 24 h; other rooms still drop after 3 h", () => {
  const now = 30 * 60 * 60_000;
  const e = (x: Partial<LobbyEntry>): LobbyEntry => ({ kind: "owner", cap: 10, n: 2, createdAt: now - 1000, startAt: 0, ext: 0, ...x });
  const ids = lobbyRooms({
    unlimited5h: e({ createdAt: now - 5 * 60 * 60_000 }),
    unlimited25h: e({ createdAt: now - 25 * 60 * 60_000 }),
    unlimitedEmpty: e({ createdAt: now - 5 * 60 * 60_000, n: 0 }),
    ownerCounting5h: e({ createdAt: now - 5 * 60 * 60_000, startAt: now - 60_000 }),
    match5h: e({ kind: "match", cap: 4, createdAt: now - 5 * 60 * 60_000, startAt: now - 60_000 }),
    fresh: e({ kind: "topic", cap: 4, startAt: now - 1000 }),
  }, now).map(([id]) => id);
  assert.deepEqual(ids.sort(), ["fresh", "unlimited5h"]);
  assert.equal(isOwnerUnlimited({ kind: "owner", startAt: 0 }), true, "lobby shows Không giới hạn");
});

test("v46: service + rules wire the owner-leave countdown", () => {
  const service = readFileSync("src/lib/live/service.ts", "utf8");
  assert.match(service, /onDisconnect\(startRef\)\.set\(serverTimestamp\(\)\)/, "host disconnect arms startAt");
  assert.match(service, /await this\.startCountdownOnOwnerLeave\(rid\);/);
  assert.match(service, /async startOwnerCountdown\(rid: string\)/);
  const rules = JSON.parse(readFileSync("firebase/database.rules.json", "utf8")).rules.rooms.$rid.meta.startAt[".write"] as string;
  assert.match(rules, /data\.parent\(\)\.child\('owner'\)\.val\(\) === auth\.uid/, "host may start (also via onDisconnect)");
  assert.match(rules, /listeners/);
  const room = readFileSync("src/components/live/live-room.tsx", "utf8");
  assert.match(room, /unlimited \? text\("Không giới hạn"\)/);
  assert.match(room, /\{unlimited \? \(\s*<p data-unlimited-note/, "+10 phút hidden while unlimited");
  assert.match(readFileSync("src/components/live/live-topics.tsx", "utf8"), /data-lobby-unlimited/);
});
