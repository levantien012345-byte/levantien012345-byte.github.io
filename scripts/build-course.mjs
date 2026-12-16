import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { LEVEL_META, TOPICS } from "./course-src/topics.mjs";
import { intro, lessons as level1Lessons } from "./course-src/level1.mjs";
import { lessons as level2Lessons } from "./course-src/level2.mjs";
import { lessons as level3Lessons } from "./course-src/level3.mjs";
import { lessons as level4a } from "./course-src/level4a.mjs";
import { lessons as level4b } from "./course-src/level4b.mjs";
import { lessons as level4c } from "./course-src/level4c.mjs";
import { lessons as level5a } from "./course-src/level5a.mjs";
import { lessons as level5b } from "./course-src/level5b.mjs";
import { lessons as level5c } from "./course-src/level5c.mjs";
import { lessons as level5d } from "./course-src/level5d.mjs";
import { lessons as level5e } from "./course-src/level5e.mjs";
import { lessons as level5f } from "./course-src/level5f.mjs";
import { lessons as level6a } from "./course-src/level6a.mjs";
import { lessons as level6b } from "./course-src/level6b.mjs";
import { lessons as level6c } from "./course-src/level6c.mjs";
import { lessons as level6d } from "./course-src/level6d.mjs";
import { lessons as level6e } from "./course-src/level6e.mjs";
import { lessons as level6f } from "./course-src/level6f.mjs";
import { lessons as level7a } from "./course-src/level7a.mjs";
import { lessons as level7b } from "./course-src/level7b.mjs";
import { lessons as level7c } from "./course-src/level7c.mjs";
import { lessons as level7d } from "./course-src/level7d.mjs";
import { lessons as level7e } from "./course-src/level7e.mjs";
import { lessons as level7f } from "./course-src/level7f.mjs";
import { lessons as level7g } from "./course-src/level7g.mjs";
import { lessons as level7h } from "./course-src/level7h.mjs";
import { distinctPictures, pictureFor } from "./course-src/pictures.mjs";
import { L4_PICTURES } from "./course-src/l4-pictures.mjs";
import { L1_PICTURES } from "./course-src/l1-pictures.mjs";
import { L2_PICTURES } from "./course-src/l2-pictures.mjs";

const glossMap = {};
for (const file of readdirSync(new URL("./course-src/th/", import.meta.url))) {
  if (!file.endsWith(".json") || file === "gloss.json") continue;
  Object.assign(glossMap, JSON.parse(readFileSync(new URL(`./course-src/th/${file}`, import.meta.url), "utf8")));
}
const missingGloss = new Set();
function gloss(vi) {
  const th = glossMap[vi];
  if (!th) missingGloss.add(vi);
  return { vi, th: th || vi };
}

const exampleBank = {};
const exampleDir = new URL("./course-src/examples/", import.meta.url);
if (existsSync(exampleDir)) {
  for (const file of readdirSync(exampleDir)) {
    if (!file.endsWith(".json")) continue;
    const level = file.match(/^l(\d+)/)?.[1];
    const data = JSON.parse(readFileSync(new URL(`./course-src/examples/${file}`, import.meta.url), "utf8"));
    for (const [hanzi, list] of Object.entries(data)) exampleBank[`${level}:${hanzi}`] = list;
  }
}
const knownWords = [];

function findRecycled(sentence, skip) {
  const sorted = knownWords.filter((word) => word.hanzi !== skip).sort((a, b) => b.hanzi.length - a.hanzi.length);
  const hits = [];
  let masked = skip ? sentence.split(skip).join("\u0000".repeat([...skip].length)) : sentence;
  for (const word of sorted) {
    if (!word.hanzi || !masked.includes(word.hanzi)) continue;
    hits.push({ hanzi: word.hanzi, code: word.code });
    masked = masked.split(word.hanzi).join("\u0000".repeat([...word.hanzi].length));
    if (hits.length === 4) break;
  }
  return hits;
}

