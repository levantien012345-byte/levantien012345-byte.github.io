import type { Topic, Word } from "./types";
import { XU_UNLOCK } from "./unlock";
import { isReviewUnlocked } from "./review-unlock";
import { XU_PER_SENTENCE } from "./economy";

export const TIME_ZONE = "Asia/Ho_Chi_Minh";

export const XP = {
  knowWord: 8,
  quiz: 20,
  character: 12,
  speak: 10,
  daily: 30,
  dialogue: 20,
} as const;

export const LEVELS = [
  { level: 1, xp: 0, name: "Tân thủ" },
  { level: 2, xp: 40, name: "Làm quen" },
  { level: 3, xp: 100, name: "Chăm chỉ" },
  { level: 4, xp: 180, name: "Học viên" },
  { level: 5, xp: 280, name: "Tiến bộ" },
  { level: 6, xp: 400, name: "Tự tin" },
  { level: 7, xp: 560, name: "Khá giỏi" },
  { level: 8, xp: 760, name: "Vững vàng" },
  { level: 9, xp: 1000, name: "Thành thạo" },
  { level: 10, xp: 1300, name: "Tiểu Long" },
] as const;

export type Progress = {
  name: string;
  xp: number;
  streak: number;
  lastActiveDate: string | null;
  activeDates: string[];
  muted: boolean;
  welcomed: boolean;
  grants: Record<string, string>;
  words: Record<string, { known: boolean }>;
  chars: Record<string, { clears: number; bestMisses: number }>;
  speakingBest: Record<string, number>;
  lessons: Record<string, { score: number }>;
  dailies: string[];
  dialogues: string[];
  /** Seconds of study recorded per calendar day, used for the 30-minute goal. */
  studySeconds: Record<string, number>;
  xu: number;
  xuEarned: number;
  xuAds: number;
  xuShares: number;
  passed: Record<string, number>;
  adsOn: string;
  adsCount: number;
  sharesOn: string;
  sharesCount: number;
  level2Unlocked: boolean;
  /** Topics opened with xu (xu unlock mode). */
  topicsUnlocked: Record<string, true>;
  /** Levels opened with xu (xu unlock mode). Keys are the level numbers. */
  levelsUnlocked: Record<string, true>;
  avatar: string;
  halfXu: number;
  /** Set once old "finished" topics were copied into the 1.1 sentence-pass rule (see migrateUnlocks). */
  passRuleV2?: boolean;
  /** 1.3: set once saved progress went through the paid-topic migration (topics past the free part are no longer opened by having been started). */
  paidRuleV3?: boolean;
  /** Build 16: the part of xu earned by studying (Vocabulary points, sentence reads). Dropped when a topic is opened. */
  studyXu?: number;
  /** Build 16: topics whose Vocabulary points were already turned into xu (once per topic). */
  vocabXuClaimed?: Record<string, boolean>;
  /** v37: highest Vocabulary xu already paid for each topic, so a better replay pays only the difference. */
  vocabXuBest?: Record<string, number>;
  /** v37: "<slug>:<video|grammar|writing>" sections that already paid their +1 xu. */
  sectionXuClaimed?: Record<string, true>;
  /** v39: received flowers kept in the Gift Box (Ô quà tặng) until the learner exchanges them for xu. */
  flowers?: number;
  /** v39: recent received flower gifts shown in the Gift Box. */
  flowerLog?: Array<{ id: string; from: string; count: number; at: number }>;
};

export function emptyProgress(): Progress {
  return {
    name: "Tiên",
    xp: 0,
    streak: 0,
    lastActiveDate: null,
    activeDates: [],
    muted: false,
    welcomed: false,
    grants: {},
    words: {},
    chars: {},
    speakingBest: {},
    lessons: {},
    dailies: [],
    dialogues: [],
    studySeconds: {},
    xu: 0,
    xuEarned: 0,
    xuAds: 0,
    xuShares: 0,
    passed: {},
    adsOn: "",
    adsCount: 0,
    sharesOn: "",
    sharesCount: 0,
    level2Unlocked: false,
    topicsUnlocked: {},
    levelsUnlocked: {},
    avatar: "long",
    halfXu: 0,
    studyXu: 0,
    vocabXuClaimed: {},
    flowers: 0,
    flowerLog: [],
  };
}

