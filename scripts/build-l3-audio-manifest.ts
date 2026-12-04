/** Spoken strings for level 3. Does not rewrite lesson notes. */

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { segmentWithExtra } from "../src/lib/intro-lexicon";

const root = process.cwd();
const course = JSON.parse(readFileSync(join(root, "public/course/level-3.json"), "utf8"));
const texts = new Set<string>();

function add(text?: string) {
  const value = text?.trim();
  if (value && /[\u3400-\u9fff]/.test(value)) texts.add(value);
}

function take(sentence: string, lexicon: string[]) {
  add(sentence);
  for (const part of segmentWithExtra(sentence, lexicon)) add(part.text);
}

for (const lesson of course.lessons) {
  const lexicon = lesson.parts.flatMap((part: { words?: { hanzi: string }[] }) => (part.words ?? []).map((word) => word.hanzi));
  for (const part of lesson.parts) {
    for (const word of part.words ?? []) {
      add(word.hanzi);
      for (const example of word.examples ?? []) take(example.hanzi, lexicon);
    }
    for (const sentence of part.sentences ?? []) take(sentence.hanzi, lexicon);
  }
}

const pack = readFileSync(join(root, "src/lib/studio-pack-l3.ts"), "utf8");
for (const match of pack.matchAll(/line\("[^"]+", "([^"]+)"/g)) take(match[1], []);

const rows = [...texts].sort().map((text) => ({
  id: createHash("sha256").update(text).digest("hex").slice(0, 16),
  text,
}));
writeFileSync(join(root, "tools/l3-audio-manifest.json"), JSON.stringify(rows));
console.log(JSON.stringify({ strings: rows.length }));
