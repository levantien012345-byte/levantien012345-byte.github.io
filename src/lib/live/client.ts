"use client";

/** Loads Firebase only when a room screen needs it, signs in anonymously, and shares one RoomService. */
import { FIREBASE_CONFIG, FIREBASE_EMULATOR_HOST } from "./config";
import type { RoomService } from "./service";

let pending: Promise<RoomService> | null = null;

export function roomService(): Promise<RoomService> {
  pending ??= (async () => {
    if (!FIREBASE_CONFIG) throw new Error("rooms-not-configured");
    const [{ initializeApp, getApps }, auth, database, { RoomService }] = await Promise.all([
      import("firebase/app"),
      import("firebase/auth"),
      import("firebase/database"),
      import("./service"),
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
    return new RoomService(db, user.uid);
  })().catch((error) => {
    pending = null;
    throw error;
  });
  return pending;
}
