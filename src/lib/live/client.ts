"use client";

/** Loads Firebase only when a room or social screen needs it, signs in anonymously, and shares one RoomService / SocialService. */
import type { Database } from "firebase/database";
import { FIREBASE_CONFIG, FIREBASE_EMULATOR_HOST } from "./config";
import type { RoomService } from "./service";
import type { SocialService } from "./social";

let session: Promise<{ db: Database; uid: string }> | null = null;
let pending: Promise<RoomService> | null = null;
let social: Promise<SocialService> | null = null;

/** One Firebase app, one anonymous user per device (IndexedDB persistence), shared by rooms, friends, messages and Khoảnh khắc. */
export function firebaseSession(): Promise<{ db: Database; uid: string }> {
  session ??= (async () => {
    if (!FIREBASE_CONFIG) throw new Error("rooms-not-configured");
    const [{ initializeApp, getApps }, auth, database] = await Promise.all([
      import("firebase/app"),
      import("firebase/auth"),
      import("firebase/database"),
    ]);
    const app = getApps()[0] ?? initializeApp(FIREBASE_CONFIG);
    // initializeAuth with IndexedDB persistence: getAuth() can hang inside the iOS app web view (no popup/redirect support needed).
    let authInstance;
    try {
      authInstance = auth.initializeAuth(app, { persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence, auth.inMemoryPersistence] });
    } catch {
      authInstance = auth.getAuth(app);
    }
    const db = database.getDatabase(app, FIREBASE_CONFIG.databaseURL);
    if (FIREBASE_EMULATOR_HOST) {
      try {
        auth.connectAuthEmulator(authInstance, `http://${FIREBASE_EMULATOR_HOST}:9099`, { disableWarnings: true });
        database.connectDatabaseEmulator(db, FIREBASE_EMULATOR_HOST, 9000);
      } catch {
        // already connected
      }
    }
    await authInstance.authStateReady();
    const user = authInstance.currentUser ?? (await auth.signInAnonymously(authInstance)).user;
    return { db, uid: user.uid };
  })().catch((error) => {
    session = null;
    throw error;
  });
  return session;
}

export function roomService(): Promise<RoomService> {
  pending ??= (async () => {
    const [{ db, uid }, { RoomService }] = await Promise.all([firebaseSession(), import("./service")]);
    return new RoomService(db, uid);
  })().catch((error) => {
    pending = null;
    throw error;
  });
  return pending;
}

/** Friends, friend-to-friend messages and Khoảnh khắc (all real people, Firebase RTDB). */
export function socialService(): Promise<SocialService> {
  social ??= (async () => {
    const [{ db, uid }, { SocialService }] = await Promise.all([firebaseSession(), import("./social")]);
    return new SocialService(db, uid);
  })().catch((error) => {
    social = null;
    throw error;
  });
  return social;
}
