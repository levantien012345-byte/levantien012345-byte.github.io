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
for (const file of ["src/lib/studio-pack.ts", "src/lib/studio-pack-l1-rest.ts", "src/components/intro-stage.tsx"]) {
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
console.log("gloss ok");
