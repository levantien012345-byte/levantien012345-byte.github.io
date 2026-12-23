/**
 * v46: paid host rooms are unlimited while the host is inside; the 10-minute countdown starts when the host leaves
 * (leave button, or closing the app / losing the network via onDisconnect), with a fallback by remaining people.
 *   npx firebase emulators:start --only auth,database --project demo-sayhi
 *   npx tsx --test --test-force-exit tools/owner-room-v46.emulator.ts
 */
import assert from "node:assert/strict";
import test from "node:test";
import { deleteApp, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInAnonymously } from "firebase/auth";
import { connectDatabaseEmulator, get, getDatabase, goOffline, ref, serverTimestamp, set } from "firebase/database";
import { RoomService } from "../src/lib/live/service";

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
const meta = async (db: ReturnType<typeof getDatabase>, rid: string) => (await get(ref(db, `rooms/${rid}/meta`))).val();
const lobby = async (db: ReturnType<typeof getDatabase>, rid: string) => (await get(ref(db, `lobby/${rid}`))).val();

test.before(async () => {
  await fetch("http://127.0.0.1:9000/.json?ns=demo-sayhi-default-rtdb", { method: "DELETE", headers: { Authorization: "Bearer owner" } });
});
test.after(async () => {
  for (const app of apps) {
    try { goOffline(getDatabase(app)); } catch { /* */ }
    await deleteApp(app).catch(() => undefined);
  }
});

test("v46: owner room stays unlimited while the host is inside; host leaving starts the 10-minute countdown", async () => {
  const host = await user("Chu");
  const guest = await user("Khach");
  const r = await host.svc.createRoom("owner", "", "Phong", host.profile, false);
  assert.ok(r.ok);
  const rid = r.ok ? r.rid : "";
  const j = await guest.svc.joinRoom(rid, guest.profile);
  assert.ok(j.ok);
  // seated people no longer start the clock of an owner room
  assert.equal(await guest.svc.maybeStart(rid, await meta(guest.db, rid), 2), false);
  assert.equal(await host.svc.maybeStart(rid, await meta(host.db, rid), 2), false);
  await wait(300);
  assert.equal((await meta(host.db, rid)).startAt, 0, "unlimited while host inside");
  // a guest cannot start the countdown while the host is inside
  await denied(set(ref(guest.db, `rooms/${rid}/meta/startAt`), serverTimestamp()));
  // +10 cannot be bought while unlimited
  await assert.rejects(guest.svc.extendRoom(rid), /room-unlimited/);
  // fallback does nothing while the host is inside
  assert.equal(await guest.svc.startOwnerCountdown(rid), false);

  // host taps leave
  await host.svc.leaveRoom(rid, "s0");
  const m = await meta(guest.db, rid);
  assert.ok(m.startAt > 0, "countdown started when host left");
  assert.equal(m.status, "live");
  assert.equal((await lobby(guest.db, rid)).startAt, m.startAt, "lobby shows the countdown");
  // +10 works during the countdown
  await guest.svc.extendRoom(rid);
  assert.equal((await meta(guest.db, rid)).ext, 1);
  // startAt cannot be moved once set
  await denied(set(ref(guest.db, `rooms/${rid}/meta/startAt`), serverTimestamp()));
});

test("v46: host closing the app / losing network starts the countdown through onDisconnect", async () => {
  const host = await user("Chu2");
  const guest = await user("Khach2");
  const r = await host.svc.createRoom("owner", "", "Phong 2", host.profile, false);
  const rid = r.ok ? r.rid : "";
  assert.ok((await guest.svc.joinRoom(rid, guest.profile)).ok);
  await wait(500); // holdSeat arms onDisconnect
  goOffline(host.db);
  for (let i = 0; i < 30 && !((await meta(guest.db, rid)).startAt > 0); i += 1) await wait(200);
  const m = await meta(guest.db, rid);
  assert.ok(m.startAt > 0, "onDisconnect set startAt");
  const seats = (await get(ref(guest.db, `rooms/${rid}/seats`))).val() ?? {};
  assert.equal(Object.values(seats).includes(host.uid), false, "host seat freed");
  await guest.svc.syncLobby(rid);
  assert.equal((await lobby(guest.db, rid)).startAt, m.startAt);
});

