/** The Vietnamese text of every lesson with content that each interface language must translate:
 * every v2 lesson (title, dialogue lines, word meanings and types, examples) and the Level 1 "Mở đầu" topic
 * (words, examples, read-aloud sentences, tones note, Bài khóa, the intro dialogue).
 * usage: node scripts/lib/lesson-strings.mjs  -> prints the JSON list */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SKIP = new Set(["th", "en", "pinyin", "hanzi", "look", "voice", "pitch", "image", "id", "speaker", "name", "full", "icon", "code", "pattern", "recycle"]);

function collect(node, out) {
  if (typeof node === "string") {
    if (node.trim()) out.add(node);
  } else if (Array.isArray(node)) node.forEach((item) => collect(item, out));
  else if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) if (!SKIP.has(key) && typeof value !== "number" && typeof value !== "boolean") collect(value, out);
  }
}

export function lessonStrings(root = ".") {
  const out = new Set();
  const dir = root + "/scripts/course-src/v2";
  for (const name of readdirSync(dir).filter((file) => /^l\d+-\d+\.json$/.test(file)).sort()) {
    const lesson = JSON.parse(readFileSync(dir + "/" + name, "utf8"));
    collect({ title: lesson.title, lines: lesson.lines, words: lesson.words }, out);
  }
  const course = JSON.parse(readFileSync(root + "/public/course/level-1.json", "utf8"));
  const intro = course.lessons.find((lesson) => lesson.id === "l1-00");
  collect({ title: intro.title, parts: intro.parts, grammar: intro.grammar, reading: intro.reading }, out);
  const stage = readFileSync(root + "/src/components/intro-stage.tsx", "utf8");
  const dialogue = stage.slice(stage.indexOf("const DIALOGUE"), stage.indexOf("const SELF_LINES"));
  for (const m of dialogue.matchAll(/vi: "([^"]+)"/g)) out.add(m[1]);
  // Explanations (Phân tích notes) of Level 1 (incl. "Mở đầu") and Level 2: the "usage" text and example meanings.
  for (const name of ["l1-notes.ts", "l2-notes.ts"]) {
    const notes = readFileSync(root + "/src/lib/" + name, "utf8");
    for (const m of notes.matchAll(/"(?:usage|vi)":"((?:[^"\\]|\\.)*)"/g)) out.add(JSON.parse('"' + m[1] + '"'));
  }
  // Words only made of Hanzi or numbers are never translated.
  return [...out].filter((text) => /[A-Za-zÀ-ỹ]/.test(text));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(lessonStrings(), null, 1));
