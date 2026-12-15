export const LINES_PER_LESSON: number;
export const WORDS_PER_LESSON: number;
export function checkV2Lesson(lesson: unknown, levelWords?: { lesson: string; hanzi: string }[], otherCasts?: { lesson: string; names: string[] }[]): string[];
export function levelDuplicates(levelWords: { lesson: string; hanzi: string }[]): { hanzi: string; lessons: string[] }[];
export const WORDS_BY_LEVEL: Record<number, [number, number]>;
export function wordsRangeForLevel(level: number): [number, number] | null;
export function checkLevelWordCounts(level: number, lessons: { id: string; parts: { words: unknown[] }[] }[], v2Ids?: Set<string>): { errors: string[]; warnings: string[] };