test("v46: fallback - host vanishes without leave/onDisconnect, a remaining guest starts the countdown", async () => {
  const host = await user("Chu3");
  const guest = await user("Khach3");
  const outsider = await user("Ngoai");
  const r = await host.svc.createRoom("owner", "", "Phong 3", host.profile, false);
  const rid = r.ok ? r.rid : "";
  assert.ok((await guest.svc.joinRoom(rid, guest.profile)).ok);
  // simulate the host disappearing without its disconnect handlers (admin removal)
  const base = `http://127.0.0.1:9000/rooms/${rid}`;
  await fetch(`${base}/members/${host.uid}.json?ns=demo-sayhi-default-rtdb`, { method: "DELETE", headers: { Authorization: "Bearer owner" } });
  await fetch(`${base}/seats/s0.json?ns=demo-sayhi-default-rtdb`, { method: "DELETE", headers: { Authorization: "Bearer owner" } });
  assert.equal((await meta(guest.db, rid)).startAt, 0);
  await denied(set(ref(outsider.db, `rooms/${rid}/meta/startAt`), serverTimestamp()));
  assert.equal(await guest.svc.startOwnerCountdown(rid), true);
  assert.ok((await meta(guest.db, rid)).startAt > 0);
});

test("v46: match/topic rooms still start their 10-minute clock as soon as someone is seated", async () => {
  const a = await user("Mot");
  const r = await a.svc.createRoom("topic", "", "", a.profile);
  const rid = r.ok ? r.rid : "";
  assert.equal(await a.svc.maybeStart(rid, await meta(a.db, rid), 1), true);
  assert.ok((await meta(a.db, rid)).startAt > 0);
  await a.svc.leaveRoom(rid, "s0");
});

test("v46: host who stepped down to listener is still inside (unlimited); leaving or disconnecting as listener starts the countdown", async () => {
  const host = await user("Chu4");
  const guest = await user("Khach4");
  const r = await host.svc.createRoom("owner", "", "Phong 4", host.profile, false);
  const rid = r.ok ? r.rid : "";
  assert.ok((await guest.svc.joinRoom(rid, guest.profile)).ok);
  await host.svc.stepDownToListener(rid, "s0", host.profile);
  await wait(400);
  assert.equal((await meta(guest.db, rid)).startAt, 0, "host listening = still in the room");
  assert.equal(await guest.svc.startOwnerCountdown(rid), false, "fallback does nothing while host listens");
  await denied(set(ref(guest.db, `rooms/${rid}/meta/startAt`), serverTimestamp()));
  await host.svc.leaveRoom(rid, null);
  assert.ok((await meta(guest.db, rid)).startAt > 0, "host left from listener mode");

  const host2 = await user("Chu5");
  const guest2 = await user("Khach5");
  const r2 = await host2.svc.createRoom("owner", "", "Phong 5", host2.profile, false);
  const rid2 = r2.ok ? r2.rid : "";
  assert.ok((await guest2.svc.joinRoom(rid2, guest2.profile)).ok);
  await host2.svc.stepDownToListener(rid2, "s0", host2.profile);
  await wait(500);
  goOffline(host2.db);
  for (let i = 0; i < 30 && !((await meta(guest2.db, rid2)).startAt > 0); i += 1) await wait(200);
  assert.ok((await meta(guest2.db, rid2)).startAt > 0, "listener host disconnect starts countdown");
});

test("v46: a listener who stays after the host is gone can start the countdown", async () => {
  const host = await user("Chu6");
  const guest = await user("Khach6");
  const listener = await user("Nghe6");
  const r = await host.svc.createRoom("owner", "", "Phong 6", host.profile, false);
  const rid = r.ok ? r.rid : "";
  const j = await guest.svc.joinRoom(rid, guest.profile);
  assert.ok(j.ok);
  assert.ok((await listener.svc.joinAsListener(rid, listener.profile)).ok);
  await guest.svc.stepDownToListener(rid, j.ok ? j.seat : null, guest.profile);
  await host.svc.leaveRoom(rid, "s0").catch(() => undefined);
  // pretend the host's own write did not happen
  await fetch(`http://127.0.0.1:9000/rooms/${rid}/meta/startAt.json?ns=demo-sayhi-default-rtdb`, { method: "PUT", body: "0", headers: { Authorization: "Bearer owner" } });
  assert.equal(await listener.svc.startOwnerCountdown(rid), true);
  assert.ok((await meta(listener.db, rid)).startAt > 0);
});
