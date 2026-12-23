/**
 * Firebase Realtime Database service for real-person rooms. No Cloud Functions (free Spark plan):
 * every rule that matters is enforced in firebase/database.rules.json.
 */
import {
  get,
  limitToLast,
  onChildAdded,
  onDisconnect,
  onValue,
  orderByChild,
  push,
  query,
  ref,
  remove,
  runTransaction,
  serverTimestamp,
  set,
  startAt,
  update,
  type Database,
  type DataSnapshot,
} from "firebase/database";
import { MATCH_SIZE, OWNER_ROOM_SIZE, TOPIC_ROOM_SIZE } from "./config";
import { cleanName, cleanText } from "./moderation";
import { isAvatarPhoto } from "@/lib/avatar-photo";
import { endsAt, freeSeats, lobbyRooms, OWNER_UNLIMITED_LOBBY_MS, ownerLeftUnlimited, rankMatchRooms, seatedCount, shouldStart, type ChatMessage, type GiftKind, type JoinRequest, type Listener, type LobbyEntry, type Member, type RoomKind, type RoomMeta } from "./logic";

export type Profile = { name: string; face: string; photo?: string | null; level?: number; studyMin?: number; vip?: number; hideLevel?: boolean; hideStudy?: boolean };
export type JoinResult = { ok: true; rid: string; seat: string } | { ok: false; reason: "full" | "banned" | "ended" | "missing" | "need-approval" | "error" };
export type RoomState = {
  meta: RoomMeta | null;
  seats: Record<string, string>;
  members: Record<string, Member>;
  listeners: Record<string, Listener>;
  banned: Record<string, true>;
  kicked: Record<string, true>;
  joinRequests: Record<string, JoinRequest>;
  approved: Record<string, true>;
};
/** A gift event in rooms/{rid}/gifts. from/to are the sender and recipient uids; type "rose" (older flowers have no type); names are for the chat line. */
export type Gift = { id: string; from: string; to: string; at: number; type?: string; fromName?: string; toName?: string };
export type InboxGift = { id: string; from: string; name: string; rid: string; at: number };
export type Signal = { key: string; from: string; t: string; d: string };
export type SocialStats = { likes: number; followers: number; liked: boolean; following: boolean };

const val = <T>(snap: DataSnapshot): T | null => (snap.exists() ? (snap.val() as T) : null);

export class RoomService {
  private offset = 0;
  private stopOffset: (() => void) | null = null;

  constructor(readonly db: Database, readonly uid: string) {
    this.stopOffset = onValue(ref(db, ".info/serverTimeOffset"), (snap) => {
      this.offset = Number(snap.val()) || 0;
    });
  }

  dispose() {
    this.stopOffset?.();
  }

  /** Estimated server time, for the countdown. */
  now() {
    return Date.now() + this.offset;
  }

  private profile(profile: Profile): Profile {
    const photo = isAvatarPhoto(profile.photo) ? profile.photo : null;
    const level = typeof profile.level === "number" && profile.level >= 1 && profile.level <= 7 ? Math.floor(profile.level) : undefined;
    const studyMin = typeof profile.studyMin === "number" && profile.studyMin >= 0 ? Math.min(1_000_000, Math.floor(profile.studyMin)) : undefined;
    const vip = typeof profile.vip === "number" && profile.vip >= 0 && profile.vip <= 7 ? Math.floor(profile.vip) : undefined;
    return {
      name: cleanName(profile.name) ?? "Học viên",
      face: profile.face.slice(0, 12) || "panda",
      photo,
      ...(level !== undefined ? { level } : {}),
      ...(studyMin !== undefined ? { studyMin } : {}),
      ...(vip !== undefined ? { vip } : {}),
      ...(typeof profile.hideLevel === "boolean" ? { hideLevel: profile.hideLevel } : {}),
      ...(typeof profile.hideStudy === "boolean" ? { hideStudy: profile.hideStudy } : {}),
    };
  }

  private metaFields(me: Profile) {
    return {
      ...(me.photo ? { photo: me.photo } : {}),
      ...(me.level !== undefined ? { level: me.level } : {}),
      ...(me.studyMin !== undefined ? { studyMin: me.studyMin } : {}),
      ...(me.vip !== undefined ? { vip: me.vip } : {}),
      ...(typeof me.hideLevel === "boolean" ? { hideLevel: me.hideLevel } : {}),
      ...(typeof me.hideStudy === "boolean" ? { hideStudy: me.hideStudy } : {}),
    };
  }

