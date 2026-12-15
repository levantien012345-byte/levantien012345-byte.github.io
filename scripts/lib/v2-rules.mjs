/** v2 lesson rules (spec sections 3–4). Used by scripts/check-v2-lessons.mjs and src/lib/v2-lesson.test.ts. */
export const LINES_PER_LESSON = 8;
export const WORDS_PER_LESSON = 15;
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
  if (lesson.words?.length !== WORDS_PER_LESSON) problems.push(`${id}: ${lesson.words?.length ?? 0} new words, need ${WORDS_PER_LESSON}`);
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