export function dateKey(date = new Date(), timeZone = TIME_ZONE) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function shiftDateKey(key: string, days: number) {
  const [year, month, day] = key.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

export function greeting(name: string, date = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TIME_ZONE,
      hour: "numeric",
      hourCycle: "h23",
    }).format(date),
  );
  const hello = hour < 11 ? "Chào buổi sáng" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối";
  return `${hello}, ${name}`;
}

export function hashString(input: string) {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function mulberry32(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let next = Math.imul(value ^ (value >>> 15), value | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], rand: () => number) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rand() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

export function levelFor(xp: number) {
  let current: (typeof LEVELS)[number] = LEVELS[0];
  for (const level of LEVELS) {
    if (xp >= level.xp) current = level;
  }
  const next = LEVELS.find((level) => level.xp > xp) ?? null;
  const span = next ? next.xp - current.xp : 1;
  const into = xp - current.xp;
  return {
    ...current,
    next,
    into,
    span,
    ratio: next ? Math.min(1, into / span) : 1,
  };
}

export function isTopicUnlocked(topic: Pick<Topic, "free" | "group"> & { slug?: string }, premium: boolean, progress?: Progress) {
  if (XU_UNLOCK) return premium || topic.group === "daily" || topic.free || isReviewUnlocked(topic.slug) || Boolean(topic.slug && progress?.topicsUnlocked?.[topic.slug]);
  return premium || topic.free || topic.group === "daily";
}

export function dailyLesson(topics: Topic[], key: string) {
  const daily = topics.filter((topic) => topic.group === "daily");
  const topic = daily[hashString(key) % daily.length];
  const start = hashString(`${key}:tu`) % topic.words.length;
  const count = Math.min(6, topic.words.length);
  const words = Array.from({ length: count }, (_, index) => topic.words[(start + index) % topic.words.length]);
  return { date: key, topic, words };
}

export type QuizKind = "meaning" | "listen";

export type QuizQuestion = {
  id: string;
  kind: QuizKind;
  word: Word;
  options: { id: string; label: string }[];
  answerId: string;
};

export function buildQuiz(words: Word[], pool: Word[], seed: string, count = 6): QuizQuestion[] {
  const rand = mulberry32(hashString(seed));
  const picked = shuffle(words, rand).slice(0, Math.min(count, words.length));
  return picked.map((word, index) => {
    const kind: QuizKind = index % 3 === 2 ? "listen" : "meaning";
    const answerLabel = kind === "listen" ? word.hanzi : word.meaning;
    const distractors: Word[] = [];
    const nearby = shuffle(words, rand);
    const wider = shuffle(pool, rand);
    for (const item of [...nearby, ...wider]) {
      if (item.id === word.id) continue;
      const label = kind === "listen" ? item.hanzi : item.meaning;
      if (label === answerLabel) continue;
      if (distractors.some((choice) => choice.id === item.id)) continue;
      distractors.push(item);
      if (distractors.length === 3) break;
    }
    const options = shuffle([word, ...distractors], rand).map((item) => ({
      id: item.id,
      label: kind === "listen" ? item.hanzi : item.meaning,
    }));
    return {
      id: `${seed}:${word.id}:${kind}`,
      kind,
      word,
      options,
      answerId: word.id,
    };
  });
}

function withActivity(state: Progress, today: string): Progress {
  if (state.lastActiveDate === today) {
    if (state.activeDates.includes(today)) return state;
    return { ...state, activeDates: [...state.activeDates, today].slice(-90) };
  }
  const yesterday = shiftDateKey(today, -1);
  const streak = state.lastActiveDate === yesterday ? state.streak + 1 : 1;
  return {
    ...state,
    streak,
    lastActiveDate: today,
    activeDates: [...state.activeDates.filter((day) => day !== today), today].slice(-90),
  };
}

export function grant(state: Progress, today: string, id: string, amount: number, once: boolean) {
  const previous = state.grants[id];
  if (once && previous) return { state, gained: 0 };
  if (!once && previous === today) return { state, gained: 0 };
  const active = withActivity(state, today);
  return {
    gained: amount,
    state: {
      ...active,
      xp: active.xp + amount,
      grants: { ...active.grants, [id]: once ? "once" : today },
    },
  };
}

export function markWord(state: Progress, today: string, wordId: string, known: boolean) {
  const next: Progress = {
    ...state,
    words: { ...state.words, [wordId]: { known } },
  };
  if (!known) return { state: next, gained: 0 };
  return grant(next, today, `word:${wordId}`, XP.knowWord, true);
}

export function recordChar(state: Progress, today: string, char: string, misses: number) {
  const previous = state.chars[char];
  const next: Progress = {
    ...state,
    chars: {
      ...state.chars,
      [char]: {
        clears: (previous?.clears ?? 0) + 1,
        bestMisses: previous ? Math.min(previous.bestMisses, misses) : misses,
      },
    },
  };
  return grant(next, today, `char:${char}`, XP.character, true);
}

export function recordSpeak(state: Progress, today: string, itemId: string, score: number) {
  const next: Progress = {
    ...state,
    speakingBest: {
      ...state.speakingBest,
      [itemId]: Math.max(state.speakingBest[itemId] ?? 0, score),
    },
  };
  if (score < 60) return { state: next, gained: 0 };
  return grant(next, today, `speak:${itemId}`, XP.speak, false);
}

export function completeQuiz(state: Progress, today: string, slug: string, score: number) {
  const previous = state.lessons[slug];
  const next: Progress = {
    ...state,
    lessons: {
      ...state.lessons,
      [slug]: { score: Math.max(previous?.score ?? 0, score) },
    },
  };
  return grant(next, today, `quiz:${slug}`, XP.quiz, false);
}

export function completeDaily(state: Progress, today: string, score: number) {
  if (state.dailies.includes(today)) return { state, gained: 0 };
  const next: Progress = {
    ...state,
    dailies: [...state.dailies, today],
    lessons: { ...state.lessons, [`daily:${today}`]: { score } },
  };
  return grant(next, today, `daily:${today}`, XP.daily, true);
}

export function completeDialogue(state: Progress, today: string, slug: string) {
  if (state.dialogues.includes(slug)) return { state, gained: 0 };
  const next: Progress = { ...state, dialogues: [...state.dialogues, slug] };
  return grant(next, today, `dialogue:${slug}`, XP.dialogue, true);
}

export function knownInTopic(state: Progress, topic: Topic) {
  return topic.words.filter((word) => state.words[word.id]?.known).length;
}

export function isTopicComplete(state: Progress, topic: { slug: string; words: { id: string }[] }) {
  if (state.lessons[topic.slug]) return true;
  const known = topic.words.filter((word) => state.words[word.id]?.known).length;
  return topic.words.length > 0 && known >= topic.words.length;
}

export const DAILY_GOAL_MINUTES = 30;

export function studyMinutesToday(state: Progress, today: string) {
  return Math.floor((state.studySeconds[today] ?? 0) / 60);
}

export function studyMinutesTotal(state: Progress) {
  const seconds = Object.values(state.studySeconds).reduce((sum, value) => sum + value, 0);
  return Math.floor(seconds / 60);
}

export function wordsLearned(state: Progress) {
  return Object.entries(state.passed).filter(([id, score]) => /-w\d+$/.test(id) && score >= 40).length;
}

export function wordsLearnedInLevel(state: Progress, level: number) {
  const prefix = `l${level}-`;
  return Object.entries(state.passed).filter(([id, score]) => {
    if (score < 40 || !id.startsWith(prefix) || !/-w\d+$/.test(id)) return false;
    const lesson = id.slice(prefix.length).split("-")[0];
    return lesson !== "00";
  }).length;
}

export function addStudySeconds(state: Progress, today: string, seconds: number) {
  const current = state.studySeconds[today] ?? 0;
  return {
    ...state,
    studySeconds: { ...state.studySeconds, [today]: current + seconds },
  };
}

export function capXu(state: Progress, maxFree: number, premium: boolean) {
  if (XU_UNLOCK || premium || state.xu <= maxFree) return state;
  return { ...state, xu: maxFree, studyXu: Math.min(maxFree, Math.max(0, state.studyXu ?? 0)) };
}

/**
 * Records a sentence read. `pay` is true the first time the sentence is read correctly in the current run
 * through the sentence cards: that read earns XU_PER_SENTENCE (1 xu). Other reads only keep the best score.
 */
export function awardSentence(state: Progress, sentenceId: string, score: number, pay = true) {
  const previous = state.passed[sentenceId] ?? 0;
  const passed = { ...state.passed, [sentenceId]: Math.max(previous, score) };
  if (score < 40 || !pay) return { state: { ...state, passed }, coin: 0 };
  const study = Math.min(Math.max(0, state.xu), Math.max(0, state.studyXu ?? 0));
  return { state: { ...state, passed, xu: state.xu + XU_PER_SENTENCE, xuEarned: state.xuEarned + XU_PER_SENTENCE, studyXu: study + XU_PER_SENTENCE }, coin: XU_PER_SENTENCE };
}

/** Marks a topic passed: one run of its sentence cards read every sentence correctly. */
export function passTopic(state: Progress, today: string, slug: string) {
  const next: Progress = { ...state, lessons: { ...state.lessons, [`cau:${slug}`]: { score: 100 } } };
  return grant(next, today, `cau:${slug}`, XP.quiz, false);
}

export function awardWord(state: Progress, wordId: string, score: number) {
  const previous = state.passed[wordId] ?? 0;
  return { state: { ...state, passed: { ...state.passed, [wordId]: Math.max(previous, score) } }, coin: 0 };
}

export function recentDays(today: string, active: string[], count = 7, locale = "vi") {
  return Array.from({ length: count }, (_, index) => {
    const key = shiftDateKey(today, index - (count - 1));
    const label = new Intl.DateTimeFormat(locale, {
      weekday: "narrow",
      timeZone: "UTC",
    }).format(new Date(`${key}T12:00:00Z`));
    return { key, label, active: active.includes(key) };
  });
}

export function normalizeAnswer(input: string) {
  return input.normalize("NFKC").replace(/[\s\p{P}\p{S}]/gu, "").toLowerCase();
}

export function scoreUtterance(target: string, heard: string) {
  const expected = normalizeAnswer(target);
  const actual = normalizeAnswer(heard);
  if (!expected || !actual) return 0;
  if (expected === actual) return 100;
  const shared = lcsLength(expected, actual);
  const recall = shared / expected.length;
  const precision = shared / actual.length;
  return Math.max(0, Math.min(100, Math.round(100 * (recall * 0.75 + precision * 0.25))));
}

function lcsLength(left: string, right: string) {
  const rows = Array.from({ length: left.length + 1 }, () => new Array<number>(right.length + 1).fill(0));
  for (let i = 1; i <= left.length; i += 1) {
    for (let j = 1; j <= right.length; j += 1) {
      rows[i][j] = left[i - 1] === right[j - 1] ? rows[i - 1][j - 1] + 1 : Math.max(rows[i - 1][j], rows[i][j - 1]);
    }
  }
  return rows[left.length][right.length];
}

export const SELF_SCORES = [
  { id: "good", label: "Rất giống", score: 92 },
  { id: "ok", label: "Tạm được", score: 70 },
  { id: "again", label: "Cần nói lại", score: 40 },
] as const;

export function isHan(char: string) {
  return /\p{Script=Han}/u.test(char);
}