  private member(seat: string, me: Profile) {
    return { seat, name: me.name, face: me.face, ...this.metaFields(me), joinedAt: serverTimestamp() };
  }

  private listenerRecord(me: Profile) {
    return { name: me.name, face: me.face, ...this.metaFields(me), joinedAt: serverTimestamp() };
  }

  /** Random match: join the best room with a free seat, or open a new 4-person room on `topic` (picked by the system). */
  async matchRoom(profile: Profile, blocked: Set<string> = new Set(), topic = ""): Promise<JoinResult> {
    const since = this.now() - 30 * 60_000;
    const lobby = val<Record<string, LobbyEntry>>(await get(query(ref(this.db, "lobby"), orderByChild("createdAt"), startAt(since), limitToLast(60)))) ?? {};
    for (const rid of rankMatchRooms(lobby, this.now())) {
      const result = await this.joinRoom(rid, profile, blocked);
      if (result.ok) return result;
    }
    return this.createRoom("match", topic, "", profile);
  }

  async createRoom(kind: RoomKind, topic: string, title: string, profile: Profile, requireApproval = kind === "owner"): Promise<JoinResult> {
    const rid = push(ref(this.db, "rooms")).key as string;
    const cap = kind === "owner" ? OWNER_ROOM_SIZE : kind === "topic" ? TOPIC_ROOM_SIZE : MATCH_SIZE;
    const me = this.profile(profile);
    const cleanTitle = cleanText(title.slice(0, 80)).text.slice(0, 80);
    const meta = {
      kind,
      cap,
      owner: kind === "owner" ? this.uid : "",
      topic: topic.slice(0, 40),
      title: cleanTitle,
      createdAt: serverTimestamp(),
      status: "waiting",
      startAt: 0,
      ext: 0,
      ...(kind === "owner" ? { requireApproval: Boolean(requireApproval) } : {}),
    };
    try {
      await update(ref(this.db), {
        [`rooms/${rid}/meta`]: meta,
        [`rooms/${rid}/seats/s0`]: this.uid,
        [`rooms/${rid}/members/${this.uid}`]: this.member("s0", me),
        [`lobby/${rid}`]: { kind, cap, createdAt: serverTimestamp(), n: 1, topic: meta.topic, title: cleanTitle },
      });
    } catch {
      return { ok: false, reason: "error" };
    }
    await this.holdSeat(rid, "s0");
    return { ok: true, rid, seat: "s0" };
  }

  async joinRoom(rid: string, profile: Profile, blocked: Set<string> = new Set()): Promise<JoinResult> {
    const [metaSnap, seatsSnap, bannedSnap, kickedSnap, approvedSnap] = await Promise.all([
      get(ref(this.db, `rooms/${rid}/meta`)),
      get(ref(this.db, `rooms/${rid}/seats`)),
      get(ref(this.db, `rooms/${rid}/banned/${this.uid}`)),
      get(ref(this.db, `rooms/${rid}/kicked/${this.uid}`)).catch(() => null),
      get(ref(this.db, `rooms/${rid}/approved/${this.uid}`)).catch(() => null),
    ]);
    const meta = val<RoomMeta>(metaSnap);
    if (!meta) return { ok: false, reason: "missing" };
    if (bannedSnap.exists() || Boolean(kickedSnap?.exists())) return { ok: false, reason: "banned" };
    if (meta.startAt && endsAt(meta) <= this.now()) return { ok: false, reason: "ended" };
    if (meta.kind === "owner" && meta.requireApproval && meta.owner !== this.uid && !approvedSnap?.exists()) {
      return { ok: false, reason: "need-approval" };
    }
    const seats = val<Record<string, string>>(seatsSnap) ?? {};
    const mine = Object.entries(seats).find(([, uid]) => uid === this.uid);
    if (mine) {
      await this.writeMember(rid, mine[0], profile).catch(() => undefined);
      await this.holdSeat(rid, mine[0]);
      return { ok: true, rid, seat: mine[0] };
    }
    if (Object.values(seats).some((uid) => blocked.has(uid))) return { ok: false, reason: "full" };
    for (const seat of freeSeats(meta.cap, seats)) {
      const me = this.profile(profile);
      try {
        await update(ref(this.db), {
          [`rooms/${rid}/seats/${seat}`]: this.uid,
          [`rooms/${rid}/members/${this.uid}`]: this.member(seat, me),
        });
      } catch {
        continue; // someone took this seat first
      }
      await this.holdSeat(rid, seat);
      await this.refreshLobby(rid);
      return { ok: true, rid, seat };
    }
    return { ok: false, reason: "full" };
  }