// v2 lessons (scripts/course-src/v2/<id>.json) replace the words, examples and sentences of that lesson.
// Their Thai sits in the same file, so it is added to the gloss map only where the map has nothing yet.
const v2Dir = new URL("./course-src/v2/", import.meta.url);
const V2 = {};
if (existsSync(v2Dir)) {
  for (const file of readdirSync(v2Dir)) {
    if (!/^l\d+-\d+\.json$/.test(file)) continue;
    const data = JSON.parse(readFileSync(new URL("./course-src/v2/" + file, import.meta.url), "utf8"));
    V2[data.id] = data;
  }
}
function v2Raw(level, raw) {
  const id = raw.index === 0 ? "l" + level + "-00" : "l" + level + "-" + String(raw.index).padStart(2, "0");
  const data = V2[id];
  if (!data) return raw;
  const th = (vi, value) => {
    if (vi && value && !glossMap[vi]) glossMap[vi] = value;
  };
  for (const word of data.words) {
    th(word.meaning.vi, word.meaning.th);
    exampleBank[level + ":" + word.hanzi] = [{ hanzi: word.example.hanzi, pinyin: word.example.pinyin, vi: word.example.vi, th: word.example.th }];
  }
  for (const line of data.lines) th(line.vi, line.th);
  return {
    ...raw,
    v2: true,
    words: data.words.map((word) => [word.hanzi, word.pinyin, word.pos, word.meaning.vi]),
    images: Object.fromEntries(data.words.map((word) => [word.hanzi, word.image])),
    // Speaking practice keeps the lesson's usual 4 sentences (xu and level costs are counted from them);
    // all 8 lines play in Bài khóa.
    sentences: (data.practice ?? [1, 3, 5, 7]).map((n) => data.lines[n - 1]).map((line) => [line.hanzi, line.pinyin, line.vi]),
  };
}

const root = process.cwd();
const READY = {
  1: [intro, ...level1Lessons].map((raw) => v2Raw(1, raw)),
  2: level2Lessons.map((raw) => v2Raw(2, raw)),
  3: level3Lessons,
  4: [...level4a, ...level4b, ...level4c],
  5: [...level5a, ...level5b, ...level5c, ...level5d, ...level5e, ...level5f],
  6: [...level6a, ...level6b, ...level6c, ...level6d, ...level6e, ...level6f],
  7: [...level7a, ...level7b, ...level7c, ...level7d, ...level7e, ...level7f, ...level7g, ...level7h],
};

function compileLesson(level, raw) {
  const id = raw.index === 0 ? `l${level}-00` : `l${level}-${String(raw.index).padStart(2, "0")}`;
  const words = raw.words.map(([hanzi, pinyin, pos, meaning], index) => ({
    id: `${id}-w${index + 1}`,
    hanzi,
    pinyin,
    pos,
    meaning: gloss(meaning),
    image: raw.images?.[hanzi] ? raw.images[hanzi] : level === 4 ? (L4_PICTURES[hanzi] || undefined) : level === 1 ? (L1_PICTURES[hanzi] || undefined) : level === 2 ? (L2_PICTURES[hanzi] || undefined) : pictureFor(hanzi, meaning),
  })).map((word) => {
    const list = exampleBank[`${level}:${word.hanzi}`] ?? [];
    const examples = list.slice(0, 2).map((example, index) => {
      if (!example.th) missingGloss.add(example.vi || word.hanzi);
      return {
        id: `${word.id}-e${index + 1}`,
        hanzi: example.hanzi,
        pinyin: example.pinyin,
        meaning: { vi: example.vi, th: example.th || example.vi },
        recycle: findRecycled(example.hanzi, word.hanzi),
        ...(example.image ? { image: example.image } : {}),
      };
    });
    knownWords.push({ hanzi: word.hanzi, code: raw.code ?? `L${level}-${raw.index}` });
    return examples.length ? { ...word, examples } : word;
  });
  if (level === 3) distinctPictures(words);
  const sentences = raw.sentences.map(([hanzi, pinyin, meaning], index) => ({
    id: `${id}-s${index + 1}`,
    hanzi,
    pinyin,
    meaning: gloss(meaning),
  }));
  const groups = [];
  const chunk = level === 2 || level === 3 || level === 4 ? Math.max(words.length, 1) : 8;
  for (let index = 0; index < words.length; index += chunk) groups.push(words.slice(index, index + chunk));
  const parts = groups.map((group) => ({ words: group, sentences: [] }));
  for (const line of sentences) {
    let at = groups.findIndex((group) => group.some((word) => line.hanzi.includes(word.hanzi)));
    if (at < 0) at = parts.findIndex((part) => part.sentences.length < 4);
    if (at < 0) at = parts.length - 1;
    parts[at].sentences.push(line);
  }
  const examples = (raw.grammar.examples ?? []).map(([hanzi, pinyin, meaning], index) => ({
    id: `${id}-g${index + 1}`,
    hanzi,
    pinyin,
    meaning: gloss(meaning),
  }));
  return {
    id,
    level,
    index: raw.index,
    code: raw.code ?? `L${level}-${raw.index}`,
    title: raw.title,
    titles: gloss(raw.title),
    icon: raw.icon,
    parts,
    grammar: {
      title: gloss(raw.grammar.title),
      pattern: raw.grammar.pattern,
      explain: gloss(raw.grammar.explain),
      examples,
    },
    reading: {
      ...raw.reading,
      title: gloss(raw.reading.title),
      meaning: gloss(raw.reading.meaning),
    },
  };
}

