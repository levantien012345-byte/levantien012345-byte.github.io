/** Phân tích notes for every level 1 word and every tappable token. */

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lookupGloss, segmentWithExtra } from "../src/lib/intro-lexicon";

const root = process.cwd();
const course = JSON.parse(readFileSync(join(root, "public/course/level-1.json"), "utf8"));

const labels = [
  ["danh từ", "Danh từ", "คำนาม", "Có thể làm chủ ngữ hoặc đứng sau động từ"],
  ["động từ", "Động từ", "คำกริยา", "Làm vị ngữ"],
  ["tính từ", "Tính từ", "คำคุณศัพท์", "Bổ nghĩa cho danh từ hoặc đứng sau chủ ngữ"],
  ["phó từ", "Phó từ", "คำวิเศษณ์", "Đứng trước động từ hoặc tính từ"],
  ["số từ", "Số từ", "คำบอกจำนวน", "Đứng trước lượng từ hoặc danh từ"],
  ["lượng từ", "Lượng từ", "ลักษณนาม", "Đứng giữa số và danh từ"],
  ["giới từ", "Giới từ", "คำบุพบท", "Đưa danh từ vào vai trò phụ"],
  ["liên từ", "Liên từ", "คำเชื่อม", "Nối hai vế trong câu"],
  ["trợ từ", "Trợ từ", "คำช่วย", "Đứng sau cụm nó bổ nghĩa"],
  ["thán từ", "Thán từ", "คำอุทาน", "Đứng đầu câu để tỏ thái độ"],
  ["đại từ", "Đại từ", "คำสรรพนาม", "Thay cho người hoặc vật đã nhắc"],
];

function pattern(pos: string) {
  const found = labels.find(([name]) => pos.includes(name));
  return found ?? [pos || "từ", pos || "Từ", "คำ", "Đứng trong câu"];
}

type Example = { hanzi: string; pinyin: string; vi: string; th: string };
type Note = { usage: string; usageTh: string; examples: Example[] };

const texts = new Set<string>();
function add(text?: string) {
  const value = text?.trim();
  if (value && /[\u3400-\u9fff]/.test(value)) texts.add(value);
}

const sentenceBank: { hanzi: string; pinyin: string; vi: string; th: string }[] = [];
const notes: Record<string, Note> = {};

function remember(example: { hanzi: string; pinyin: string; meaning?: { vi: string; th: string }; vi?: string; th?: string }) {
  const vi = example.meaning?.vi ?? example.vi ?? "";
  const th = example.meaning?.th ?? example.th ?? vi;
  if (!example.hanzi || !vi) return;
  sentenceBank.push({ hanzi: example.hanzi, pinyin: example.pinyin, vi, th });
  add(example.hanzi);
}

for (const lesson of course.lessons) {
  const lexicon = lesson.parts.flatMap((part: { words: { hanzi: string }[] }) => part.words.map((word: { hanzi: string }) => word.hanzi));
  for (const part of lesson.parts) {
    for (const word of part.words) {
      add(word.hanzi);
      const [, viLabel, thLabel, role] = pattern(word.pos || "");
      const sample = word.examples?.[0]?.hanzi ?? word.hanzi;
      notes[word.hanzi] = {
        usage: `${viLabel} chỉ “${word.meaning.vi}”. ${role}, như trong “${sample}”.`,
        usageTh: `${thLabel} หมายถึง “${word.meaning.th}” ใช้ในประโยคเช่น “${sample}”`,
        examples: (word.examples ?? []).slice(0, 2).map((example: { hanzi: string; pinyin: string; meaning: { vi: string; th: string } }) => ({
          hanzi: example.hanzi,
          pinyin: example.pinyin,
          vi: example.meaning.vi,
          th: example.meaning.th,
        })),
      };
      for (const example of word.examples ?? []) remember(example);
      for (const example of word.examples ?? []) {
        for (const partToken of segmentWithExtra(example.hanzi, lexicon)) add(partToken.text);
      }
    }
    for (const sentence of part.sentences ?? []) {
      remember(sentence);
      for (const partToken of segmentWithExtra(sentence.hanzi, lexicon)) add(partToken.text);
    }
  }
}

const intro = readFileSync(join(root, "src/components/intro-stage.tsx"), "utf8");
const block = intro.slice(intro.indexOf("const DIALOGUE"), intro.indexOf("const RATES"));
for (const match of block.matchAll(/hanzi: "([^"]+)"/g)) {
  add(match[1]);
  for (const partToken of segmentWithExtra(match[1], [])) add(partToken.text);
}
for (const file of ["src/lib/studio-pack.ts", "src/lib/studio-pack-l1-rest.ts"]) {
  const source = readFileSync(join(root, file), "utf8");
  for (const match of source.matchAll(/line\("[^"]+", "([^"]+)"/g)) {
    add(match[1]);
    for (const partToken of segmentWithExtra(match[1], [])) add(partToken.text);
  }
}

for (const token of [...texts]) {
  if (notes[token] || !/[\u3400-\u9fff]/.test(token) || token.length > 6) continue;
  const gloss = lookupGloss(token);
  const fromBank = sentenceBank.find((line) => line.hanzi.includes(token) && line.hanzi !== token);
  const glossExamples = (gloss?.examples ?? []).slice(0, 2).map((example) => ({
    hanzi: example.hanzi,
    pinyin: example.pinyin,
    vi: example.vi,
    th: example.vi,
  }));
  const examples = glossExamples.length ? glossExamples : fromBank ? [fromBank] : gloss ? [{
    hanzi: `${token}。`,
    pinyin: `${gloss.pinyin}。`,
    vi: gloss.vi,
    th: gloss.th || gloss.vi,
  }] : [];
  for (const example of examples) add(example.hanzi);
  notes[token] = {
    usage: gloss?.usage || `${gloss?.pos || "Từ"} “${token}” nghĩa là “${gloss?.vi || token}”.`,
    usageTh: gloss?.th || gloss?.vi || token,
    examples,
  };
}

const body = Object.entries(notes).map(([hanzi, note]) => `  ${JSON.stringify(hanzi)}: ${JSON.stringify(note)},`).join("\n");
writeFileSync(
  join(root, "src/lib/l1-notes.ts"),
  `/** Prewritten Phân tích notes for level 1. No network lookup. */\nimport type { WordNote } from "./l3-01-notes";\n\nexport const L1_NOTES: Record<string, WordNote> = {\n${body}\n};\n`,
);

const rows = [...texts].sort().map((text) => ({
  id: createHash("sha256").update(text).digest("hex").slice(0, 16),
  text,
}));
writeFileSync(join(root, "tools/l1-audio-manifest.json"), JSON.stringify(rows));
console.log(JSON.stringify({ notes: Object.keys(notes).length, strings: rows.length }));