  private async writeMember(rid: string, seat: string, profile: Profile) {
    const me = this.profile(profile);
    await set(ref(this.db, `rooms/${rid}/members/${this.uid}`), this.member(seat, me));
  }

  /** Free the seat if the app closes or the network drops. */
  private async holdSeat(rid: string, seat: string) {
    await onDisconnect(ref(this.db, `rooms/${rid}/members/${this.uid}`)).remove();
    await onDisconnect(ref(this.db, `rooms/${rid}/seats/${seat}`)).remove();
    await this.armOwnerCountdownOnDisconnect(rid);
  }

  /**
   * v46: in an unlimited owner room, the host's disconnect (closing the app, losing the network) starts the
   * 10-minute countdown on the server, together with freeing the host's seat.
   */
  private async armOwnerCountdownOnDisconnect(rid: string) {
    try {
      const meta = val<RoomMeta>(await get(ref(this.db, `rooms/${rid}/meta`)));
      if (!meta || meta.kind !== "owner" || meta.owner !== this.uid) return;
      const startRef = ref(this.db, `rooms/${rid}/meta/startAt`);
      if (!meta.startAt) await onDisconnect(startRef).set(serverTimestamp());
      else await onDisconnect(startRef).cancel();
    } catch {
      // remaining members start the countdown instead (startOwnerCountdown)
    }
  }

  /** v46: the host of an unlimited owner room steps down to listener: still inside, so arm the countdown on the listener entry. */
  private async armOwnerListenerDisconnect(rid: string) {
    const listenerRef = ref(this.db, `rooms/${rid}/listeners/${this.uid}`);
    try {
      const meta = val<RoomMeta>(await get(ref(this.db, `rooms/${rid}/meta`)));
      if (meta && meta.kind === "owner" && meta.owner === this.uid && !meta.startAt) {
        await onDisconnect(listenerRef).set(null);
        await onDisconnect(ref(this.db, `rooms/${rid}/meta/startAt`)).set(serverTimestamp());
        return;
      }
    } catch {
      // fall through to the plain cleanup
    }
    await onDisconnect(listenerRef).remove();
  }

  /** v46: the host of an owner room leaves: start the 10-minute countdown (once) before freeing the seat. */
  private async startCountdownOnOwnerLeave(rid: string) {
    try {
      const meta = val<RoomMeta>(await get(ref(this.db, `rooms/${rid}/meta`)));
      if (!meta || meta.kind !== "owner" || meta.owner !== this.uid) return;
      const startRef = ref(this.db, `rooms/${rid}/meta/startAt`);
      if (!meta.startAt) {
        await set(startRef, serverTimestamp());
        if (meta.status === "waiting") await set(ref(this.db, `rooms/${rid}/meta/status`), "live").catch(() => undefined);
        // Still seated here, so the lobby hint can be updated before the seat is freed.
        await this.refreshLobby(rid);
      }
      await onDisconnect(startRef).cancel().catch(() => undefined);
    } catch {
      // remaining members start the countdown instead (startOwnerCountdown)
    }
  }

  /**
   * v46: fallback for an unlimited owner room whose host is gone (for example the host's disconnect handler did not
   * run): a remaining member or listener starts the 10-minute countdown. Does nothing while the host is inside.
   */
  async startOwnerCountdown(rid: string) {
    try {
      const [metaSnap, membersSnap, listenersSnap, seatsSnap] = await Promise.all([
        get(ref(this.db, `rooms/${rid}/meta`)),
        get(ref(this.db, `rooms/${rid}/members`)),
        get(ref(this.db, `rooms/${rid}/listeners`)).catch(() => null),
        get(ref(this.db, `rooms/${rid}/seats`)),
      ]);
      const meta = val<RoomMeta>(metaSnap);
      if (!ownerLeftUnlimited(meta, val(membersSnap), listenersSnap ? val(listenersSnap) : {}, val(seatsSnap))) return false;
      await set(ref(this.db, `rooms/${rid}/meta/startAt`), serverTimestamp());
      if (meta?.status === "waiting") await set(ref(this.db, `rooms/${rid}/meta/status`), "live").catch(() => undefined);
      await this.refreshLobby(rid);
      return true;
    } catch {
      return false; // someone else started it, or not allowed
    }
  }

