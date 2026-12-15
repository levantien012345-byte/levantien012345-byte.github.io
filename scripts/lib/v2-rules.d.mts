export const LINES_PER_LESSON: number;
export const WORDS_PER_LESSON: number;
export function checkV2Lesson(lesson: unknown, levelWords?: { lesson: string; hanzi: string }[], otherCasts?: { lesson: string; names: string[] }[]): string[];
export function levelDuplicates(levelWords: { lesson: string; hanzi: string }[]): { hanzi: string; lessons: string[] }[];
