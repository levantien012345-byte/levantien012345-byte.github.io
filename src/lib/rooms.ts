import type { Dialogue, Topic } from "./types";
import type { KeyValueStore } from "./purchase";

export type RoomParticipant = {
  id: string;
  name: string;
  kind: "learner" | "partner";
  local: boolean;
};

export type RoomLine = {
  id: string;
  speaker: "partner" | "learner";
  hanzi: string;
  pinyin: string;
  meaning: string;
  score: number | null;
};

export type RoomSnapshot = {
  code: string;
  lessonSlug: string;
  lessonTitle: string;
  scene: string;
  participants: RoomParticipant[];
  lines: RoomLine[];
  turn: number;
  status: "practice" | "done";
  transport: "local" | "realtime";
};

export type CreateRoomInput = {
  learnerName: string;
  topic: Topic;
};

/**
 * Speaking rooms go through this seam.
 * LocalRoomTransport keeps the room on one phone and adds Tiểu Long as the partner.
 * RealtimeRoomTransport speaks a small JSON protocol over WebSocket when
 * NEXT_PUBLIC_ROOM_SERVER_URL is set. The screen does not care which one it has.
 */
export interface RoomTransport {
  readonly kind: "local" | "realtime";
  list(): Promise<RoomSnapshot[]>;
  create(input: CreateRoomInput): Promise<RoomSnapshot>;
  join(code: string, learnerName: string): Promise<RoomSnapshot>;
  scoreLine(code: string, lineId: string, score: number): Promise<RoomSnapshot>;
  advance(code: string): Promise<RoomSnapshot>;
  leave(code: string): Promise<void>;
  subscribe(code: string, onChange: (room: RoomSnapshot | null) => void): () => void;
}

export const ROOM_KEY = "tieulong.rooms.v1";
const emptyRoomList: RoomSnapshot[] = [];
let roomListCache: { raw: string | null; value: RoomSnapshot[] } = { raw: null, value: emptyRoomList };

export function subscribeRooms(onChange: () => void) {
  const listener = () => onChange();
  window.addEventListener("tieulong-rooms", listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener("tieulong-rooms", listener);
    window.removeEventListener("storage", listener);
  };
}

export function readRoomList() {
  const raw = localStorage.getItem(ROOM_KEY);
  if (roomListCache.raw === raw) return roomListCache.value;
  try {
    const value = raw ? (Object.values(JSON.parse(raw) as Record<string, RoomSnapshot>) as RoomSnapshot[]) : emptyRoomList;
    roomListCache = { raw, value };
    return value;
  } catch {
    roomListCache = { raw, value: emptyRoomList };
    return emptyRoomList;
  }
}

export function emptyRooms() {
  return emptyRoomList;
}

type ClientMessage =
  | { type: "create"; learnerName: string; lessonSlug: string; lessonTitle: string; scene: string; lines: RoomLine[] }
  | { type: "join"; code: string; learnerName: string }
  | { type: "score"; code: string; lineId: string; score: number }
  | { type: "advance"; code: string }
  | { type: "leave"; code: string }
  | { type: "subscribe"; code: string };

type ServerMessage =
  | { type: "state"; room: RoomSnapshot }
  | { type: "gone" }
  | { type: "error"; message: string };

export class LocalRoomTransport implements RoomTransport {
  readonly kind = "local" as const;

  constructor(private readonly store: KeyValueStore) {}

  async list() {
    return Object.values(readRooms(this.store));
  }

  async create(input: CreateRoomInput) {
    const rooms = readRooms(this.store);
    const code = freshCode(rooms);
    const room: RoomSnapshot = {
      code,
      lessonSlug: input.topic.slug,
      lessonTitle: input.topic.dialogue.title,
      scene: input.topic.dialogue.scene,
      participants: [
        { id: "local", name: input.learnerName, kind: "learner", local: true },
        { id: "mascot", name: "Tiểu Long", kind: "partner", local: false },
      ],
      lines: linesFromDialogue(input.topic.dialogue),
      turn: 0,
      status: "practice",
      transport: "local",
    };
    rooms[code] = room;
    writeRooms(this.store, rooms);
    return room;
  }

  async join(code: string, learnerName: string) {
    const rooms = readRooms(this.store);
    const room = rooms[code.trim().toUpperCase()];
    if (!room) {
      throw new Error("Chưa có phòng này trên máy. Khi có máy chủ, cùng một mã sẽ nối nhiều điện thoại.");
    }
    const learner = room.participants.find((person) => person.local);
    if (learner) learner.name = learnerName || learner.name;
    rooms[room.code] = room;
    writeRooms(this.store, rooms);
    return room;
  }

  async scoreLine(code: string, lineId: string, score: number) {
    return this.update(code, (room) => {
      const line = room.lines.find((item) => item.id === lineId);
      if (line) line.score = score;
      return room;
    });
  }