  /** Refresh the lobby hint of a room (remaining people call it when the room clock changes). */
  async syncLobby(rid: string) {
    await this.refreshLobby(rid);
  }

  private async refreshLobby(rid: string) {
    try {
      const [seats, meta] = await Promise.all([get(ref(this.db, `rooms/${rid}/seats`)), get(ref(this.db, `rooms/${rid}/meta`))]);
      const m = val<RoomMeta>(meta);
      await update(ref(this.db, `lobby/${rid}`), { n: seatedCount(val(seats)), startAt: m?.startAt ?? 0, ext: m?.ext ?? 0 });
    } catch {
      // the lobby entry is only a hint
    }
  }

  async leaveRoom(rid: string, seat: string | null) {
    await this.startCountdownOnOwnerLeave(rid);
    try {
      const updates: Record<string, null> = { [`rooms/${rid}/members/${this.uid}`]: null, [`rooms/${rid}/listeners/${this.uid}`]: null };
      if (seat) updates[`rooms/${rid}/seats/${seat}`] = null;
      await update(ref(this.db), updates);
      await onDisconnect(ref(this.db, `rooms/${rid}/members/${this.uid}`)).cancel();
      await onDisconnect(ref(this.db, `rooms/${rid}/listeners/${this.uid}`)).cancel().catch(() => undefined);
      if (seat) await onDisconnect(ref(this.db, `rooms/${rid}/seats/${seat}`)).cancel();
      await remove(ref(this.db, `rooms/${rid}/signal/${this.uid}`));
    } catch {
      // already gone
    }
    await this.refreshLobby(rid);
  }

  /**
   * Re-take my seat if the server dropped it while I am still on the room screen (for example the connection
   * dropped while Apple's payment sheet was open, so onDisconnect removed my member and seat entries).
   * Does nothing harmful when I am still seated: it only rewrites my member entry and re-arms onDisconnect.
   * Refuses when the room is gone, has ended, or I was kicked/banned.
   */
  async ensureSeated(rid: string, preferredSeat: string | null, profile: Profile): Promise<JoinResult> {
    let meta: RoomMeta | null;
    let seats: Record<string, string>;
    let banned: boolean;
    try {
      const [metaSnap, seatsSnap, bannedSnap, globalBanSnap] = await Promise.all([
        get(ref(this.db, `rooms/${rid}/meta`)),
        get(ref(this.db, `rooms/${rid}/seats`)),
        get(ref(this.db, `rooms/${rid}/banned/${this.uid}`)),
        get(ref(this.db, `bans/${this.uid}`)).catch(() => null),
      ]);
      meta = val<RoomMeta>(metaSnap);
      seats = val<Record<string, string>>(seatsSnap) ?? {};
      banned = bannedSnap.exists() || Boolean(globalBanSnap?.exists());
    } catch {
      return { ok: false, reason: "error" };
    }
    if (!meta) return { ok: false, reason: "missing" };
    if (banned) return { ok: false, reason: "banned" };
    if (meta.startAt && endsAt(meta) <= this.now()) return { ok: false, reason: "ended" };

    const mine = Object.entries(seats).find(([, uid]) => uid === this.uid);
    if (mine) {
      // Still seated: make sure the member entry exists (members are what the rules check) and onDisconnect is armed.
      try {
        const member = await get(ref(this.db, `rooms/${rid}/members/${this.uid}`)).catch(() => null);
        if (!member || !member.exists()) await this.writeMember(rid, mine[0], profile);
      } catch {
        // keep going: holdSeat still re-arms the disconnect cleanup
      }
      await this.holdSeat(rid, mine[0]).catch(() => undefined);
      return { ok: true, rid, seat: mine[0] };
    }

    const free = freeSeats(meta.cap, seats);
    const order = preferredSeat && free.includes(preferredSeat) ? [preferredSeat, ...free.filter((seat) => seat !== preferredSeat)] : free;
    for (const seat of order) {
      const me = this.profile(profile);
      try {
        // Seat first, then the member entry (its rule requires the seat to hold my uid).
        await set(ref(this.db, `rooms/${rid}/seats/${seat}`), this.uid);
      } catch {
        continue; // someone took this seat first
      }
      try {
        await this.writeMember(rid, seat, me);
      } catch {
        await remove(ref(this.db, `rooms/${rid}/seats/${seat}`)).catch(() => undefined);
        continue;
      }
      await this.holdSeat(rid, seat).catch(() => undefined);
      await this.refreshLobby(rid);
      return { ok: true, rid, seat };
    }
    return { ok: false, reason: "full" };
  }

