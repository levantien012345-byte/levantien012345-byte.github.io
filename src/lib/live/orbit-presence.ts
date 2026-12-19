"use client";

/**
 * v25: data for the avatars orbiting the Trò chuyện globe.
 * - voice rooms: lobby (public to signed-in learners) → rooms/$rid/seats (uid per seat, readable) → people/$uid avatar.
 * - recently active: presence/$uid { face, photo?, at } written by each learner while the app is open.
 *   Only the avatar is stored (no name). Until the presence rules are live, reads/writes simply fail and the
 *   orbit falls back to room learners + default cartoons.
 */
import { get, limitToLast, onValue, orderByChild, query, ref, startAt, serverTimestamp, set, type Database } from "firebase/database";
import { isAvatarPhoto, readAvatarPhoto } from "../avatar-photo";
import { firebaseSession } from "./client";
import { faceFor, lobbyRooms, type LobbyEntry } from "./logic";
import { PRESENCE_FRESH_MS, type LearnerAvatar } from "./orbit-learners";

const val = <T,>(snap: { val(): unknown } | null) => (snap ? (snap.val() as T | null) : null);

function avatarOf(uid: string, raw: unknown, at: number): LearnerAvatar | null {
  if (!raw || typeof raw !== "object") return { uid, face: faceFor(uid), at };
  const item = raw as { face?: unknown; photo?: unknown; at?: unknown };
  return {
    uid,
    face: typeof item.face === "string" ? item.face : faceFor(uid),
    ...(isAvatarPhoto(item.photo) ? { photo: item.photo } : {}),
    at: typeof item.at === "number" ? item.at : at,
  };
}

/** Learners seated in open rooms, most recent room first. */
export async function readRoomLearners(db: Database, now: number): Promise<LearnerAvatar[]> {
  const since = now - 3 * 60 * 60_000;
  const lobby = val<Record<string, LobbyEntry>>(await get(query(ref(db, "lobby"), orderByChild("createdAt"), startAt(since), limitToLast(60)))) ?? {};
  const rooms = lobbyRooms(lobby, now).slice(0, 20);
  const out: LearnerAvatar[] = [];
  const profiles = new Map<string, Promise<unknown>>();
  const profile = (uid: string) => {
    if (!profiles.has(uid)) profiles.set(uid, get(ref(db, `people/${uid}`)).then((snap) => snap.val()).catch(() => null));
    return profiles.get(uid)!;
  };
  await Promise.all(rooms.map(async ([rid, entry], roomIndex) => {
    const seats = val<Record<string, string>>(await get(ref(db, `rooms/${rid}/seats`)).catch(() => null)) ?? {};
    const uids = Object.values(seats).filter((uid): uid is string => typeof uid === "string" && uid.length > 0);
    await Promise.all(uids.map(async (uid, seatIndex) => {
      const person = await profile(uid);
      // newer rooms first, then seat order inside the room
      const at = (entry.createdAt || 0) * 100 - seatIndex - roomIndex * 0;
      const learner = avatarOf(uid, person, at);
      if (learner) out.push({ ...learner, at });
    }));
  }));
  return out;
}

/** Learners active in the app in the last PRESENCE_FRESH_MS (presence/$uid). */
export async function readActiveLearners(db: Database, now: number): Promise<LearnerAvatar[]> {
  try {
    const raw = val<Record<string, unknown>>(await get(query(ref(db, "presence"), orderByChild("at"), limitToLast(40)))) ?? {};
    const out: LearnerAvatar[] = [];
    for (const [uid, item] of Object.entries(raw)) {
      const learner = avatarOf(uid, item, 0);
      if (!learner || now - (learner.at ?? 0) > PRESENCE_FRESH_MS) continue;
      if ((item as { hidden?: unknown })?.hidden === true) learner.hidden = true;
      out.push(learner);
    }
    return out;
  } catch {
    return [];
  }
}

export async function readBlocked(db: Database, uid: string): Promise<string[]> {
  const [mine, others] = await Promise.all([
    get(ref(db, `blocks/${uid}`)).catch(() => null),
    get(ref(db, `blockedBy/${uid}`)).catch(() => null),
  ]);
  return [...Object.keys((mine?.val() as object) ?? {}), ...Object.keys((others?.val() as object) ?? {})];
}

/** Live-ish orbit data: re-reads whenever the lobby changes, plus every 60 s. */
export function watchOrbitLearners(onData: (data: { rooms: LearnerAvatar[]; active: LearnerAvatar[]; exclude: string[] }) => void) {
  let stopped = false;
  let stopLobby: (() => void) | null = null;
  let timer = 0;
  let busy = false;
  void firebaseSession().then(({ db, uid }) => {
    if (stopped) return;
    const refresh = async () => {
      if (busy || stopped) return;
      busy = true;
      try {
        const now = Date.now();
        const [rooms, active, blocked] = await Promise.all([readRoomLearners(db, now).catch(() => []), readActiveLearners(db, now), readBlocked(db, uid)]);
        if (!stopped) onData({ rooms, active, exclude: [...blocked, uid] });
      } finally {
        busy = false;
      }
    };
    stopLobby = onValue(query(ref(db, "lobby"), orderByChild("createdAt"), limitToLast(60)), () => void refresh(), () => void refresh());
    timer = window.setInterval(() => void refresh(), 60_000);
  }).catch(() => undefined);
  return () => {
    stopped = true;
    stopLobby?.();
    window.clearInterval(timer);
  };
}

/** Records this learner's avatar as recently active (avatar only, no name). Best effort. */
export async function writePresence() {
  try {
    const { db, uid } = await firebaseSession();
    const photo = readAvatarPhoto();
    const person = await get(ref(db, `people/${uid}`)).then((snap) => snap.val() as { face?: string; photo?: string } | null).catch(() => null);
    const face = person?.face && /^[a-z-]{1,12}$/.test(person.face) ? person.face : faceFor(uid);
    const pic = isAvatarPhoto(photo) ? photo : isAvatarPhoto(person?.photo) ? person?.photo : null;
    await set(ref(db, `presence/${uid}`), { face, ...(pic ? { photo: pic } : {}), at: serverTimestamp() });
  } catch {
    // presence is optional
  }
}

import { useEffect } from "react";
import { LIVE_ROOMS_READY } from "./config";

const PRESENCE_EVERY_MS = 4 * 60_000;

/** v25: while the app is open (and the learner finished the welcome), refresh presence every 4 minutes. */
export function PresencePing({ active }: { active: boolean }) {
  useEffect(() => {
    if (!active || !LIVE_ROOMS_READY) return;
    let timer = 0;
    const ping = () => {
      if (document.visibilityState === "visible") void writePresence();
    };
    const start = window.setTimeout(ping, 2500);
    timer = window.setInterval(ping, PRESENCE_EVERY_MS);
    document.addEventListener("visibilitychange", ping);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
    };
  }, [active]);
  return null;
}
