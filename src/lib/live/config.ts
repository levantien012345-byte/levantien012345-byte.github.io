/**
 * Real-person chat rooms (1.3). Everything the rooms need from outside comes from here.
 *
 * Firebase web config: set NEXT_PUBLIC_FIREBASE_CONFIG to the JSON object Firebase shows for the web app
 * ({"apiKey":"…","authDomain":"…","databaseURL":"https://…firebasedatabase.app","projectId":"…","appId":"…"}),
 * or fill FIREBASE_CONFIG_FILE below. Web config values are public by design; the security rules protect the data.
 * Local tests: NEXT_PUBLIC_FIREBASE_EMULATOR=127.0.0.1 points auth (9099) and the database (9000) at the emulators.
 */
export type FirebaseWebConfig = {
  apiKey: string;
  authDomain?: string;
  databaseURL: string;
  projectId: string;
  appId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
};

/** Paste the Firebase web app config here (or use NEXT_PUBLIC_FIREBASE_CONFIG). Empty = rooms show "not connected yet". */
const FIREBASE_CONFIG_FILE: FirebaseWebConfig | null = null;

function parseConfig(raw: string | undefined): FirebaseWebConfig | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<FirebaseWebConfig>;
    if (value && typeof value.apiKey === "string" && typeof value.databaseURL === "string" && typeof value.projectId === "string") return value as FirebaseWebConfig;
  } catch {
    // fall through
  }
  return null;
}

export const FIREBASE_EMULATOR_HOST = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR || "";

export const FIREBASE_CONFIG: FirebaseWebConfig | null =
  parseConfig(process.env.NEXT_PUBLIC_FIREBASE_CONFIG) ??
  FIREBASE_CONFIG_FILE ??
  (FIREBASE_EMULATOR_HOST
    ? { apiKey: "demo-key", projectId: "demo-sayhi", databaseURL: `http://${FIREBASE_EMULATOR_HOST}:9000?ns=demo-sayhi-default-rtdb` }
    : null);

/** False until the Firebase project exists: the Trò chuyện rooms then say they are not open yet instead of failing. */
export const LIVE_ROOMS_READY = FIREBASE_CONFIG !== null;

/** Only learners who finished level 3 may enter rooms. Off by default; NEXT_PUBLIC_ROOMS_LEVEL_GATE=true turns it on. */
export const ROOMS_LEVEL_GATE = process.env.NEXT_PUBLIC_ROOMS_LEVEL_GATE === "true";
export const ROOMS_GATE_LEVEL = 3;

export const ROOM_MINUTES = 10;
export const ROOM_MS = ROOM_MINUTES * 60_000;
export const EXTEND_MS = 10 * 60_000;
/** Random match: 4 people. A waiting room may start early with 2+ people after this long. */
export const MATCH_SIZE = 4;
export const MATCH_EARLY_START_MS = 45_000;
/** Rooms made by a room-owner pack holder. */
export const OWNER_ROOM_SIZE = 10;
/** Topic rooms anyone can open, paid with xu. */
export const TOPIC_ROOM_SIZE = 4;
export const TOPIC_ROOM_XU = 4;
/** A flower gift gives its receiver this many xu. */
export const FLOWER_XU = 4;
export const MESSAGE_MAX = 200;
export const NAME_MAX = 20;

/** Free public STUN only (no paid TURN): voice may fail behind strict NAT; text chat always works. */
export const ICE_SERVERS: RTCIceServer[] = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
  { urls: "stun:stun.cloudflare.com:3478" },
];
