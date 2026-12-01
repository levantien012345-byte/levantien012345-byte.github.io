"use client";

import { useCallback, useState } from "react";

const KEY = "tieulong.intro-run.v1";

export type IntroRead = {
  tries: number;
  reviewTries: number;
  score: number | null;
  passed: boolean;
  flagged: boolean;
  reviewPassed: boolean;
  finalMiss: boolean;
  great: boolean;
  percentile: number | null;
  block?: "unsupported" | "denied" | null;
};

export type IntroRun = {
  lessonId: string;
  cursor: number;
  queue: number[];
  showPinyin: boolean;
  showMeaning: boolean;
  sheet: { ok: boolean; answer: string } | null;
  picked: string | null;
  matched: string[];
  leftPick: string | null;
  note: string;
  weak: string[];
  hint: string;
  scroll: number;
  drills: Record<string, unknown>;
  reads: Record<string, IntroRead>;
  phase: "learn" | "review" | "summary" | "practice";
  reviewCursor: number;
  practiceCursor: number;
  rewarded: boolean;
};

let live: IntroRun | null = null;

function empty(lessonId: string): IntroRun {
  return {
    lessonId,
    cursor: 0,
    queue: [],
    showPinyin: true,
    showMeaning: true,
    sheet: null,
    picked: null,
    matched: [],
    leftPick: null,
    note: "",
    weak: [],
    hint: "",
    scroll: 0,
    drills: {},
    reads: {},
    phase: "learn",
    reviewCursor: 0,
    practiceCursor: 0,
    rewarded: false,
  };
}

export function loadIntroRun(): IntroRun | null {
  if (live) return live;
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    live = JSON.parse(raw) as IntroRun;
    return live;
  } catch {
    return null;
  }
}

export function publishIntroRun(patch: Partial<IntroRun> & { lessonId: string }) {
  const prev = loadIntroRun();
  const sameLesson = prev?.lessonId === patch.lessonId;
  const next: IntroRun = {
    ...empty(patch.lessonId),
    ...(sameLesson ? prev : null),
    ...patch,
    drills: sameLesson && prev ? prev.drills : {},
  };
  live = next;
  sessionStorage.setItem(KEY, JSON.stringify(next));
}

export function writeIntroDrill(key: string, value: unknown) {
  const prev = loadIntroRun();
  if (!prev) return;
  prev.drills = { ...prev.drills, [key]: value };
  live = prev;
  sessionStorage.setItem(KEY, JSON.stringify(prev));
}

export function clearIntroRun() {
  live = null;
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(KEY);
}

export function flushIntroScroll() {
  const prev = loadIntroRun();
  if (!prev || typeof window === "undefined") return;
  prev.scroll = window.scrollY;
  live = prev;
  sessionStorage.setItem(KEY, JSON.stringify(prev));
}

const RETURN_KEY = "tieulong.intro-return.v1";

export function setIntroReturn(href: string) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(RETURN_KEY, href);
}

export function introLessonHref() {
  if (typeof window !== "undefined") {
    const saved = sessionStorage.getItem(RETURN_KEY);
    if (saved) return saved;
  }
  const step = loadIntroRun()?.cursor ?? 0;
  return `/doc/?id=l1-00&phan=1&buoc=${step}`;
}

export function useIntroDrill<T>(key: string | null, initial: T) {
  const [value, setValue] = useState<T>(() => {
    if (!key) return initial;
    const saved = loadIntroRun()?.drills[key];
    return saved === undefined ? initial : (saved as T);
  });
  const set = useCallback((update: T | ((prev: T) => T)) => {
    setValue((prev) => {
      const next = typeof update === "function" ? (update as (value: T) => T)(prev) : update;
      if (key) writeIntroDrill(key, next);
      return next;
    });
  }, [key]);
  return [value, set] as const;
}
