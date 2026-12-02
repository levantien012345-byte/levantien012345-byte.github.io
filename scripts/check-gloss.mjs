import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const lexicon = readFileSync(join(root, "src/lib/intro-lexicon.ts"), "utf8");
const chars = readFileSync(join(root, "src/lib/char-dict.ts"), "utf8");
const course = readFileSync(join(root, "src/lib/course-gloss.ts"), "utf8");
const words = [...lexicon.matchAll(/hanzi: "([^"]+)"/g)].map((match) => match[1]);
const singles = [...chars.matchAll(/\["([^"]+)",/g)].map((match) => match[1]);
const extra = [...course.matchAll(/"([^"]+)": \[/g)].map((match) => match[1]);
const keys = [...new Set([...words, ...singles, ...extra])].sort((a, b) => b.length - a.length || a.localeCompare(b));

function segment(sentence) {
  const parts = [];
  let index = 0;
  while (index < sentence.length) {
    const hit = keys.find((key) => sentence.startsWith(key, index));
    if (hit) {
      parts.push(hit);
      index += hit.length;
      continue;
    }
    parts.push(sentence[index]);
    index += 1;
  }
  return parts;
}

const missing = new Map();
function scan(text, where) {
  if (!text) return;
  for (const part of segment(text)) {
    if (!/[\u3400-\u9fff]/.test(part)) continue;
    if (keys.includes(part)) continue;
    if (!missing.has(part)) missing.set(part, new Set());
    missing.get(part).add(where);
  }
}

const sources = [];
for (const level of [1, 2, 3, 4]) {
  const course = JSON.parse(readFileSync(join(root, `public/course/level-${level}.json`), "utf8"));
  for (const lesson of course.lessons) {
    for (const part of lesson.parts) {
      for (const word of part.words ?? []) {
        scan(word.hanzi, `${lesson.id} word`);
        for (const example of word.examples ?? []) scan(example.hanzi, `${lesson.id} example`);
      }
      for (const sentence of part.sentences ?? []) scan(sentence.hanzi, `${lesson.id} sentence`);
    }
    for (const example of lesson.grammar?.examples ?? []) scan(example.hanzi, `${lesson.id} grammar`);
    scan(lesson.reading?.hanzi, `${lesson.id} reading`);
  }
}
for (const file of ["src/lib/studio-pack.ts", "src/lib/studio-pack-l1-rest.ts", "src/lib/studio-pack-l2.ts", "src/components/intro-stage.tsx"]) {
  const source = readFileSync(join(root, file), "utf8");
  for (const match of source.matchAll(/"([^"\n]*[\u3400-\u9fff][^"\n]*)"/g)) scan(match[1], file);
}

if (missing.size) {
  console.error(`gloss gaps ${missing.size}`);
  for (const [text, where] of [...missing.entries()].sort((a, b) => b[0].length - a[0].length || a[0].localeCompare(b[0]))) {
    console.error(`${text}\t${[...where].slice(0, 2).join(", ")}`);
  }
  process.exit(1);
}

const hanCount = (text) => [...text].filter((char) => /\p{Script=Han}/u.test(char)).length;
const shape = [];
const manifestRows = [];
for (const level of [1, 2]) {
  const built = JSON.parse(readFileSync(join(root, `public/course/level-${level}.json`), "utf8"));
  for (const lesson of built.lessons) {
    const words = lesson.parts.flatMap((part) => part.words ?? []);
    if (level === 2 && lesson.parts.length !== 1) shape.push(`${lesson.id} parts ${lesson.parts.length}`);
    for (const word of words) {
      const examples = word.examples ?? [];
      if (examples.length !== 2) shape.push(`${lesson.id} ${word.hanzi} examples ${examples.length}`);
      for (const example of examples) {
        if (!example.hanzi.includes(word.hanzi)) shape.push(`${lesson.id} ${word.hanzi} missing from example`);
        const count = hanCount(example.hanzi);
        if (level === 2 && (count < 6 || count > 12)) shape.push(`${lesson.id} ${word.hanzi} length ${count}`);
        if (level === 2) manifestRows.push({ text: example.hanzi, lesson: lesson.id, kind: "sentence" });
      }
      if (level === 2) manifestRows.push({ text: word.hanzi, lesson: lesson.id, kind: "word" });
    }
  }
}
const pack = readFileSync(join(root, "src/lib/studio-pack-l2.ts"), "utf8");
const clips = JSON.parse(readFileSync(join(root, "tools/clips-l2.json"), "utf8"));
if (clips.length !== 24) shape.push(`clips lessons ${clips.length}`);
for (const clip of clips) {
  if (clip.lines?.length !== 8 || !clip.scene) shape.push(`${clip.lesson} dialogue`);
  const block = pack.slice(pack.indexOf(`"${clip.lesson}"`));
  const next = block.indexOf("\n  \"l2-", 1);
  const slice = next > 0 ? block.slice(0, next) : block;
  const lines = [...slice.matchAll(/line\(/g)];
  if (lines.length !== 8) shape.push(`${clip.lesson} studio lines ${lines.length}`);
  clip.lines.forEach((line, index) => {
    if (!slice.includes(JSON.stringify(line.zh))) shape.push(`${clip.lesson} line ${index + 1} not in pack`);
  });
}
const manifest = JSON.parse(readFileSync(join(root, "tools/tts-manifest-l2.json"), "utf8"));
const seen = new Map();
for (const row of manifest) {
  const id = createHash("sha256").update(row.text).digest("hex").slice(0, 16);
  if (row.id !== id) shape.push(`manifest id ${row.text}`);
  if (!["word", "sentence"].includes(row.kind)) shape.push(`manifest kind ${row.text}`);
  seen.set(`${row.lesson}|${row.kind}|${row.text}`, row.id);
}
for (const row of manifestRows) {
  if (!seen.has(`${row.lesson}|${row.kind}|${row.text}`)) shape.push(`manifest missing ${row.lesson} ${row.kind} ${row.text}`);
}
if (shape.length) {
  console.error(`studio gaps ${shape.length}`);
  for (const line of shape.slice(0, 40)) console.error(line);
  process.exit(1);
}
console.log("gloss ok");
