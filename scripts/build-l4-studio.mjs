import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { lessons as level4a } from "./course-src/level4a.mjs";
import { lessons as level4b } from "./course-src/level4b.mjs";
import { lessons as level4c } from "./course-src/level4c.mjs";
import { pictureFor } from "./course-src/pictures.mjs";

const packs = JSON.parse(readFileSync("tools/level4-packs.json", "utf8"));
const clips = [];
for (let index = 1; index <= 24; index += 1) {
  const id = `l4-${String(index).padStart(2, "0")}`;
  const pack = packs[id];
  if (!pack || pack.lines.length !== 8) throw new Error(`pack ${id}`);
  clips.push({
    lesson: id,
    scene: pack.scene,
    lines: pack.lines.map((row, line) => ({ lesson: id, line: line + 1, speaker: line % 2 === 0 ? "小兰" : "安", zh: row[0], vi: row[2] })),
  });
}
writeFileSync("tools/clips-l4.json", JSON.stringify(clips));
const out = [];
out.push(`import type { StudioArrange, StudioChip, StudioExample, StudioLine, StudioPack } from "./studio-pack";`);
out.push("");
out.push(`const C = ["#E23D2B", "#C98412", "#0F8F72", "#7C5CBF"];`);
out.push(`function chip(label: string, hint: string, index: number): StudioChip { return { label, hint, color: C[index % C.length] }; }`);
out.push(`function line(speaker: string, hanzi: string, pinyin: string, vi: string, th: string): StudioLine { return { speaker, hanzi, pinyin, vi, th }; }`);
out.push(`function example(hanzi: string, vi: string, th: string, image: string): StudioExample { return { hanzi, vi, th, image }; }`);
out.push(`function arrange(tokens: string[], answer: string, pinyin: string, vi: string): StudioArrange { return { tokens, answer, pinyin, vi }; }`);
out.push("");
out.push(`/** l4-01 through l4-24. Same studio shape as level 3. */`);
out.push(`export const L4_PACKS: Record<string, StudioPack> = {`);
for (const clip of clips) {
  const pack = packs[clip.lesson];
  out.push(`  "${clip.lesson}": {`);
  out.push(`    lines: [`);
  pack.lines.forEach((row, index) => {
    const speaker = index % 2 === 0 ? "小兰" : "安";
    out.push(`      line(${JSON.stringify(speaker)}, ${JSON.stringify(row[0])}, ${JSON.stringify(row[1])}, ${JSON.stringify(row[2])}, ${JSON.stringify(row[3])}),`);
  });
  out.push(`    ],`);
  out.push(`    chips: [${pack.chips.map(([label, hint], index) => `chip(${JSON.stringify(label)}, ${JSON.stringify(hint)}, ${index})`).join(", ")}],`);
  out.push(`    grammar: [`);
  for (const [hanzi, vi, th, imageWord] of pack.grammar) {
    out.push(`      example(${JSON.stringify(hanzi)}, ${JSON.stringify(vi)}, ${JSON.stringify(th)}, ${JSON.stringify(pictureFor(imageWord, vi))}),`);
  }
  out.push(`    ],`);
  out.push(`    arrangeMid: arrange(${JSON.stringify(pack.mid[1])}, ${JSON.stringify(pack.mid[0])}, ${JSON.stringify(pack.mid[2])}, ${JSON.stringify(pack.mid[3])}),`);
  out.push(`    arrangeEnd: arrange(${JSON.stringify(pack.end[1])}, ${JSON.stringify(pack.end[0])}, ${JSON.stringify(pack.end[2])}, ${JSON.stringify(pack.end[3])}),`);
  out.push(`  },`);
}
out.push(`};`);
out.push("");
writeFileSync("src/lib/studio-pack-l4.ts", out.join("\n"));

const audio = new Set(readdirSync("public/audio").filter((name) => name.endsWith(".mp3")).map((name) => name.slice(0, -4)));
const examples = JSON.parse(readFileSync("scripts/course-src/examples/l4.json", "utf8"));
const manifest = [];
const seen = new Set();
for (const clip of clips) {
  const add = (text, kind) => {
    const hash = createHash("sha256").update(text).digest("hex").slice(0, 16);
    if (seen.has(hash) || audio.has(hash)) return;
    seen.add(hash);
    manifest.push({ id: hash, text, lesson: clip.lesson, kind });
  };
  for (const line of clip.lines) add(line.zh, "sentence");
}
for (const [word, rows] of Object.entries(examples)) {
  addWord(word, rows);
}
for (const lesson of [...level4a, ...level4b, ...level4c]) {
  const id = `l4-${String(lesson.index).padStart(2, "0")}`;
  for (const [text] of lesson.sentences) {
    const hash = createHash("sha256").update(text).digest("hex").slice(0, 16);
    if (seen.has(hash) || audio.has(hash)) continue;
    seen.add(hash);
    manifest.push({ id: hash, text, lesson: id, kind: "sentence" });
  }
  const hash = createHash("sha256").update(lesson.reading.hanzi).digest("hex").slice(0, 16);
  if (!seen.has(hash) && !audio.has(hash)) {
    seen.add(hash);
    manifest.push({ id: hash, text: lesson.reading.hanzi, lesson: id, kind: "sentence" });
  }
}
function addWord(word, rows) {
  const hash = createHash("sha256").update(word).digest("hex").slice(0, 16);
  if (!seen.has(hash) && !audio.has(hash)) {
    seen.add(hash);
    manifest.push({ id: hash, text: word, lesson: "l4", kind: "word" });
  }
  for (const row of rows) {
    const id = createHash("sha256").update(row.hanzi).digest("hex").slice(0, 16);
    if (seen.has(id) || audio.has(id)) continue;
    seen.add(id);
    manifest.push({ id, text: row.hanzi, lesson: "l4", kind: "sentence" });
  }
}
writeFileSync("tools/tts-manifest-l4.json", JSON.stringify(manifest));
console.log(JSON.stringify({ lessons: clips.length, manifest: manifest.length }));
