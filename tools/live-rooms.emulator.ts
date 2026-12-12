/**
 * End-to-end check of the room service + security rules against the Firebase emulators.
 *   npx firebase emulators:start --only auth,database --project demo-sayhi
 *   npx tsx --test tools/live-rooms.emulator.ts
 */
import assert from "node:assert/strict";
import test from "node:test";
import { deleteApp, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInAnonymously } from "firebase/auth";
import { connectDatabaseEmulator, get, getDatabase, goOffline, push, ref, serverTimestamp, set, update } from "firebase/database";
import { RoomService } from "../src/lib/live/service";
import type { ChatMessage } from "../src/lib/live/logic";

const apps: FirebaseApp[] = [];
async function user(name: string) {
  const app = initializeApp({ apiKey: "demo-key", projectId: "demo-sayhi", databaseURL: "http://127.0.0.1:9000?ns=demo-sayhi-default-rtdb" }, `${name}-${Math.random()}`);
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = getDatabase(app);
  connectDatabaseEmulator(db, "127.0.0.1", 9000);
  const cred = await signInAnonymously(auth);
  return { svc: new RoomService(db, cred.user.uid), db, uid: cred.user.uid, profile: { name, face: "panda" } };
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
async function denied(promise: PromiseLike<unknown>) {
  await assert.rejects(Promise.resolve(promise), /permission|PERMISSION_DENIED/i);
}

test.before(async () => {
  await fetch("http://127.0.0.1:9000/.json?ns=demo-sayhi-default-rtdb", { method: "DELETE", headers: { Authorization: "Bearer owner" } });
});

test.after(async () => {
  for (const app of apps) {
    try { goOffline(getDatabase(app)); } catch { /* */ }
    await deleteApp(app).catch(() => undefined);
  }
});

test("4 people are matched into one room, the clock starts, chat + gifts + extension work", async () => {
  const people = await Promise.all(["An", "Bình", "Chi", "Dũng", "Em"].map(user));
  const [a, b, c, d, e] = people;
  const ra = await a.svc.matchRoom(a.profile);
  assert.ok(ra.ok);
  const rid = ra.ok ? ra.rid : "";
  for (const p of [b, c, d]) {
    const r = await p.svc.matchRoom(p.profile);
    assert.ok(r.ok);
    assert.equal(r.ok && r.rid, rid, "joins the same waiting room");
  }
  const seats = (await get(ref(a.db, `rooms/${rid}/seats`))).val();
  assert.equal(Object.keys(seats).length, 4);
  // 5th person gets a new room
  const re = await e.svc.matchRoom(e.profile);
  assert.ok(re.ok && re.rid !== rid);

  const meta = (await get(ref(a.db, `rooms/${rid}/meta`))).val();
  assert.equal(await a.svc.maybeStart(rid, meta, 4), true);
  assert.equal(await b.svc.maybeStart(rid, meta, 4), false, "only once");
  const live = (await get(ref(a.db, `rooms/${rid}/meta`))).val();
  assert.equal(live.status, "live");
  assert.ok(live.startAt > 0);

  const got: ChatMessage[] = [];
  const stop = b.svc.watchRoom(rid, () => undefined, (m) => got.push(m), () => undefined);
  await a.svc.sendMessage(rid, "An", "你好! fuck");
  await wait(400);
  assert.equal(got.at(-1)?.text, "你好! ***");
  stop();

  // outsider cannot read or write messages
  await denied(get(ref(e.db, `rooms/${rid}/msgs`)));
  await denied(push(ref(e.db, `rooms/${rid}/msgs`), { uid: e.uid, name: "Em", text: "hi", at: serverTimestamp() }));
  // cannot impersonate
  await denied(push(ref(b.db, `rooms/${rid}/msgs`), { uid: a.uid, name: "An", text: "hi", at: serverTimestamp() }));

  await a.svc.extendRoom(rid);
  assert.equal((await get(ref(a.db, `rooms/${rid}/meta/ext`))).val(), 1);
  await denied(set(ref(b.db, `rooms/${rid}/meta/ext`), 5));

  await a.svc.sendGift(rid, b.uid, "An");
  const inbox: string[] = [];
  const stopInbox = b.svc.watchInbox((g) => inbox.push(g.from));
  await wait(400);
  stopInbox();
  assert.deepEqual(inbox, [a.uid]);
  await denied(get(ref(a.db, `inbox/${b.uid}`)));
  await denied(push(ref(e.db, `inbox/${b.uid}`), { from: e.uid, name: "Em", rid, at: serverTimestamp() }));

  // kicking is only for owner rooms
  await denied(a.svc.kick(rid, b.uid, "s1"));
  await a.svc.report(rid, b.uid, "spam", "Bình", "test");
  await denied(get(ref(a.db, "reports")));

  // leaving frees the seat
  await d.svc.leaveRoom(rid, Object.entries(seats).find(([, uid]) => uid === d.uid)?.[0] ?? null);
  const after = (await get(ref(a.db, `rooms/${rid}/seats`))).val();
  assert.equal(Object.keys(after).length, 3);
});

test("rules: seats cannot be stolen or over-filled, meta cannot be forged", async () => {
  const a = await user("Owner");
  const b = await user("Guest");
  const r = await a.svc.createRoom("topic", "du-lich", "Du lịch", a.profile);
  assert.ok(r.ok);
  const rid = r.ok ? r.rid : "";
  await denied(set(ref(b.db, `rooms/${rid}/seats/s0`), b.uid));
  await denied(set(ref(b.db, `rooms/${rid}/seats/s7`), b.uid));
  await denied(update(ref(b.db), { [`rooms/${rid}/seats/s1`]: a.uid }));
  await denied(set(ref(b.db, `rooms/${rid}/meta/startAt`), 1));
  // forged owner room / wrong cap
  const forged = push(ref(b.db, "rooms")).key;
  await denied(set(ref(b.db, `rooms/${forged}/meta`), { kind: "topic", cap: 10, owner: "", topic: "", title: "", createdAt: serverTimestamp(), status: "waiting", startAt: 0, ext: 0 }));
  await denied(set(ref(b.db, `rooms/${forged}/meta`), { kind: "owner", cap: 10, owner: a.uid, topic: "", title: "", createdAt: serverTimestamp(), status: "waiting", startAt: 0, ext: 0 }));
  const join = await b.svc.joinRoom(rid, b.profile);
  assert.ok(join.ok);
});

test("owner rooms: 10 seats, the owner can kick, kicked users cannot come back", async () => {
  const owner = await user("Chủ");
  const guests = await Promise.all(Array.from({ length: 10 }, (_, i) => user(`G${i}`)));
  const r = await owner.svc.createRoom("owner", "", "Phòng của Chủ", owner.profile);
  assert.ok(r.ok);
  const rid = r.ok ? r.rid : "";
  const results = [];
  for (const g of guests) results.push(await g.svc.joinRoom(rid, g.profile));
  assert.equal(results.filter((x) => x.ok).length, 9, "owner + 9 guests = 10");
  assert.equal(results.at(-1)?.ok, false);
  const victim = guests[0];
  const seat = results[0].ok ? results[0].seat : "";
  await owner.svc.kick(rid, victim.uid, seat);
  const back = await victim.svc.joinRoom(rid, victim.profile);
  assert.equal(back.ok, false);
  assert.equal(!back.ok && back.reason, "banned");
  // a guest cannot kick
  const g1seat = results[1].ok ? results[1].seat : "";
  await denied(guests[2].svc.kick(rid, guests[1].uid, g1seat));
});

test("signaling reaches only the addressee", async () => {
  const a = await user("A");
  const b = await user("B");
  const c = await user("C");
  const r = await a.svc.createRoom("topic", "", "x", a.profile);
  const rid = r.ok ? r.rid : "";
  await b.svc.joinRoom(rid, b.profile);
  const got: string[] = [];
  const stop = b.svc.watchSignals(rid, (s) => got.push(`${s.from === a.uid ? "a" : "?"}:${s.t}`));
  await a.svc.sendSignal(rid, b.uid, "offer", "sdp");
  await wait(400);
  stop();
  assert.deepEqual(got, ["a:offer"]);
  await denied(get(ref(a.db, `rooms/${rid}/signal/${b.uid}`)));
  await denied(c.svc.sendSignal(rid, b.uid, "offer", "x"));
});

test("1.3: the clock starts with 1 person, the lobby lists the room with its topic, late joiners share the same end time", async () => {
  await fetch("http://127.0.0.1:9000/.json?ns=demo-sayhi-default-rtdb", { method: "DELETE", headers: { Authorization: "Bearer owner" } });
  const a = await user("Solo");
  const b = await user("Late");
  const r = await a.svc.matchRoom(a.profile, new Set(), "du-lich");
  assert.ok(r.ok);
  const rid = r.ok ? r.rid : "";
  const meta = (await get(ref(a.db, `rooms/${rid}/meta`))).val();
  assert.equal(meta.topic, "du-lich", "system-picked topic is saved");
  assert.equal(await a.svc.maybeStart(rid, meta, 1), true, "starts with one person");
  const live = (await get(ref(a.db, `rooms/${rid}/meta`))).val();
  assert.equal(live.status, "live");
  assert.ok(live.startAt > 0);
  const rooms: [string, { topic?: string; startAt?: number; n: number }][] = await new Promise((resolve) => {
    const stop = b.svc.watchLobby((list) => {
      if (list.some(([id]) => id === rid)) {
        stop();
        resolve(list);
      }
    });
  });
  const entry = rooms.find(([id]) => id === rid)?.[1];
  assert.equal(entry?.topic, "du-lich");
  assert.equal(entry?.startAt, live.startAt);
  const join = await b.svc.joinRoom(rid, b.profile);
  assert.ok(join.ok);
  const seen = (await get(ref(b.db, `rooms/${rid}/meta`))).val();
  assert.equal(seen.startAt, live.startAt, "late joiner sees the same start");
});

test("1.3: likes and follows after a session", async () => {
  const a = await user("Liker");
  const b = await user("Star");
  await a.svc.setLike(b.uid, true);
  await a.svc.setFollow(b.uid, true);
  let stats = await a.svc.socialStats(b.uid);
  assert.deepEqual(stats, { likes: 1, followers: 1, liked: true, following: true });
  assert.equal((await get(ref(a.db, `follows/${a.uid}/${b.uid}`))).val(), true);
  // cannot like on behalf of someone else, cannot like yourself, cannot read someone's follow list
  await denied(set(ref(a.db, `likes/${a.uid}/${b.uid}`), true));
  await denied(set(ref(a.db, `likes/${a.uid}/${a.uid}`), true));
  await denied(set(ref(a.db, `likes/${b.uid}/${a.uid}`), 5));
  await denied(get(ref(b.db, `follows/${a.uid}`)));
  await a.svc.setLike(b.uid, false);
  await a.svc.setFollow(b.uid, false);
  stats = await a.svc.socialStats(b.uid);
  assert.deepEqual(stats, { likes: 0, followers: 0, liked: false, following: false });
});

test("custom avatar photo: bounded JPEG data URLs are accepted, other or oversized strings rejected", async () => {
  const a = await user("Photo");
  const b = await user("Viewer");
  const photo = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA==";
  const r = await a.svc.createRoom("topic", "du-lich", "", { ...a.profile, photo });
  assert.ok(r.ok);
  const rid = r.ok ? r.rid : "";
  assert.equal((await get(ref(a.db, `rooms/${rid}/members/${a.uid}/photo`))).val(), photo);
  await b.svc.joinRoom(rid, { ...b.profile, photo: "https://evil.example/x.jpg" });
  assert.equal((await get(ref(b.db, `rooms/${rid}/members/${b.uid}/photo`))).exists(), false, "non-image photo is not written");
  const member = (seat: string, extra: Record<string, unknown>) => ({ seat, name: "Photo", face: "panda", joinedAt: serverTimestamp(), ...extra });
  const path = `rooms/${rid}/members/${a.uid}`;
  await denied(set(ref(a.db, path), member("s0", { photo: "data:image/jpeg;base64," + "A".repeat(32_000) })));
  await denied(set(ref(a.db, path), member("s0", { photo: "data:image/png;base64,AAAA" })));
  await denied(set(ref(a.db, path), member("s0", { photo: "javascript:alert(1)" })));
  await denied(set(ref(a.db, path), member("s0", { photo: 5 })));
  await set(ref(a.db, path), member("s0", { photo }));
  await set(ref(a.db, path), member("s0", {}));
});

test("Build 14: a seat dropped by onDisconnect is re-taken, and +10 phút / tặng hoa work again", async () => {
  const { goOffline, goOnline } = await import("firebase/database");
  const { endsAt } = await import("../src/lib/live/logic");
  const a = await user("Tiên");
  const b = await user("Lan");
  const r = await a.svc.createRoom("topic", "gia-dinh", "Gia đình", a.profile);
  assert.ok(r.ok);
  const rid = r.ok ? r.rid : "";
  const seat = r.ok ? r.seat : null;
  assert.ok((await b.svc.joinRoom(rid, b.profile)).ok);
  const meta0 = (await get(ref(a.db, `rooms/${rid}/meta`))).val();
  await a.svc.maybeStart(rid, meta0, 2);
  await wait(200);

  // Still seated: ensureSeated keeps the same seat.
  const same = await a.svc.ensureSeated(rid, seat, a.profile);
  assert.ok(same.ok && same.seat === seat);

  // Payment sheet: the connection drops, onDisconnect frees the seat.
  goOffline(a.db);
  await wait(1500);
  let seats = (await get(ref(b.db, `rooms/${rid}/seats`))).val() ?? {};
  assert.equal(Object.values(seats).includes(a.uid), false, "seat dropped while offline");
  // Without the seat, +10 is rejected by the rules (the bug).
  goOnline(a.db);
  await wait(1500);
  await denied(a.svc.extendRoom(rid));

  // Re-take the seat.
  const back = await a.svc.ensureSeated(rid, seat, a.profile);
  assert.ok(back.ok, "re-seated");
  assert.equal(back.ok && back.seat, seat, "same seat when still free");
  seats = (await get(ref(b.db, `rooms/${rid}/seats`))).val() ?? {};
  assert.equal(seats[seat as string], a.uid);
  assert.ok((await get(ref(b.db, `rooms/${rid}/members/${a.uid}`))).exists());

  const before = (await get(ref(b.db, `rooms/${rid}/meta`))).val();
  assert.equal(await a.svc.extendRoom(rid), true);
  const after = (await get(ref(b.db, `rooms/${rid}/meta`))).val();
  assert.equal(after.ext, (before.ext ?? 0) + 1);
  assert.equal(endsAt(after) - endsAt(before), 10 * 60_000, "countdown grows by 10 minutes");
  // second extension too (transaction sees the cached/current value)
  assert.equal(await a.svc.extendRoom(rid), true);
  assert.equal((await get(ref(b.db, `rooms/${rid}/meta/ext`))).val(), (before.ext ?? 0) + 2);
  await a.svc.sendGift(rid, b.uid, "Tiên", "Lan");

  // onDisconnect was re-armed after re-seating.
  goOffline(a.db);
  await wait(1500);
  seats = (await get(ref(b.db, `rooms/${rid}/seats`))).val() ?? {};
  assert.equal(Object.values(seats).includes(a.uid), false, "disconnect cleanup re-armed");
  goOnline(a.db);
  await wait(1000);

  // Preferred seat taken by someone else: another free seat is used.
  const c = await user("Chi");
  assert.ok((await c.svc.joinRoom(rid, c.profile)).ok);
  seats = (await get(ref(b.db, `rooms/${rid}/seats`))).val() ?? {};
  const again = await a.svc.ensureSeated(rid, seat, a.profile);
  assert.ok(again.ok);
  if (seats[seat as string] && seats[seat as string] !== a.uid) assert.notEqual(again.ok && again.seat, seat);

  await a.svc.leaveRoom(rid, again.ok ? again.seat : null);
  await b.svc.leaveRoom(rid, null);
  await c.svc.leaveRoom(rid, null);
});

test("Build 14: kicked or ended rooms are not re-entered by ensureSeated", async () => {
  const owner = await user("Chủ");
  const guest = await user("Khách");
  const r = await owner.svc.createRoom("owner", "", "Phòng", owner.profile);
  assert.ok(r.ok);
  const rid = r.ok ? r.rid : "";
  const j = await guest.svc.joinRoom(rid, guest.profile);
  assert.ok(j.ok);
  await owner.svc.kick(rid, guest.uid, j.ok ? j.seat : "s1");
  const back = await guest.svc.ensureSeated(rid, j.ok ? j.seat : null, guest.profile);
  assert.equal(back.ok, false);
  assert.equal(!back.ok && back.reason, "banned");
  const seats = (await get(ref(owner.db, `rooms/${rid}/seats`))).val() ?? {};
  assert.equal(Object.values(seats).includes(guest.uid), false);
  const missing = await owner.svc.ensureSeated("-doesnotexist", "s0", owner.profile);
  assert.equal(!missing.ok && missing.reason, "missing");
});

test("Build 14: +10 phút on a room whose clock has not started yet starts it first", async () => {
  const a = await user("Một");
  const r = await a.svc.createRoom("match", "", "", a.profile);
  assert.ok(r.ok);
  const rid = r.ok ? r.rid : "";
  assert.equal((await get(ref(a.db, `rooms/${rid}/meta/startAt`))).val(), 0);
  assert.equal(await a.svc.extendRoom(rid), true);
  const meta = (await get(ref(a.db, `rooms/${rid}/meta`))).val();
  assert.ok(meta.startAt > 0);
  assert.equal(meta.ext, 1);
});