  /** Calls back with true/false whenever the Realtime Database connection comes back or drops. */
  watchConnected(onChange: (connected: boolean) => void) {
    return onValue(ref(this.db, ".info/connected"), (snap) => onChange(snap.val() === true));
  }

  /** The +10 rule needs startAt > 0. Start the clock if the room is somehow still waiting. */
  async ensureStarted(rid: string) {
    const meta = val<RoomMeta>(await get(ref(this.db, `rooms/${rid}/meta`)));
    if (!meta) throw new Error("room-missing");
    if (meta.startAt > 0) return;
    // v46: an unlimited owner room never starts its clock because of +10; buying +10 is only for the countdown
    // after the host has left.
    if (meta.kind === "owner") throw new Error("room-unlimited");
    await this.maybeStart(rid, meta, 1);
    for (let i = 0; i < 10; i += 1) {
      const again = val<RoomMeta>(await get(ref(this.db, `rooms/${rid}/meta`)));
      if (again && again.startAt > 0) return;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    throw new Error("room-not-started");
  }

  /** Room state. Members, messages and gifts are readable only while seated. */
  watchRoom(rid: string, onState: (state: RoomState) => void, onMessage: (message: ChatMessage) => void, onGift: (gift: Gift) => void) {
    const state: RoomState = { meta: null, seats: {}, members: {}, listeners: {}, banned: {}, kicked: {}, joinRequests: {}, approved: {} };
    const emit = () => onState({ ...state });
    const stops = [
      onValue(ref(this.db, `rooms/${rid}/meta`), (snap) => { state.meta = val(snap); emit(); }),
      onValue(ref(this.db, `rooms/${rid}/seats`), (snap) => { state.seats = val(snap) ?? {}; emit(); }),
      onValue(ref(this.db, `rooms/${rid}/banned`), (snap) => { state.banned = val(snap) ?? {}; emit(); }),
      onValue(ref(this.db, `rooms/${rid}/kicked`), (snap) => { state.kicked = val(snap) ?? {}; emit(); }, () => { state.kicked = {}; emit(); }),
      onValue(ref(this.db, `rooms/${rid}/joinRequests`), (snap) => { state.joinRequests = val(snap) ?? {}; emit(); }, () => { state.joinRequests = {}; emit(); }),
      onValue(ref(this.db, `rooms/${rid}/approved`), (snap) => { state.approved = val(snap) ?? {}; emit(); }, () => { state.approved = {}; emit(); }),
      onValue(ref(this.db, `rooms/${rid}/members`), (snap) => { state.members = val(snap) ?? {}; emit(); }, () => { state.members = {}; emit(); }),
      onValue(ref(this.db, `rooms/${rid}/listeners`), (snap) => { state.listeners = val(snap) ?? {}; emit(); }, () => { state.listeners = {}; emit(); }),
      onChildAdded(query(ref(this.db, `rooms/${rid}/msgs`), limitToLast(100)), (snap) => {
        const message = snap.val() as Omit<ChatMessage, "id">;
        onMessage({ id: snap.key as string, ...message, text: cleanText(String(message.text ?? "")).text, name: cleanName(String(message.name ?? "")) ?? "…" });
      }, () => undefined),
      onChildAdded(ref(this.db, `rooms/${rid}/gifts`), (snap) => onGift({ id: snap.key as string, ...(snap.val() as Omit<Gift, "id">) }), () => undefined),
    ];
    return () => stops.forEach((stop) => stop());
  }

  /** Start the 10-minute clock as soon as someone is in the room (any seated member may do it; the rules allow it once). */
  async maybeStart(rid: string, meta: RoomMeta, seated: number) {
    if (!shouldStart(meta, seated)) return false;
    try {
      await update(ref(this.db, `rooms/${rid}/meta`), { status: "live", startAt: serverTimestamp() });
      await this.refreshLobby(rid);
      return true;
    } catch {
      return false; // someone else started it
    }
  }

  async sendMessage(rid: string, name: string, raw: string) {
    const text = cleanText(raw.trim()).text.slice(0, 200);
    if (!text) return false;
    await push(ref(this.db, `rooms/${rid}/msgs`), { uid: this.uid, name: cleanName(name) ?? "Học viên", text, at: serverTimestamp() });
    return true;
  }

  /**
   * +10 minutes for the whole room, after the purchase succeeded.
   * Throws unless the ext transaction really committed, so the screen never claims "+10 phút" falsely.
   */
  async extendRoom(rid: string) {
    await this.ensureStarted(rid);
    const extRef = ref(this.db, `rooms/${rid}/meta/ext`);
    let lastError: unknown = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        // Read first so the cached value is current: the transaction function is otherwise called with null on its
        // first pass, and guessing 1 when the server already has 1+ fails the "exactly +1" rule.
        const before = Number((await get(extRef)).val()) || 0;
        const result = await runTransaction(extRef, (current: number | null) => (current ?? before) + 1, { applyLocally: false });
        if (result.committed && Number(result.snapshot.val()) === before + 1) {
          await push(ref(this.db, `rooms/${rid}/extends`), { by: this.uid, at: serverTimestamp() }).catch(() => undefined);
          await this.refreshLobby(rid);
          return true;
        }
        if (result.committed) return true; // someone else extended at the same moment; the room still got its time
        lastError = new Error("extend-not-committed");
      } catch (error) {
        lastError = error;
      }
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
    throw lastError ?? new Error("extend-not-committed");
  }

