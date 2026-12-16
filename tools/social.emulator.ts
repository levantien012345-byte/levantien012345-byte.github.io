/**
 * Friends, friend messages and Khoảnh khắc: SocialService + security rules against the Firebase emulators.
 *   npx firebase emulators:start --only auth,database --project demo-sayhi
 *   npx tsx --test --test-force-exit tools/social.emulator.ts
 */
import assert from "node:assert/strict";
import test from "node:test";
import { deleteApp, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInAnonymously } from "firebase/auth";
import { connectDatabaseEmulator, get, getDatabase, goOffline, push, ref, serverTimestamp, set, update } from "firebase/database";
import { SocialService } from "../src/lib/live/social";
import { RoomService } from "../src/lib/live/service";
import { buildFeed, convId, type DirectMessage, type Moment } from "../src/lib/live/social-logic";

const apps: FirebaseApp[] = [];
async function user(name: string) {
  const app = initializeApp({ apiKey: "demo-key", projectId: "demo-sayhi", databaseURL: "http://127.0.0.1:9000?ns=demo-sayhi-default-rtdb" }, `${name}-${Math.random()}`);
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = getDatabase(app);
  connectDatabaseEmulator(db, "127.0.0.1", 9000);
  const cred = await signInAnonymously(auth);
  return { svc: new SocialService(db, cred.user.uid), rooms: new RoomService(db, cred.user.uid), db, uid: cred.user.uid, me: { name, face: "panda" } };
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
async function denied(promise: PromiseLike<unknown>) {
  await assert.rejects(Promise.resolve(promise), /permission|PERMISSION_DENIED/i);
}
const TINY_WEBP = "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=";

test.before(async () => {
  await fetch("http://127.0.0.1:9000/.json?ns=demo-sayhi-default-rtdb", { method: "DELETE", headers: { Authorization: "Bearer owner" } });
});

test.after(async () => {
  for (const app of apps) {
    try { goOffline(getDatabase(app)); } catch { /* */ }
    await deleteApp(app).catch(() => undefined);
  }
});

async function befriend(a: Awaited<ReturnType<typeof user>>, b: Awaited<ReturnType<typeof user>>) {
  await a.svc.sendRequest(b.uid, a.me);
  await b.svc.acceptRequest(a.uid);
}

test("friend requests: only the recipient accepts, nobody can make themselves a friend", async () => {
  const [a, b, c] = await Promise.all(["An", "Bình", "Chi"].map(user));
  await a.svc.saveProfile(a.me);
  assert.equal((await b.svc.person(a.uid)).name, "An");
  await denied(set(ref(b.db, `people/${a.uid}`), { name: "x", face: "panda" }));

  await a.svc.sendRequest(b.uid, a.me);
  // the sender cannot accept their own request, and a third person cannot either
  await denied(update(ref(a.db), { [`friends/${a.uid}/${b.uid}`]: true, [`friends/${b.uid}/${a.uid}`]: true }));
  await denied(set(ref(a.db, `friends/${a.uid}/${b.uid}`), true));
  await denied(set(ref(c.db, `friends/${c.uid}/${a.uid}`), true));
  await denied(set(ref(c.db, `friends/${a.uid}/${c.uid}`), true));
  // forged request in someone else's name
  await denied(set(ref(c.db, `friendReqs/${b.uid}/${a.uid}`), { name: "An", face: "panda", at: serverTimestamp() }));
  // only the recipient reads the incoming list; the sender can read their own request
  await denied(get(ref(c.db, `friendReqs/${b.uid}`)));
  assert.equal(await a.svc.requestSent(b.uid), true);

  await b.svc.acceptRequest(a.uid);
  assert.equal((await get(ref(a.db, `friends/${a.uid}/${b.uid}`))).val(), true);
  assert.equal((await get(ref(b.db, `friends/${b.uid}/${a.uid}`))).val(), true);
  assert.equal((await get(ref(b.db, `friendReqs/${b.uid}/${a.uid}`))).exists(), false);
  await denied(get(ref(c.db, `friends/${a.uid}`)));

  // decline
  await c.svc.sendRequest(a.uid, c.me);
  await a.svc.declineRequest(c.uid);
  assert.equal(await c.svc.requestSent(a.uid), false);
  // unfriend from either side
  await a.svc.unfriend(b.uid);
  assert.equal((await get(ref(b.db, `friends/${b.uid}/${a.uid}`))).exists(), false);
});

test("messages: only the two friends read and write, both ways, and blocking stops it", async () => {
  const [a, b, c] = await Promise.all(["Dũng", "Em", "Giang"].map(user));
  // not friends yet: cannot message
  await denied(set(ref(a.db, `dm/${convId(a.uid, b.uid)}/m1`), { from: a.uid, text: "hi", at: serverTimestamp() }));
  await befriend(a, b);
  const gotB: DirectMessage[][] = [];
  const stop = b.svc.watchMessages(a.uid, (list) => gotB.push(list));
  await a.svc.sendMessage(b.uid, "你好! fuck");
  await b.svc.sendMessage(a.uid, "你好呀");
  await wait(400);
  const last = gotB.at(-1) ?? [];
  assert.deepEqual(last.map((m) => m.text), ["你好! ***", "你好呀"]);
  stop();
  const cid = convId(a.uid, b.uid);
  await denied(get(ref(c.db, `dm/${cid}`)));
  await denied(push(ref(c.db, `dm/${cid}`), { from: c.uid, text: "x", at: serverTimestamp() }));
  // cannot impersonate inside the conversation
  await denied(push(ref(b.db, `dm/${cid}`), { from: a.uid, text: "x", at: serverTimestamp() }));
  // "Đã xem": each side marks read; the other side sees it, outsiders cannot read or forge it
  await b.svc.markRead(a.uid);
  const seen = await new Promise<number>((resolve) => { const off = a.svc.watchRead(b.uid, (_mine, theirs) => { if (theirs) { off(); resolve(theirs); } }); });
  assert.ok(seen > 0);
  await denied(get(ref(c.db, `dmRead/${cid}`)));
  await denied(set(ref(a.db, `dmRead/${cid}/${b.uid}`), serverTimestamp()));
  await denied(set(ref(c.db, `dmRead/${cid}/${c.uid}`), serverTimestamp()));
  // index for both sides
  assert.equal((await get(ref(b.db, `dmIndex/${b.uid}/${a.uid}`))).val().last, "你好呀");
  await denied(get(ref(c.db, `dmIndex/${b.uid}`)));
  // delete own message only
  const mine = last[0];
  await denied(set(ref(b.db, `dm/${cid}/${mine.id}`), null));
  await a.svc.deleteMessage(b.uid, mine.id);
  assert.equal((await get(ref(a.db, `dm/${cid}/${mine.id}`))).exists(), false);
  // block: friendship ends, no more messages, no new requests either way
  await b.svc.block(a.uid, "Dũng");
  assert.equal((await get(ref(a.db, `friends/${a.uid}/${b.uid}`))).exists(), false);
  await denied(a.svc.sendMessage(b.uid, "hello?"));
  await denied(a.svc.sendRequest(b.uid, a.me));
  await denied(b.svc.sendRequest(a.uid, b.me));
  assert.equal((await get(ref(a.db, `blockedBy/${a.uid}/${b.uid}`))).val(), true);
  await b.svc.unblock(a.uid);
  await a.svc.sendRequest(b.uid, a.me);
});

test("Khoảnh khắc: Chỉ mình tôi / Bạn bè / Tất cả are enforced on read and on likes + comments", async () => {
  const [a, f, s] = await Promise.all(["Hà", "Khoa", "Lan"].map(user)); // author, friend, stranger
  await befriend(a, f);
  const pMe = await a.svc.createMoment({ text: "chỉ mình tôi", vis: "me" }, a.me);
  const pFr = await a.svc.createMoment({ text: "bạn bè", vis: "friends" }, a.me);
  const pAll = await a.svc.createMoment({ text: "tất cả 你好", img: TINY_WEBP, vis: "all" }, a.me);

  // private
  assert.equal((await get(ref(a.db, `moments/me/${a.uid}/${pMe}`))).exists(), true);
  await denied(get(ref(f.db, `moments/me/${a.uid}`)));
  await denied(get(ref(s.db, `moments/me/${a.uid}`)));
  await denied(set(ref(f.db, `mx/${a.uid}/${pMe}/likes/${f.uid}`), true));
  // friends
  assert.equal((await get(ref(f.db, `moments/friends/${a.uid}`))).child(pFr).exists(), true);
  await denied(get(ref(s.db, `moments/friends/${a.uid}`)));
  await f.svc.setMomentLike({ uid: a.uid, pid: pFr }, true);
  await f.svc.addComment({ uid: a.uid, pid: pFr }, "hay quá", f.me);
  await denied(set(ref(s.db, `mx/${a.uid}/${pFr}/likes/${s.uid}`), true));
  await denied(get(ref(s.db, `mx/${a.uid}/${pFr}`)));
  // public: strangers see, like and comment
  assert.equal((await get(ref(s.db, "moments/all"))).child(pAll).child("img").val(), TINY_WEBP);
  await s.svc.setMomentLike({ uid: a.uid, pid: pAll }, true);
  await s.svc.addComment({ uid: a.uid, pid: pAll }, "chào bạn", s.me);
  const extras = (await get(ref(s.db, `mx/${a.uid}/${pAll}`))).val();
  assert.ok(extras.likes[s.uid]);
  // nobody else can write or forge posts
  await denied(set(ref(s.db, `moments/all/${pAll}/text`), "hacked"));
  await denied(set(ref(s.db, `moments/all/zzz`), { uid: a.uid, name: "Hà", face: "panda", text: "fake", vis: "all", at: serverTimestamp() }));
  await denied(set(ref(s.db, `moments/friends/${a.uid}/zzz`), { uid: s.uid, name: "Lan", face: "panda", text: "x", vis: "friends", at: serverTimestamp() }));
  await denied(set(ref(a.db, `moments/all/bad`), { uid: a.uid, name: "Hà", face: "panda", text: "x", vis: "friends", at: serverTimestamp() }));
  await denied(set(ref(a.db, `moments/all/big`), { uid: a.uid, name: "Hà", face: "panda", img: "data:image/webp;base64," + "A".repeat(140_001), vis: "all", at: serverTimestamp() }));
  await denied(set(ref(a.db, `moments/all/png`), { uid: a.uid, name: "Hà", face: "panda", img: "data:image/png;base64,AAAA", vis: "all", at: serverTimestamp() }));

  // change visibility: public -> private; the stranger loses access, likes stay for the author
  const post: Moment = { ...(await get(ref(a.db, `moments/all/${pAll}`))).val(), pid: pAll };
  await a.svc.setVisibility(post, "me");
  assert.equal((await get(ref(s.db, `moments/all/${pAll}`))).exists(), false);
  await denied(get(ref(s.db, `mx/${a.uid}/${pAll}`)));
  assert.ok((await get(ref(a.db, `mx/${a.uid}/${pAll}/likes/${s.uid}`))).exists());
  await a.svc.setVisibility({ ...post, vis: "me" }, "all");
  assert.equal((await get(ref(s.db, `moments/all/${pAll}`))).val().vis, "all");

  // comments: commenter or author can delete, others cannot
  const comments = (await get(ref(a.db, `mx/${a.uid}/${pAll}/comments`))).val();
  const cid = Object.keys(comments)[0];
  await denied(set(ref(f.db, `mx/${a.uid}/${pAll}/comments/${cid}`), null));
  await a.svc.deleteComment({ uid: a.uid, pid: pAll }, cid);

  // unfriended: friend posts are no longer readable
  await a.svc.unfriend(f.uid);
  await denied(get(ref(f.db, `moments/friends/${a.uid}`)));
  // blocked: even public extras are closed for the blocked person
  await a.svc.block(s.uid, "Lan");
  await denied(s.svc.setMomentLike({ uid: a.uid, pid: pAll }, true));
  await denied(s.svc.addComment({ uid: a.uid, pid: pAll }, "x", s.me));

  // delete
  await a.svc.deleteMoment({ ...post, vis: "all" });
  assert.equal((await get(ref(a.db, `moments/all/${pAll}`))).exists(), false);
  assert.equal((await get(ref(a.db, `mx/${a.uid}/${pAll}`))).exists(), false);

  // feed merge for the friend view
  const feed = buildFeed([[{ pid: "1", uid: a.uid, name: "Hà", face: "panda", text: "x", vis: "all", at: 1 }]], f.uid, new Set([a.uid]), new Set());
  assert.equal(feed.length, 0);
});

test("reports for posts, comments and messages use the existing reports path", async () => {
  const [a, b] = await Promise.all(["Minh", "Nga"].map(user));
  await a.svc.report("Quấy rối", b.uid, "moment:x:y", "Nga", "nội dung");
  await a.svc.report("Khác", b.uid, `dm:${convId(a.uid, b.uid)}:m`, "Nga");
  await denied(push(ref(a.db, "reports"), { by: b.uid, target: a.uid, rid: "x", reason: "x", at: serverTimestamp() }));
});

test("room rules still work next to the new paths (live 1.2 build)", async () => {
  const [a, b] = await Promise.all(["Oanh", "Phúc"].map(user));
  const room = await a.rooms.matchRoom({ name: "Oanh", face: "panda" });
  assert.ok(room.ok);
  const joined = room.ok ? await b.rooms.joinRoom(room.rid, { name: "Phúc", face: "fox" }) : null;
  assert.ok(joined?.ok);
  // friend request straight from a room
  await b.svc.sendRequest(a.uid, b.me);
  await a.svc.acceptRequest(b.uid);
  assert.equal((await get(ref(b.db, `friends/${b.uid}/${a.uid}`))).val(), true);
});

test("notifications: only the owner reads; senders may write only valid entries from allowed actions; blocked users cannot", async () => {
  const [a, b, c] = await Promise.all(["Bell A", "Bell B", "Bell C"].map(user));
  const list = async (u: Awaited<ReturnType<typeof user>>) => Object.values(((await get(ref(u.db, `notifications/${u.uid}`))).val() ?? {}) as Record<string, { type: string; from: string; read?: boolean }>);

  // friend request
  await a.svc.sendRequest(b.uid, a.me);
  let nb = await list(b);
  assert.deepEqual(nb.map((n) => n.type), ["friend_request"]);
  // only the owner reads
  await denied(get(ref(a.db, `notifications/${b.uid}`)));
  await denied(get(ref(c.db, `notifications/${b.uid}`)));
  // forged entries: wrong sender, no pending request, unknown type
  await denied(push(ref(c.db, `notifications/${b.uid}`), { type: "friend_request", from: a.uid, name: "x", face: "panda", at: serverTimestamp() }));
  await denied(push(ref(c.db, `notifications/${b.uid}`), { type: "friend_request", from: c.uid, name: "x", face: "panda", at: serverTimestamp() }));
  await denied(push(ref(c.db, `notifications/${b.uid}`), { type: "message", from: c.uid, name: "x", face: "panda", at: serverTimestamp() }));
  await denied(push(ref(c.db, `notifications/${b.uid}`), { type: "spam", from: c.uid, name: "x", face: "panda", at: serverTimestamp() }));

  // accept -> requester is told
  await b.svc.acceptRequest(a.uid);
  assert.deepEqual((await list(a)).map((n) => n.type), ["friend_accepted"]);

  // message
  await a.svc.sendMessage(b.uid, "你好");
  nb = await list(b);
  assert.ok(nb.some((n) => n.type === "message" && n.from === a.uid));

  // friend posts a Khoảnh khắc: friends are told, strangers are not, private posts notify nobody
  const pFr = await b.svc.createMoment({ text: "bạn bè", vis: "friends" }, b.me);
  const pAll = await b.svc.createMoment({ text: "tất cả", vis: "all" }, b.me);
  await b.svc.createMoment({ text: "riêng", vis: "me" }, b.me);
  const na = await list(a);
  assert.equal(na.filter((n) => n.type === "moment").length, 2);
  assert.equal((await list(c)).length, 0);
  // a stranger cannot claim a moment notification
  await denied(push(ref(a.db, `notifications/${c.uid}`), { type: "moment", from: a.uid, name: "x", face: "panda", at: serverTimestamp(), pid: pFr, vis: "friends" }));

  // like and comment on my post
  await a.svc.setMomentLike({ uid: b.uid, pid: pFr }, true);
  await c.svc.addComment({ uid: b.uid, pid: pAll }, "hay", c.me);
  nb = await list(b);
  assert.ok(nb.some((n) => n.type === "like" && n.from === a.uid));
  assert.ok(nb.some((n) => n.type === "comment" && n.from === c.uid));
  // a like notification without a like is refused
  await denied(push(ref(c.db, `notifications/${b.uid}`), { type: "like", from: c.uid, name: "x", face: "panda", at: serverTimestamp(), pid: pFr }));

  // read state: owner marks read; others cannot write or delete
  const ids = Object.keys((await get(ref(b.db, `notifications/${b.uid}`))).val());
  await b.svc.markNotificationRead(ids[0]);
  await b.svc.markAllNotificationsRead(ids);
  assert.ok((await list(b)).every((n) => n.read === true));
  await denied(set(ref(a.db, `notifications/${b.uid}/${ids[0]}/read`), false));
  await denied(set(ref(a.db, `notifications/${b.uid}/${ids[0]}`), null));

  // blocked: no notifications either way
  await b.svc.block(a.uid, "Bell A");
  const before = (await list(b)).length;
  await a.svc.notify(b.uid, "message", a.me);
  await denied(push(ref(a.db, `notifications/${b.uid}`), { type: "message", from: a.uid, name: "x", face: "panda", at: serverTimestamp() }));
  assert.equal((await list(b)).length, before);
});
