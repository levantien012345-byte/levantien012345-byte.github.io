"use client";

import { useSyncExternalStore } from "react";
import type { Gloss } from "@/i18n";
import { lessonMeta } from "./course";

export type RecycleTag = { hanzi: string; code: string };
export type CourseLine = { id: string; hanzi: string; pinyin: string; meaning: Gloss; recycle?: RecycleTag[]; image?: string };
export type CourseWord = CourseLine & { pos: string; image?: string; examples?: CourseLine[] };
export type CoursePart = { words: CourseWord[]; sentences: CourseLine[] };
export type CourseLesson = {
  id: string;
  level: number;
  index: number;
  title: string;
  titles: Gloss;
  icon: string;
  parts: CoursePart[];
  grammar: { title: Gloss; pattern: string; explain: Gloss; examples: CourseLine[] };
  reading: { title: Gloss; hanzi: string; pinyin: string; meaning: Gloss };
};

type Pack = { status: "loading" } | { status: "ready"; lessons: CourseLesson[] } | { status: "error" };
type LessonView =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "unready" }
  | { status: "missing" }
  | { status: "error" }
  | { status: "ready"; lesson: CourseLesson };

const EMPTY: Pack = { status: "loading" };
const packs = new Map<number, Pack>();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeLevels(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function levelSnapshot(level: number): Pack {
  if (level < 1) return EMPTY;
  const hit = packs.get(level);
  if (hit) return hit;
  const loading: Pack = { status: "loading" };
  packs.set(level, loading);
  void fetch(`/course/level-${level}.json`)
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.json() as Promise<{ lessons: CourseLesson[] }>;
    })
    .then((data) => {
      packs.set(level, { status: "ready", lessons: data.lessons });
      emit();
    })
    .catch(() => {
      packs.set(level, { status: "error" });
      emit();
    });
  return loading;
}

export function levelOfId(id: string) {
  const match = /^l(\d+)-/.exec(id);
  return match ? Number(match[1]) : 0;
}

export function useLesson(id: string | null): LessonView {
  const level = id ? levelOfId(id) : 0;
  const meta = id ? lessonMeta(id) : null;
  const pack = useSyncExternalStore(subscribeLevels, () => (meta?.ready ? levelSnapshot(level) : EMPTY), () => EMPTY);
  if (!id) return { status: "idle" };
  if (!meta) return { status: "missing" };
  if (!meta.ready) return { status: "unready" };
  if (pack.status === "loading") return { status: "loading" };
  if (pack.status === "error") return { status: "error" };
  const lesson = pack.lessons.find((item) => item.id === id);
  return lesson ? { status: "ready", lesson } : { status: "missing" };
}

export function useLevel(level: number): Pack {
  return useSyncExternalStore(subscribeLevels, () => levelSnapshot(level), () => EMPTY);
}