const index = { levels: [] };
const stats = { words: {}, sentences: {} };
mkdirSync(join(root, "public/course"), { recursive: true });

for (const meta of LEVEL_META) {
  const titles = TOPICS[meta.level];
  const readyRaw = READY[meta.level] ?? [];
  const byIndex = new Map(readyRaw.map((item) => [item.index, item]));
  const compiled = [];
  const indexLessons = [];
  if (meta.level === 1 && byIndex.has(0)) {
    const lesson = compileLesson(1, byIndex.get(0));
    compiled.push(lesson);
    indexLessons.push(card(lesson, true));
  }
  titles.forEach((title, offset) => {
    const indexNo = offset + 1;
    const raw = byIndex.get(indexNo);
    if (raw) {
      if (raw.title !== title) throw new Error(`L${meta.level}-${indexNo} title ${raw.title} != ${title}`);
      const lesson = compileLesson(meta.level, raw);
      compiled.push(lesson);
      indexLessons.push(card(lesson, true));
    } else {
      indexLessons.push({
        id: `l${meta.level}-${String(indexNo).padStart(2, "0")}`,
        index: indexNo,
        code: `L${meta.level}-${indexNo}`,
        title,
        titles: gloss(title),
        icon: "📘",
        ready: false,
        words: 0,
        parts: 0,
        sentences: 0,
      });
    }
  });
  if (compiled.length) {
    writeFileSync(join(root, `public/course/level-${meta.level}.json`), JSON.stringify({ lessons: compiled }));
  }
  const numbered = compiled.filter((lesson) => lesson.index > 0);
  stats.words[meta.level] = numbered.reduce((sum, lesson) => sum + lesson.parts.reduce((n, part) => n + part.words.length, 0), 0);
  stats.sentences[meta.level] = compiled.reduce((sum, lesson) => sum + lesson.parts.reduce((n, part) => n + part.sentences.length, 0), 0);
  index.levels.push({ ...meta, lessons: indexLessons });
}

writeFileSync(join(root, "src/data/course-index.json"), JSON.stringify(index));
const statsTs = `/** Generated by scripts/build-course.mjs. */\nexport const WORD_COUNTS = ${JSON.stringify(stats.words)} as Record<number, number>;\nexport const SENTENCE_COUNTS = ${JSON.stringify(stats.sentences)} as Record<number, number>;\nexport const LEVEL1_SENTENCES = ${stats.sentences[1] ?? 0};\n`;
mkdirSync(dirname(join(root, "src/data/course-stats.ts")), { recursive: true });
writeFileSync(join(root, "src/data/course-stats.ts"), statsTs);

const seen = new Map();
for (const [level, rows] of Object.entries(READY)) {
  for (const lesson of rows) {
    if (lesson.index === 0) continue;
    for (const [hanzi] of lesson.words) {
      const where = `L${level}-${lesson.index}`;
      if (seen.has(hanzi)) throw new Error(`duplicate ${hanzi} in ${seen.get(hanzi)} and ${where}`);
      seen.set(hanzi, where);
    }
  }
}
if (missingGloss.size) {
  throw new Error(`missing Thai for ${missingGloss.size} strings, first: ${[...missingGloss].slice(0, 5).join(" | ")}`);
}
console.log("course", stats);

function card(lesson, ready) {
  const words = lesson.parts.reduce((sum, part) => sum + part.words.length, 0);
  return {
    id: lesson.id,
    index: lesson.index,
    code: lesson.code,
    title: lesson.title,
    titles: lesson.titles,
    icon: lesson.icon,
    ready,
    words,
    parts: lesson.parts.length,
    sentences: lesson.parts.reduce((sum, part) => sum + part.sentences.length, 0),
  };
}