  /** Join a room as an audience listener (receive-only audio + chat, no speaker seat). */
  async joinAsListener(rid: string, profile: Profile): Promise<{ ok: true; rid: string } | { ok: false; reason: "banned" | "ended" | "missing" | "error" }> {
    const [metaSnap, bannedSnap] = await Promise.all([
      get(ref(this.db, `rooms/${rid}/meta`)),
      get(ref(this.db, `rooms/${rid}/banned/${this.uid}`)),
    ]);
    const meta = val<RoomMeta>(metaSnap);
    if (!meta) return { ok: false, reason: "missing" };
    if (bannedSnap.exists()) return { ok: false, reason: "banned" };
    if (meta.startAt && endsAt(meta) <= this.now()) return { ok: false, reason: "ended" };
    const me = this.profile(profile);
    try {
      await set(ref(this.db, `rooms/${rid}/listeners/${this.uid}`), this.listenerRecord(me));
      await onDisconnect(ref(this.db, `rooms/${rid}/listeners/${this.uid}`)).remove();
      return { ok: true, rid };
    } catch {
      return { ok: false, reason: "error" };
    }
  }

  /** Promote from listener to an open speaker seat. */
  async takeSeatFromListener(rid: string, profile: Profile, blocked: Set<string> = new Set()): Promise<JoinResult> {
    const result = await this.joinRoom(rid, profile, blocked);
    if (result.ok) {
      await remove(ref(this.db, `rooms/${rid}/listeners/${this.uid}`)).catch(() => undefined);
      await onDisconnect(ref(this.db, `rooms/${rid}/listeners/${this.uid}`)).cancel().catch(() => undefined);
    }
    return result;
  }

  /** Step down from a speaker seat into the listener audience. */
  async stepDownToListener(rid: string, seat: string | null, profile: Profile) {
    const me = this.profile(profile);
    await set(ref(this.db, `rooms/${rid}/listeners/${this.uid}`), this.listenerRecord(me));
    await this.armOwnerListenerDisconnect(rid);
    const updates: Record<string, null> = { [`rooms/${rid}/members/${this.uid}`]: null };
    if (seat) updates[`rooms/${rid}/seats/${seat}`] = null;
    await update(ref(this.db), updates);
    await onDisconnect(ref(this.db, `rooms/${rid}/members/${this.uid}`)).cancel().catch(() => undefined);
    if (seat) await onDisconnect(ref(this.db, `rooms/${rid}/seats/${seat}`)).cancel().catch(() => undefined);
    await this.refreshLobby(rid);
  }

