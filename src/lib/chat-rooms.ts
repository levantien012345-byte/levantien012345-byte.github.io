"use client";

import { useSyncExternalStore } from "react";

export type ChatPerson = { name: string; flag: string; rank: number; avatar: string; speaking?: boolean };

export type ChatRoom = {
  id: string;
  hanzi: string;
  pinyin: string;
  vi: string;
  th: string;
  hostFlag: string;
  count: number;
  people: ChatPerson[];
  mine?: boolean;
};

export const ONLINE_PEOPLE: ChatPerson[] = [
  { name: "Lan", flag: "🇻🇳", rank: 3, avatar: "🌸" },
  { name: "Mai", flag: "🇹🇭", rank: 2, avatar: "🪷" },
  { name: "Chen", flag: "🇨🇳", rank: 5, avatar: "🐲" },
  { name: "Aya", flag: "🇯🇵", rank: 1, avatar: "🍵" },
  { name: "Min", flag: "🇰🇷", rank: 4, avatar: "🌙" },
  { name: "Noah", flag: "🇺🇸", rank: 2, avatar: "🧢" },
  { name: "Linh", flag: "🇻🇳", rank: 6, avatar: "🏮" },
  { name: "Niran", flag: "🇹🇭", rank: 3, avatar: "🐘" },
];

export const ONLINE_COUNT = 128;

const SEED: ChatRoom[] = [
  {
    id: "cuoi-tuan",
    hanzi: "你周末通常做什么？",
    pinyin: "Nǐ zhōumò tōngcháng zuò shénme?",
    vi: "Cuối tuần bạn thường làm gì?",
    th: "วันหยุดสุดสัปดาห์คุณมักทำอะไร?",
    hostFlag: "🇻🇳",
    count: 3,
    people: [ONLINE_PEOPLE[0], ONLINE_PEOPLE[2], ONLINE_PEOPLE[4]],
  },
  {
    id: "cong-viec",
    hanzi: "你喜欢什么样的工作？",
    pinyin: "Nǐ xǐhuan shénme yàng de gōngzuò?",
    vi: "Bạn thích công việc như thế nào?",
    th: "คุณชอบงานแบบไหน?",
    hostFlag: "🇨🇳",
    count: 2,
    people: [ONLINE_PEOPLE[2], ONLINE_PEOPLE[6]],
  },
  {
    id: "phim",
    hanzi: "最近看了什么电影？",
    pinyin: "Zuìjìn kàn le shénme diànyǐng?",
    vi: "Gần đây bạn xem phim gì?",
    th: "ช่วงนี้คุณดูหนังเรื่องอะไร?",
    hostFlag: "🇹🇭",
    count: 4,
    people: [ONLINE_PEOPLE[1], ONLINE_PEOPLE[3], ONLINE_PEOPLE[5], ONLINE_PEOPLE[7]],
  },
  {
    id: "hoc",
    hanzi: "你怎么学中文？",
    pinyin: "Nǐ zěnme xué Zhōngwén?",
    vi: "Bạn học tiếng Trung bằng cách nào?",
    th: "คุณเรียนภาษาจีนอย่างไร?",
    hostFlag: "🇯🇵",
    count: 1,
    people: [ONLINE_PEOPLE[3]],
  },
  {
    id: "du-lich",
    hanzi: "你理想的旅行是什么样？",
    pinyin: "Nǐ lǐxiǎng de lǚxíng shì shénme yàng?",
    vi: "Chuyến đi lý tưởng của bạn trông thế nào?",
    th: "การเดินทางในอุดมคติของคุณเป็นแบบไหน?",
    hostFlag: "🇰🇷",
    count: 2,
    people: [ONLINE_PEOPLE[4], ONLINE_PEOPLE[0]],
  },
];

const KEY = "tieulong.chat-rooms.v1";
const EVENT = "tieulong-chat-rooms";

let cache: { raw: string | null; value: ChatRoom[] } = { raw: null, value: SEED };

function read(): ChatRoom[] {
  const raw = localStorage.getItem(KEY);
  if (cache.raw === raw && raw !== null) return cache.value;
  if (!raw) {
    cache = { raw: "", value: SEED };
    return SEED;
  }
  try {
    const extra = JSON.parse(raw) as ChatRoom[];
    const value = [...extra.filter((room) => room.mine), ...SEED];
    cache = { raw, value };
    return value;
  } catch {
    cache = { raw, value: SEED };
    return SEED;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

export function useChatRooms() {
  const rooms = useSyncExternalStore(subscribe, read, () => SEED);
  return {
    rooms,
    create(topic: string) {
      const trimmed = topic.trim();
      if (!trimmed) return null;
      const hasHan = /\p{Script=Han}/u.test(trimmed);
      const room: ChatRoom = {
        id: `mine-${Date.now()}`,
        hanzi: hasHan ? trimmed : "我们来聊聊这个话题吧。",
        pinyin: hasHan ? "" : "Wǒmen lái liáoliao zhège huàtí ba.",
        vi: trimmed,
        th: trimmed,
        hostFlag: "🇻🇳",
        count: 1,
        people: [],
        mine: true,
      };
      const current = read().filter((item) => item.mine);
      localStorage.setItem(KEY, JSON.stringify([room, ...current]));
      cache = { raw: null, value: SEED };
      window.dispatchEvent(new Event(EVENT));
      return room.id;
    },
  };
}

export function roomById(rooms: ChatRoom[], id: string) {
  return rooms.find((room) => room.id === id) ?? null;
}