  async advance(code: string) {
    return this.update(code, (room) => {
      const turn = Math.min(room.lines.length, room.turn + 1);
      return { ...room, turn, status: turn >= room.lines.length ? "done" : "practice" };
    });
  }

  async leave(code: string) {
    const rooms = readRooms(this.store);
    delete rooms[code];
    writeRooms(this.store, rooms);
  }

  subscribe(code: string, onChange: (room: RoomSnapshot | null) => void) {
    const emit = () => onChange(readRooms(this.store)[code] ?? null);
    const onStorage = (event: Event) => {
      if (event instanceof StorageEvent && event.key && event.key !== ROOM_KEY) return;
      emit();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("tieulong-rooms", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("tieulong-rooms", onStorage);
    };
  }

  private update(code: string, change: (room: RoomSnapshot) => RoomSnapshot) {
    const rooms = readRooms(this.store);
    const current = rooms[code];
    if (!current) throw new Error("Phòng đã đóng.");
    const next = change(current);
    rooms[code] = next;
    writeRooms(this.store, rooms);
    return Promise.resolve(next);
  }
}

export class RealtimeRoomTransport implements RoomTransport {
  readonly kind = "realtime" as const;

  constructor(private readonly url: string) {}

  list() {
    return Promise.resolve([]);
  }

  create(input: CreateRoomInput) {
    return this.rpc({
      type: "create",
      learnerName: input.learnerName,
      lessonSlug: input.topic.slug,
      lessonTitle: input.topic.dialogue.title,
      scene: input.topic.dialogue.scene,
      lines: linesFromDialogue(input.topic.dialogue),
    });
  }

  join(code: string, learnerName: string) {
    return this.rpc({ type: "join", code: code.trim().toUpperCase(), learnerName });
  }

  scoreLine(code: string, lineId: string, score: number) {
    return this.rpc({ type: "score", code, lineId, score });
  }

  advance(code: string) {
    return this.rpc({ type: "advance", code });
  }

  async leave(code: string) {
    await this.rpc({ type: "leave", code });
  }

  subscribe(code: string, onChange: (room: RoomSnapshot | null) => void) {
    const socket = new WebSocket(this.url);
    socket.addEventListener("open", () => {
      socket.send(JSON.stringify({ type: "subscribe", code } satisfies ClientMessage));
    });
    socket.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data)) as ServerMessage;
      if (message.type === "state") onChange({ ...message.room, transport: "realtime" });
      if (message.type === "gone") onChange(null);
    });
    return () => socket.close();
  }

  private rpc(message: ClientMessage) {
    return new Promise<RoomSnapshot>((resolve, reject) => {
      const socket = new WebSocket(this.url);
      const timer = window.setTimeout(() => {
        socket.close();
        reject(new Error("Không kết nối được phòng."));
      }, 8000);
      socket.addEventListener("message", (event) => {
        const data = JSON.parse(String(event.data)) as ServerMessage;
        window.clearTimeout(timer);
        socket.close();
        if (data.type === "state") resolve({ ...data.room, transport: "realtime" });
        else if (data.type === "error") reject(new Error(data.message));
        else reject(new Error("Phòng không trả về trạng thái."));
      });
      socket.addEventListener("error", () => {
        window.clearTimeout(timer);
        reject(new Error("Không kết nối được phòng."));
      });
      socket.addEventListener("open", () => socket.send(JSON.stringify(message)));
    });
  }
}

export function createRoomTransport(store: KeyValueStore): RoomTransport {
  const url = process.env.NEXT_PUBLIC_ROOM_SERVER_URL;
  if (url) return new RealtimeRoomTransport(url);
  return new LocalRoomTransport(store);
}

function linesFromDialogue(dialogue: Dialogue): RoomLine[] {
  return dialogue.lines.map((line) => ({
    id: line.id,
    speaker: line.speaker,
    hanzi: line.hanzi,
    pinyin: line.pinyin,
    meaning: line.meaning,
    score: null,
  }));
}

function readRooms(store: KeyValueStore) {
  const raw = store.get(ROOM_KEY);
  if (!raw) return {} as Record<string, RoomSnapshot>;
  try {
    return JSON.parse(raw) as Record<string, RoomSnapshot>;
  } catch {
    return {};
  }
}

function writeRooms(store: KeyValueStore, rooms: Record<string, RoomSnapshot>) {
  store.set(ROOM_KEY, JSON.stringify(rooms));
  if (typeof window !== "undefined") window.dispatchEvent(new Event("tieulong-rooms"));
}

function freshCode(rooms: Record<string, RoomSnapshot>) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 20; attempt += 1) {
    let code = "";
    for (let index = 0; index < 6; index += 1) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    if (!rooms[code]) return code;
  }
  return `L${Date.now().toString(36).slice(-5).toUpperCase()}`;
}