  /** Expand a full 4-seat random match room to 5 seats (applicable once per room). */
  async expandRandomRoom(rid: string): Promise<boolean> {
    const capRef = ref(this.db, `rooms/${rid}/meta/cap`);
    const result = await runTransaction(capRef, (current: number | null) => {
      if (current === null) return 5;
      if (current === 4) return 5;
      return current;
    }, { applyLocally: false });
    if (result.committed && Number(result.snapshot.val()) === 5) {
      await this.refreshLobby(rid);
      return true;
    }
    return false;
  }

  /** A gift (rose/bomb/egg), after the purchase succeeded: shown in the room; only rose credits xu via inbox. */
  async sendGift(rid: string, to: string, myName: string, toName = "", type: GiftKind = "rose") {
    await push(ref(this.db, `rooms/${rid}/gifts`), { from: this.uid, to, at: serverTimestamp(), type, fromName: cleanName(myName) ?? "Học viên", toName: cleanName(toName) ?? "Học viên" });
    if (type === "rose") {
      await push(ref(this.db, `inbox/${to}`), { from: this.uid, name: cleanName(myName) ?? "Học viên", rid, at: serverTimestamp() });
    }
  }

  /** Gifts waiting for me. The caller credits the xu, then calls claimGift. */
  watchInbox(onGift: (gift: InboxGift) => void) {
    return onChildAdded(ref(this.db, `inbox/${this.uid}`), (snap) => onGift({ id: snap.key as string, ...(snap.val() as Omit<InboxGift, "id">) }), () => undefined);
  }

  async claimGift(id: string) {
    await remove(ref(this.db, `inbox/${this.uid}/${id}`));
  }

  /** Owner rooms: remove a speaker or listener immediately and keep them out of this room. */
  async kick(rid: string, target: string, seat: string | null) {
    const updates: Record<string, unknown> = {
      [`rooms/${rid}/banned/${target}`]: true,
      [`rooms/${rid}/kicked/${target}`]: true,
      [`rooms/${rid}/approved/${target}`]: null,
      [`rooms/${rid}/joinRequests/${target}`]: null,
      [`rooms/${rid}/members/${target}`]: null,
      [`rooms/${rid}/listeners/${target}`]: null,
    };
    if (seat) updates[`rooms/${rid}/seats/${seat}`] = null;
    await update(ref(this.db), updates);
    await this.refreshLobby(rid);
  }

  /** Toggle whether non-host learners need approval before entering this owner room. */
  async setRequireApproval(rid: string, on: boolean) {
    await set(ref(this.db, `rooms/${rid}/meta/requireApproval`), Boolean(on));
  }

  /** Submit a join request to the room host and auto-clean on disconnect. */
  async requestJoin(rid: string, profile: Profile) {
    const me = this.profile(profile);
    const payload: Record<string, unknown> = { name: me.name, face: me.face, at: serverTimestamp() };
    if (me.photo) payload.photo = me.photo;
    const reqRef = ref(this.db, `rooms/${rid}/joinRequests/${this.uid}`);
    await set(reqRef, payload);
    await onDisconnect(reqRef).remove().catch(() => undefined);
  }

  async cancelJoinRequest(rid: string) {
    const reqRef = ref(this.db, `rooms/${rid}/joinRequests/${this.uid}`);
    await onDisconnect(reqRef).cancel().catch(() => undefined);
    await remove(reqRef).catch(() => undefined);
  }

  /** Watch host's decision on my join request (approved or rejected/kicked or approval turned off). */
  watchJoinDecision(rid: string, onDecision: (decision: "approved" | "rejected") => void) {
    let settled = false;
    let sawRequest = false;
    const decide = (d: "approved" | "rejected") => {
      if (settled) return;
      settled = true;
      onDecision(d);
    };
    const stops = [
      onValue(ref(this.db, `rooms/${rid}/approved/${this.uid}`), (snap) => {
        if (snap.exists()) decide("approved");
      }),
      onValue(ref(this.db, `rooms/${rid}/meta/requireApproval`), (snap) => {
        if (snap.exists() && snap.val() === false) decide("approved");
      }),
      onValue(ref(this.db, `rooms/${rid}/kicked/${this.uid}`), (snap) => {
        if (snap.exists()) decide("rejected");
      }),
      onValue(ref(this.db, `rooms/${rid}/joinRequests/${this.uid}`), (snap) => {
        if (snap.exists()) {
          sawRequest = true;
        } else if (sawRequest) {
          // Request removed: check if approved shortly after, otherwise rejected
          window.setTimeout(() => {
            void get(ref(this.db, `rooms/${rid}/approved/${this.uid}`)).then((a) => {
              decide(a.exists() ? "approved" : "rejected");
            }).catch(() => decide("rejected"));
          }, 250);
        }
      }),
    ];
    return () => stops.forEach((s) => s());
  }

