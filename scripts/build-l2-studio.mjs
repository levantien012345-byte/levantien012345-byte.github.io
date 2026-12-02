import { readFileSync, writeFileSync } from "node:fs";
import { pictureFor } from "./course-src/pictures.mjs";
import { EX_A } from "./course-src/l2-ex-a.mjs";
import { EX_B } from "./course-src/l2-ex-b.mjs";
import { EX_C } from "./course-src/l2-ex-c.mjs";
import { PACKS } from "./course-src/l2-pack.mjs";
import { lessons } from "./course-src/level2.mjs";

const examples = { ...EX_A, ...EX_B, ...EX_C };
const clips = JSON.parse(readFileSync("tools/clips-l2.json", "utf8"));
const han = (text) => [...text].filter((char) => /\p{Script=Han}/u.test(char)).length;
const problems = [];

const words = [];
for (const lesson of lessons) {
  for (const [text] of lesson.words) words.push(text);
}
const missing = words.filter((word) => !examples[word]);
const extra = Object.keys(examples).filter((word) => !words.includes(word));
if (missing.length) problems.push(`missing examples: ${missing.join(" ")}`);
if (extra.length) problems.push(`extra examples: ${extra.join(" ")}`);

for (const [word, rows] of Object.entries(examples)) {
  if (rows.length !== 2) problems.push(`${word} has ${rows.length}`);
  for (const [zh] of rows) {
    if (!zh.includes(word)) problems.push(`${word} not in ${zh}`);
    const count = han(zh);
    if (count < 6 || count > 12) problems.push(`${word} ${count} ${zh}`);
  }
}

for (const clip of clips) {
  const pack = PACKS[clip.lesson];
  if (!pack) {
    problems.push(`no pack ${clip.lesson}`);
    continue;
  }
  if (pack.py.length !== 8 || pack.th.length !== 8 || clip.lines.length !== 8) problems.push(`${clip.lesson} line count`);
  for (const kind of ["mid", "end"]) {
    const [answer, tokens] = pack[kind];
    if (tokens.join("").length !== [...answer].length && !tiles(tokens, answer)) problems.push(`${clip.lesson} ${kind} tokens`);
    if (!tiles(tokens, answer)) problems.push(`${clip.lesson} ${kind} ${answer} != ${tokens.join("|")}`);
  }
}

function tiles(tokens, answer) {
  const pool = [...tokens];
  function walk(rest) {
    if (!rest) return pool.length === 0;
    for (let index = 0; index < pool.length; index += 1) {
      const token = pool[index];
      if (!rest.startsWith(token)) continue;
      pool.splice(index, 1);
      if (walk(rest.slice(token.length))) return true;
      pool.splice(index, 0, token);
    }
    return false;
  }
  return walk(answer);
}

if (problems.length) {
  console.error(problems.slice(0, 80).join("\n"));
  console.error("problems", problems.length);
  process.exit(1);
}

const bank = {};
for (const [word, rows] of Object.entries(examples)) {
  bank[word] = rows.map(([hanzi, pinyin, vi, th]) => ({ hanzi, pinyin, vi, th }));
}
writeFileSync("scripts/course-src/examples/l2.json", JSON.stringify(bank));

const lines = [];
lines.push(`import type { StudioArrange, StudioChip, StudioExample, StudioLine, StudioPack } from "./studio-pack";`);
lines.push("");
lines.push(`const C = ["#E23D2B", "#C98412", "#0F8F72", "#7C5CBF"];`);
lines.push("");
lines.push(`function chip(label: string, hint: string, index: number): StudioChip {`);
lines.push(`  return { label, hint, color: C[index % C.length] };`);
lines.push(`}`);
lines.push("");
lines.push(`function line(speaker: string, hanzi: string, pinyin: string, vi: string, th: string): StudioLine {`);
lines.push(`  return { speaker, hanzi, pinyin, vi, th };`);
lines.push(`}`);
lines.push("");
lines.push(`function example(hanzi: string, vi: string, th: string, image: string): StudioExample {`);
lines.push(`  return { hanzi, vi, th, image };`);
lines.push(`}`);
lines.push("");
lines.push(`function arrange(tokens: string[], answer: string, pinyin: string, vi: string): StudioArrange {`);
lines.push(`  return { tokens, answer, pinyin, vi };`);
lines.push(`}`);
lines.push("");
lines.push(`/** l2-01 through l2-24. Same studio shape as level 1.`);
lines.push(` * Clips belong in public/bai-khoa/<id>/line-01.webp … line-08.webp`);
lines.push(` * and the matching stills. Missing files stay a quiet placeholder. */`);
lines.push(`export const L2_PACKS: Record<string, StudioPack> = {`);
for (const clip of clips) {
  const pack = PACKS[clip.lesson];
  lines.push(`  "${clip.lesson}": {`);
  lines.push(`    lines: [`);
  clip.lines.forEach((row, index) => {
    lines.push(`      line(${JSON.stringify(row.speaker)}, ${JSON.stringify(row.zh)}, ${JSON.stringify(pack.py[index])}, ${JSON.stringify(row.vi)}, ${JSON.stringify(pack.th[index])}),`);
  });
  lines.push(`    ],`);
  lines.push(`    chips: [${pack.chips.map(([label, hint], index) => `chip(${JSON.stringify(label)}, ${JSON.stringify(hint)}, ${index})`).join(", ")}],`);
  lines.push(`    grammar: [`);
  for (const [hanzi, vi, th, imageWord] of pack.grammar) {
    const image = pictureFor(imageWord, vi);
    lines.push(`      example(${JSON.stringify(hanzi)}, ${JSON.stringify(vi)}, ${JSON.stringify(th)}, ${JSON.stringify(image)}),`);
  }
  lines.push(`    ],`);
  lines.push(`    arrangeMid: arrange(${JSON.stringify(pack.mid[1])}, ${JSON.stringify(pack.mid[0])}, ${JSON.stringify(pack.mid[2])}, ${JSON.stringify(pack.mid[3])}),`);
  lines.push(`    arrangeEnd: arrange(${JSON.stringify(pack.end[1])}, ${JSON.stringify(pack.end[0])}, ${JSON.stringify(pack.end[2])}, ${JSON.stringify(pack.end[3])}),`);
  lines.push(`  },`);
}
lines.push(`};`);
lines.push("");
writeFileSync("src/lib/studio-pack-l2.ts", lines.join("\n"));
console.log("examples", Object.keys(bank).length, "packs", clips.length);
