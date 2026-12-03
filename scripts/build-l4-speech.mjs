/** Record every level 4 Chinese string that can be shown or tapped.
 * Normal file: public/audio/<sha256 utf8 hex[:16]>.mp3
 * Slow file: public/audio/slow/<id>.mp3
 * Voice: zh-CN-XiaoxiaoNeural. Slow rate is -40%. */

import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { segmentWithExtra } from "../src/lib/intro-lexicon.ts";

const root = process.cwd();
const course = JSON.parse(readFileSync(join(root, "public/course/level-4.json"), "utf8"));
const pack = readFileSync(join(root, "src/lib/studio-pack-l4.ts"), "utf8");
const byText = new Map();

function add(text, lesson) {
  const value = text?.trim();
  if (!value || !/[\u3400-\u9fff]/.test(value)) return;
  const row = byText.get(value) ?? { text: value, lessons: new Set() };
  if (lesson) row.lessons.add(lesson);
  byText.set(value, row);
}

function take(text, lexicon, lesson) {
  add(text, lesson);
  for (const part of segmentWithExtra(text, lexicon)) {
    if (/[\u3400-\u9fff]/.test(part.text)) add(part.text, lesson);
  }
}

for (const lesson of course.lessons) {
  const number = Number(lesson.id.split("-")[1]);
  const words = lesson.parts.flatMap((part) => part.words ?? []);
  const lexicon = words.map((word) => word.hanzi);
  for (const word of words) {
    add(word.hanzi, number);
    for (const example of word.examples ?? []) take(example.hanzi, lexicon, number);
  }
  for (const part of lesson.parts) {
    for (const sentence of part.sentences ?? []) take(sentence.hanzi, lexicon, number);
  }
  if (lesson.reading?.hanzi) take(lesson.reading.hanzi, lexicon, number);
  for (const example of lesson.grammar?.examples ?? []) take(example.hanzi, lexicon, number);
}
let studioLesson = 0;
for (const line of pack.split("\n")) {
  const header = line.match(/"(l4-\d+)"/);
  if (header) studioLesson = Number(header[1].split("-")[1]);
  for (const match of line.matchAll(/"([^"\n]*[\u3400-\u9fff][^"\n]*)"/g)) {
    if (match[1].startsWith("l4-")) continue;
    take(match[1], [], studioLesson || undefined);
  }
}

function idOf(text) {
  return createHash("sha256").update(text).digest("hex").slice(0, 16);
}

const rows = [...byText.values()].map((row) => ({
  id: idOf(row.text),
  text: row.text,
  lessons: [...row.lessons].sort((a, b) => a - b),
}));
writeFileSync(join(root, "tools/l4-audio-manifest.json"), JSON.stringify(rows));

mkdirSync(join(root, "public/audio/slow"), { recursive: true });
const jobs = [];
for (const row of rows) {
  const normal = join(root, "public/audio", `${row.id}.mp3`);
  const slow = join(root, "public/audio/slow", `${row.id}.mp3`);
  if (!existsSync(normal)) jobs.push({ ...row, rate: "+0%", dest: normal });
  if (!existsSync(slow)) jobs.push({ ...row, rate: "-40%", dest: slow });
}
console.log(JSON.stringify({ strings: rows.length, jobs: jobs.length }));

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "ignore", "pipe"] });
    let error = "";
    child.stderr.on("data", (chunk) => {
      error += chunk.toString();
    });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${code} ${error.slice(0, 240)}`));
    });
  });
}

async function record(job) {
  const tmp = `${job.dest}.edge.mp3`;
  const textFile = `${job.dest}.txt`;
  writeFileSync(textFile, job.text);
  try {
    await run("edge-tts", ["--voice", "zh-CN-XiaoxiaoNeural", `--rate=${job.rate}`, "--file", textFile, "--write-media", tmp, "--no-progress"]);
    await run("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-ac", "1", "-b:a", "24k", job.dest]);
  } finally {
    if (existsSync(textFile)) unlinkSync(textFile);
    if (existsSync(tmp)) unlinkSync(tmp);
  }
}

const workers = 6;
let cursor = 0;
let done = 0;
let failed = 0;
async function worker() {
  while (cursor < jobs.length) {
    const job = jobs[cursor];
    cursor += 1;
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      try {
        await record(job);
        done += 1;
        if (done % 50 === 0) console.log(`recorded ${done}/${jobs.length}`);
        break;
      } catch (error) {
        if (attempt === 4) {
          failed += 1;
          console.error("FAIL", job.id, job.rate, error.message);
        } else {
          await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
        }
      }
    }
  }
}
await Promise.all(Array.from({ length: workers }, () => worker()));
console.log(JSON.stringify({ recorded: done, failed }));
if (failed) process.exitCode = 1;
