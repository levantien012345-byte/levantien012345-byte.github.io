/** Prewritten Phân tích notes for every level 4 word. No network lookup. */

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const course = JSON.parse(readFileSync(join(root, "public/course/level-4.json"), "utf8"));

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

function pattern(pos) {
  const found = labels.find(([name]) => pos.includes(name));
  return found ?? [pos || "từ", pos || "Từ", "คำ", "Đứng trong câu"];
}

const notes = {};
for (const lesson of course.lessons) {
  for (const part of lesson.parts) {
    for (const word of part.words ?? []) {
      const [ , viLabel, thLabel, role] = pattern(word.pos);
      const sample = word.examples?.[0]?.hanzi ?? word.hanzi;
      const vi = word.meaning.vi;
      const th = word.meaning.th;
      notes[word.hanzi] = {
        usage: `${viLabel} chỉ “${vi}”. ${role}, như trong “${sample}”.`,
        usageTh: `${thLabel} หมายถึง “${th}” ใช้ในประโยคเช่น “${sample}”`,
        examples: (word.examples ?? []).slice(0, 2).map((example) => ({
          hanzi: example.hanzi,
          pinyin: example.pinyin,
          vi: example.meaning.vi,
          th: example.meaning.th,
        })),
      };
    }
  }
}

const body = Object.entries(notes).map(([hanzi, note]) => `  ${JSON.stringify(hanzi)}: ${JSON.stringify(note)},`).join("\n");
const source = `/** Prewritten Phân tích notes for level 4. No network lookup. */\nimport type { WordNote } from "./l3-01-notes";\n\nexport const L4_NOTES: Record<string, WordNote> = {\n${body}\n};\n`;
writeFileSync(join(root, "src/lib/l4-notes.ts"), source);
console.log("notes", Object.keys(notes).length);
