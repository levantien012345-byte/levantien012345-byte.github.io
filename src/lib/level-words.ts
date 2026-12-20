import { WORD_COUNTS } from "@/data/course-stats";

/**
 * v37: the word count shown for each Level on the home map header.
 * Level 4 shows the cumulative count (old + new words = 1,200), like Levels 5-7.
 * Display only: course data and WORD_COUNTS stay unchanged.
 */
export const LEVEL_DISPLAY_WORDS: Record<number, number> = { ...WORD_COUNTS, 4: 1200 };

export function levelDisplayWords(level: number) {
  return LEVEL_DISPLAY_WORDS[level] ?? WORD_COUNTS[level] ?? 0;
}

/** Formats with the UI language's thousands separator (vi: 1.200, en: 1,200). */
export function displayLevelWords(level: number, locale: string) {
  const value = levelDisplayWords(level);
  try {
    return value.toLocaleString(locale);
  } catch {
    return String(value);
  }
}
