/** v2 lesson rules (spec sections 3–4). Used by scripts/check-v2-lessons.mjs and src/lib/v2-lesson.test.ts. */
export const LINES_PER_LESSON = 8;
/** New words per lesson by level (update 10, section 4): [min, max]. */
export const WORDS_BY_LEVEL = { 1: [6, 7], 2: [8, 8], 3: [9, 9], 4: [10, 11], 5: [12, 12], 6: [13, 14], 7: [15, 15] };
/** @deprecated the old fixed count; kept so older imports do not break. */
export const WORDS_PER_LESSON = 15;

export function wordsRangeForLevel(level) {
  return WORDS_BY_LEVEL[level] ?? null;
}

function rangeText([min, max]) {
  return min === max ? String(min) : min + "–" + max;
}

/**
 * Per-level word counts for every lesson of a compiled level (public/course/level-N.json).
 * v2Ids: lesson ids rebuilt with the v2 spec. A v2 lesson outside its level's range is an error;
 * an older lesson outside the range is only a warning (the old lessons are left as they are).
 */
export function checkLevelWordCounts(level, lessons, v2Ids = new Set()) {
  const range = wordsRangeForLevel(level);
  const errors = [];
  const warnings = [];
  if (!range) return { errors, warnings };
  for (const lesson of lessons) {
    const count = lesson.parts.reduce((sum, part) => sum + part.words.length, 0);
    if (count >= range[0] && count <= range[1]) continue;
    const message = `${lesson.id}: ${count} words, level ${level} wants ${rangeText(range)}`;
    (v2Ids.has(lesson.id) ? errors : warnings).push(message);
  }
  return { errors, warnings };
}
export const LOCALES = ["vi", "th", "en"];

/**
 * lesson: scripts/course-src/v2/<id>.json
 * levelWords: [{ lesson, hanzi }] for every OTHER lesson in the same level (from public/course/level-N.json)
 * otherCasts: [{ lesson, names: string[] }] for the other v2 lessons
 * Returns a list of problems (empty = ok).
 */
export function checkV2Lesson(lesson, levelWords = [], otherCasts = []) {
  const problems = [];
  const id = lesson.id;
  if (lesson.lines?.length !== LINES_PER_LESSON) problems.push(`${id}: ${lesson.lines?.length ?? 0} dialogue lines, need ${LINES_PER_LESSON}`);
  const level = Number(String(id).match(/^l(\d+)-/)?.[1]);
  const range = wordsRangeForLevel(level);
  const count = lesson.words?.length ?? 0;
  if (range && (count < range[0] || count > range[1])) problems.push(`${id}: ${count} new words, level ${level} wants ${rangeText(range)}`);
  // Words should come from the dialogue: warn when a new word is not in any of the 8 lines.
  const dialogue = (lesson.lines ?? []).map((line) => line.hanzi).join("");
  for (const word of lesson.words ?? []) if (!dialogue.includes(word.hanzi)) problems.push(`note: ${id}: word ${word.hanzi} is not in the dialogue`);
  const cast = lesson.characters ?? [];
  if (cast.length < 2 || cast.length > 3) problems.push(`${id}: ${cast.length} characters, need 2–3`);
  const names = new Set(cast.map((c) => c.name));
  const voices = cast.map((c) => `${c.voice}|${c.pitch ?? ""}`);
  if (new Set(voices).size !== voices.length) problems.push(`${id}: two characters share the same voice`);
  for (const line of lesson.lines ?? []) {
    if (!names.has(line.speaker)) problems.push(`${id}: line "${line.hanzi}" has unknown speaker ${line.speaker}`);
    for (const key of ["hanzi", "pinyin", ...LOCALES]) if (!line[key]?.trim()) problems.push(`${id}: line "${line.hanzi}" is missing ${key}`);
  }
  const seenWord = new Map();
  const seenEmoji = new Map();
  for (const word of lesson.words ?? []) {
    if (seenWord.has(word.hanzi)) problems.push(`${id}: word ${word.hanzi} appears twice in the lesson`);
    seenWord.set(word.hanzi, true);
    if (!word.image) problems.push(`${id}: word ${word.hanzi} has no emoji`);
    else if (seenEmoji.has(word.image)) problems.push(`${id}: emoji ${word.image} used by both ${seenEmoji.get(word.image)} and ${word.hanzi}`);
    else seenEmoji.set(word.image, word.hanzi);
    for (const key of LOCALES) if (!word.meaning?.[key]?.trim()) problems.push(`${id}: word ${word.hanzi} is missing meaning.${key}`);
    const ex = word.example;
    if (!ex?.hanzi?.trim() || !ex.pinyin?.trim()) problems.push(`${id}: word ${word.hanzi} has no example sentence`);
    else {
      if (!ex.hanzi.includes(word.hanzi)) problems.push(`${id}: example for ${word.hanzi} does not use the word`);
      for (const key of LOCALES) if (!ex[key]?.trim()) problems.push(`${id}: example for ${word.hanzi} is missing ${key}`);
    }
  }
  for (const other of levelWords) {
    if (other.lesson === id) continue;
    if (seenWord.has(other.hanzi)) problems.push(`${id}: word ${other.hanzi} is already taught in ${other.lesson} (same level)`);
  }
  for (const other of otherCasts) {
    if (other.lesson === id) continue;
    for (const name of other.names) if (names.has(name)) problems.push(`${id}: character ${name} is already used in ${other.lesson}`);
  }
  return problems;
}

/** Duplicate words between lessons of one level: [{ hanzi, lessons }]. */
export function levelDuplicates(levelWords) {
  const by = new Map();
  for (const row of levelWords) by.set(row.hanzi, [...(by.get(row.hanzi) ?? []), row.lesson]);
  return [...by].filter(([, lessons]) => new Set(lessons).size > 1).map(([hanzi, lessons]) => ({ hanzi, lessons: [...new Set(lessons)] }));
}
