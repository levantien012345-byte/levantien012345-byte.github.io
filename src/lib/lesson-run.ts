"use client";

/** In-lesson position saved in localStorage so leaving a lesson (pause → Thoát) and reopening it resumes at the same step. */
const PREFIX = "tieulong.lesson-run.v1:";

export type LessonRun<T = unknown> = T & { lessonId: string; cursor: number };

export function loadLessonRun<T>(lessonId: string): (T & { lessonId: string; cursor: number }) | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PREFIX + lessonId);
    if (!raw) return null;
    const value = JSON.parse(raw) as T & { lessonId: string; cursor: number };
    return value && value.lessonId === lessonId ? value : null;
  } catch {
    return null;
  }
}

export function saveLessonRun(lessonId: string, run: object) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PREFIX + lessonId, JSON.stringify({ ...run, lessonId }));
  } catch {
    /* storage full or blocked: resuming is optional */
  }
}

export function clearLessonRun(lessonId: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(PREFIX + lessonId);
  } catch {
    /* ignore */
  }
}

/** Completed marker: set when a lesson/deck is finished, so re-entering a finished topic can offer "Ôn lại từ đầu". */
const DONE_PREFIX = "tieulong.lesson-done.v1:";

export function markLessonDone(lessonId: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DONE_PREFIX + lessonId, "1");
  } catch {
    /* optional */
  }
}

export function isLessonDone(lessonId: string) {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(DONE_PREFIX + lessonId) === "1";
  } catch {
    return false;
  }
}
