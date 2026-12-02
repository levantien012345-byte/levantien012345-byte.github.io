"use client";

import { useSyncExternalStore } from "react";
import { CHAT_TOPICS, customScript, partnersFor, type ChatLine, type ChatPartner } from "./chat-script";

export type ChatPerson = ChatPartner & { rank: number };

export type ChatRoom = {
  id: string;
  hanzi: string;
  pinyin: string;
  vi: string;
  th: string;
  count: number;
  people: ChatPerson[];
  lines: ChatLine[];
  hints: ChatLine[];
  mine?: boolean;
};

const KEY = "tieulong.chat-rooms.v1";
const EVENT = "tieulong-chat-rooms";

function fromTopic(index: number): ChatRoom {
  const topic = CHAT_TOPICS[index];
  const people = partnersFor(index).map((partner, seat) => ({ ...partner, rank: seat + 1 }));
  return {
    id: topic.id,
    hanzi: topic.hanzi,
    pinyin: topic.pinyin,
    vi: topic.vi,
    th: topic.th,
    count: people.length,
    people,
    lines: topic.lines,
    hints: topic.hints,
  };
}

const SEEDED = CHAT_TOPICS.map((_, index) => fromTopic(index));

let cache: { raw: string | null; value: ChatRoom[] } = { raw: null, value: SEEDED };

function read(): ChatRoom[] {
  const raw = localStorage.getItem(KEY);
  if (cache.raw === raw && raw !== null) return cache.value;
  if (!raw) {
    cache = { raw: "", value: SEEDED };
    return SEEDED;
  }
  try {
    const extra = JSON.parse(raw) as ChatRoom[];
    const value = [...extra.filter((room) => room.mine && room.lines?.length), ...SEEDED];
    cache = { raw, value };
    return value;
  } catch {
    cache = { raw, value: SEEDED };
    return SEEDED;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

export function useChatRooms() {
  const rooms = useSyncExternalStore(subscribe, read, () => SEEDED);
  return {
    rooms,
    create(topic: string) {
      const trimmed = topic.trim();
      if (!trimmed) return null;
      const script = customScript(trimmed);
      const hasHan = /\p{Script=Han}/u.test(trimmed);
      const people = partnersFor(rooms.length).map((partner, seat) => ({ ...partner, rank: seat + 1 }));
      const room: ChatRoom = {
        id: `mine-${Date.now()}`,
        hanzi: hasHan ? trimmed : "我们来聊聊这个话题吧。",
        pinyin: hasHan ? "" : "Wǒmen lái liáoliao zhège huàtí ba.",
        vi: trimmed,
        th: trimmed,
        count: 1,
        people,
        lines: script.lines,
        hints: script.hints,
        mine: true,
      };
      const current = read().filter((item) => item.mine);
      localStorage.setItem(KEY, JSON.stringify([room, ...current]));
      cache = { raw: null, value: SEEDED };
      window.dispatchEvent(new Event(EVENT));
      return room.id;
    },
  };
}

export function roomById(rooms: ChatRoom[], id: string) {
  return rooms.find((room) => room.id === id) ?? null;
}
