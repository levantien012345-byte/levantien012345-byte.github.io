"use client";

/** Loads Firebase only when a room or social screen needs it, signs in anonymously, and shares one RoomService / SocialService. */
import type { Auth } from "firebase/auth";
import type { Database } from "firebase/database";
import { FIREBASE_CONFIG, FIREBASE_EMULATOR_HOST } from "./config";
import type { RoomService } from "./service";
import type { SocialService } from "./social";

let session: Promise<{ auth: Auth; db: Database; uid: string }> | null = null;
let pending: Promise<RoomService> | null = null;
let social: Promise<SocialService> | null = null;

/** Reset cached Firebase service singletons (e.g. after switching accounts, signing out, or deleting account). */
export function resetFirebaseSession() {
  session = null;
  pending = null;
  social = null;
}

/** One Firebase app, one user per device (anonymous until linked/signed in), shared by rooms, social, and cloud backup. */
export function firebaseAuthAndDb(): Promise<{ auth: Auth; db: Database; uid: string }> {
  session ??= (async () => {
    if (!FIREBASE_CONFIG) throw new Error("rooms-not-configured");
    const [{ initializeApp, getApps }, authMod, database] = await Promise.all([
      import("firebase/app"),
      import("firebase/auth"),
      import("firebase/database"),
    ]);
    const app = getApps()[0] ?? initializeApp(FIREBASE_CONFIG);
    // initializeAuth with IndexedDB persistence: getAuth() can hang inside the iOS app web view (no popup/redirect support needed).
    let authInstance: Auth;
    try {
      authInstance = authMod.initializeAuth(app, { persistence: [authMod.indexedDBLocalPersistence, authMod.browserLocalPersistence, authMod.inMemoryPersistence] });
    } catch {
      authInstance = authMod.getAuth(app);
    }
    const db = database.getDatabase(app, FIREBASE_CONFIG.databaseURL);
    if (FIREBASE_EMULATOR_HOST) {
      try {
        authMod.connectAuthEmulator(authInstance, `http://${FIREBASE_EMULATOR_HOST}:9099`, { disableWarnings: true });
        database.connectDatabaseEmulator(db, FIREBASE_EMULATOR_HOST, 9000);
      } catch {
        // already connected
      }
    }
    await authInstance.authStateReady();
    const user = authInstance.currentUser ?? (await authMod.signInAnonymously(authInstance)).user;
    return { auth: authInstance, db, uid: user.uid };
  })().catch((error) => {
    session = null;
    throw error;
  });
  return session;
}

export async function firebaseSession(): Promise<{ db: Database; uid: string }> {
  const { db, uid } = await firebaseAuthAndDb();
  return { db, uid };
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
