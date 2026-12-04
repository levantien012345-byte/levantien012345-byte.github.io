import type { StreakState } from "./score-streak";

export type LessonPointRecord = { best: number; bestStreak: number };

export type PointStore = {
  lessons: Record<string, LessonPointRecord>;
  overall: number;
};

const KEY = "tieulong.points.v1";

export function emptyPointStore(): PointStore {
  return { lessons: {}, overall: 0 };
}

export function mergeLessonPoints(store: PointStore, lessonId: string, points: number, bestStreak: number): PointStore {
  const prev = store.lessons[lessonId] ?? { best: 0, bestStreak: 0 };
  const lessons = {
    ...store.lessons,
    [lessonId]: {
      best: Math.max(prev.best, points),
      bestStreak: points > prev.best ? bestStreak : points === prev.best ? Math.max(prev.bestStreak, bestStreak) : prev.bestStreak,
    },
  };
  const overall = Object.values(lessons).reduce((sum, item) => sum + item.best, 0);
  return { lessons, overall };
}

export function readPointStore(): PointStore {
  if (typeof localStorage === "undefined") return emptyPointStore();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyPointStore();
    const parsed = JSON.parse(raw) as Partial<PointStore>;
    return { lessons: parsed.lessons ?? {}, overall: parsed.overall ?? 0 };
  } catch {
    return emptyPointStore();
  }
}

export function recordLessonPoints(lessonId: string, points: number, bestStreak: number) {
  const next = mergeLessonPoints(readPointStore(), lessonId, points, bestStreak);
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function lessonBest(lessonId: string) {
  return readPointStore().lessons[lessonId]?.best ?? 0;
}

export function pointsFromRun(state: StreakState) {
  return { points: state.points, bestStreak: state.bestRun };
}