  /** Host approves a pending join request. */
  async approveJoin(rid: string, target: string) {
    await update(ref(this.db), {
      [`rooms/${rid}/approved/${target}`]: true,
      [`rooms/${rid}/joinRequests/${target}`]: null,
    });
  }

  /** Host rejects a pending join request. */
  async rejectJoin(rid: string, target: string) {
    await remove(ref(this.db, `rooms/${rid}/joinRequests/${target}`));
  }

  async report(rid: string, target: string, reason: string, name: string, text = "") {
    await push(ref(this.db, "reports"), { by: this.uid, target, rid, reason: reason.slice(0, 40), name: name.slice(0, 20), text: text.slice(0, 400), at: serverTimestamp() });
  }

  async block(target: string, rid: string, name: string) {
    await set(ref(this.db, `blocks/${this.uid}/${target}`), true);
    await this.report(rid, target, "block", name).catch(() => undefined);
  }

  async loadBlocks() {
    try {
      return new Set(Object.keys(val<Record<string, true>>(await get(ref(this.db, `blocks/${this.uid}`))) ?? {}));
    } catch {
      return new Set<string>();
    }
  }

  async isBanned() {
    try {
      return (await get(ref(this.db, `bans/${this.uid}`))).exists();
    } catch {
      return false;
    }
  }

  /** Every open room (random match, xu topic rooms and owner rooms) for the lobby, with its topic and time left. */
  watchLobby(onRooms: (rooms: [string, LobbyEntry][]) => void) {
    // v46: unlimited owner rooms can stay open up to 24 h; lobbyRooms hides the other older rooms.
    const since = this.now() - OWNER_UNLIMITED_LOBBY_MS;
    return onValue(query(ref(this.db, "lobby"), orderByChild("createdAt"), startAt(since), limitToLast(100)), (snap) => {
      onRooms(lobbyRooms(val<Record<string, LobbyEntry>>(snap) ?? {}, this.now()));
    }, () => onRooms([]));
  }

  /* Session summary: likes and follows (likes/$target/$from, followers/$target/$from, follows/$from/$target). */
  async socialStats(target: string): Promise<SocialStats> {
    const [likes, followers] = await Promise.all([get(ref(this.db, `likes/${target}`)), get(ref(this.db, `followers/${target}`))]);
    return { likes: likes.size, followers: followers.size, liked: likes.child(this.uid).exists(), following: followers.child(this.uid).exists() };
  }

  async setLike(target: string, on: boolean) {
    if (target === this.uid) return;
    await set(ref(this.db, `likes/${target}/${this.uid}`), on ? true : null);
  }

  async setFollow(target: string, on: boolean) {
    if (target === this.uid) return;
    await update(ref(this.db), { [`follows/${this.uid}/${target}`]: on ? true : null, [`followers/${target}/${this.uid}`]: on ? true : null });
  }

  async setMic(rid: string, on: boolean) {
    await set(ref(this.db, `rooms/${rid}/members/${this.uid}/mic`), on).catch(() => undefined);
  }

  /* WebRTC signaling: rooms/$rid/signal/$to/$from/$key */
  async sendSignal(rid: string, to: string, t: string, d: string) {
    await push(ref(this.db, `rooms/${rid}/signal/${to}/${this.uid}`), { t, d });
  }

  watchSignals(rid: string, onSignal: (signal: Signal) => void) {
    const base = ref(this.db, `rooms/${rid}/signal/${this.uid}`);
    const seen = new Set<string>();
    return onValue(base, (snap) => {
      snap.forEach((fromSnap) => {
        fromSnap.forEach((item) => {
          if (seen.has(item.key as string)) return;
          seen.add(item.key as string);
          const value = item.val() as { t: string; d: string };
          onSignal({ key: item.key as string, from: fromSnap.key as string, t: value.t, d: value.d });
          void remove(item.ref).catch(() => undefined);
        });
      });
    }, () => undefined);
  }
}
