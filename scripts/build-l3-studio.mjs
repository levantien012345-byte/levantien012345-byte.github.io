import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pictureFor } from "./course-src/pictures.mjs";
import { EX_A } from "./course-src/l3-ex-a.mjs";
import { EX_B } from "./course-src/l3-ex-b.mjs";
import { EX_C } from "./course-src/l3-ex-c.mjs";
import { EX_D } from "./course-src/l3-ex-d.mjs";
import { EX_E } from "./course-src/l3-ex-e.mjs";
import { PACKS } from "./course-src/l3-pack.mjs";
import { PACKS_B } from "./course-src/l3-pack-b.mjs";
import { PACKS_C } from "./course-src/l3-pack-c.mjs";
import { lessons } from "./course-src/level3.mjs";

const examples = { ...EX_A, ...EX_B, ...EX_C, ...EX_D, ...EX_E };
const packs = { ...PACKS, ...PACKS_B, ...PACKS_C };
const han = (text) => [...text].filter((char) => /\p{Script=Han}/u.test(char)).length;
const problems = [];
const words = lessons.flatMap((lesson) => lesson.words.map((row) => row[0]));
for (const word of words) if (!examples[word]) problems.push(`missing ${word}`);
for (const word of Object.keys(examples)) if (!words.includes(word)) problems.push(`extra ${word}`);
for (const [word, rows] of Object.entries(examples)) {
  if (rows.length !== 2) problems.push(`${word} count`);
  for (const [zh] of rows) {
    const count = han(zh);
    if (!zh.includes(word) || count < 8 || count > 14) problems.push(`${count} ${word} ${zh}`);
  }
}
const clips = [];
for (let index = 1; index <= 24; index++) {
  const id = `l3-${String(index).padStart(2, "0")}`;
  const pack = packs[id];
  if (!pack) { problems.push(`no pack ${id}`); continue; }
  if (pack.lines.length !== 8) problems.push(`${id} lines ${pack.lines.length}`);
  clips.push({
    lesson: id,
    scene: pack.scene,
    lines: pack.lines.map((row, line) => ({ lesson: id, line: line + 1, speaker: line % 2 === 0 ? "小兰" : "安", zh: row[0], vi: row[2] })),
  });
  for (const kind of ["mid", "end"]) {
    const [answer, tokens] = pack[kind];
    if (!tiles(tokens, answer)) problems.push(`${id} ${kind} ${answer} != ${tokens.join("|")}`);
  }
}
function tiles(tokens, answer) {
  const pool = [...tokens];
  function walk(rest) {
    if (!rest) return pool.length === 0;
    for (let index = 0; index < pool.length; index += 1) {
      if (!rest.startsWith(pool[index])) continue;
      const token = pool.splice(index, 1)[0];
      if (walk(rest.slice(token.length))) return true;
      pool.splice(index, 0, token);
    }
    return false;
  }
  return walk(answer);
}
if (problems.length) {
  console.error(problems.slice(0, 60).join("\n"));
  console.error("problems", problems.length);
  process.exit(1);
}
const bank = {};
for (const [word, rows] of Object.entries(examples)) {
  bank[word] = rows.map(([hanzi, pinyin, vi, th]) => ({ hanzi, pinyin, vi, th }));
}
writeFileSync("scripts/course-src/examples/l3.json", JSON.stringify(bank));
writeFileSync("tools/clips-l3.json", JSON.stringify(clips));
const out = [];
out.push(`import type { StudioArrange, StudioChip, StudioExample, StudioLine, StudioPack } from "./studio-pack";`);
out.push("");
out.push(`const C = ["#E23D2B", "#C98412", "#0F8F72", "#7C5CBF"];`);
out.push(`function chip(label: string, hint: string, index: number): StudioChip { return { label, hint, color: C[index % C.length] }; }`);
out.push(`function line(speaker: string, hanzi: string, pinyin: string, vi: string, th: string): StudioLine { return { speaker, hanzi, pinyin, vi, th }; }`);
out.push(`function example(hanzi: string, vi: string, th: string, image: string): StudioExample { return { hanzi, vi, th, image }; }`);
out.push(`function arrange(tokens: string[], answer: string, pinyin: string, vi: string): StudioArrange { return { tokens, answer, pinyin, vi }; }`);
out.push("");
out.push(`/** l3-01 through l3-24. Same studio shape as level 2.`);
out.push(` * Clips belong in public/bai-khoa/<id>/line-01.webp … line-08.webp`);
out.push(` * and the matching stills. Missing files stay a quiet placeholder. */`);
out.push(`export const L3_PACKS: Record<string, StudioPack> = {`);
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
writeFileSync("src/lib/studio-pack-l3.ts", out.join("\n"));
const audio = new Set(readdirSync("public/audio").filter((name) => name.endsWith(".mp3")).map((name) => name.slice(0, -4)));
const manifest = [];
const seen = new Set();
let chars = 0;
for (const lesson of lessons) {
  const id = `l3-${String(lesson.index).padStart(2, "0")}`;
  const add = (text, kind) => {
    const hash = createHash("sha256").update(text).digest("hex").slice(0, 16);
    chars += han(text);
    if (seen.has(hash) || audio.has(hash)) return;
    seen.add(hash);
    manifest.push({ id: hash, text, lesson: id, kind });
  };
  for (const [text] of lesson.words) add(text, "word");
  for (const [text] of lesson.words) {
    for (const [zh] of examples[text]) add(zh, "sentence");
  }
}
writeFileSync("tools/tts-manifest-l3.json", JSON.stringify(manifest));
console.log(JSON.stringify({ words: words.length, examples: words.length * 2, lessons: clips.length, manifest: manifest.length, chars }));
