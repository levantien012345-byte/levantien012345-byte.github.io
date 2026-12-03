/** Record missing level 1 bài khóa lines.
 * public/audio/<sha256 utf8 hex[:16]>.mp3
 * Voice: zh-CN-XiaoxiaoNeural. Existing files are left alone. */

import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const texts = new Set();

function add(text) {
  const value = text?.trim();
  if (value && /[\u3400-\u9fff]/.test(value)) texts.add(value);
}

for (const file of ["src/lib/studio-pack.ts", "src/lib/studio-pack-l1-rest.ts"]) {
  const source = readFileSync(join(root, file), "utf8");
  for (const match of source.matchAll(/line\("[^"]+", "([^"]+)"/g)) add(match[1]);
}
const intro = readFileSync(join(root, "src/components/intro-stage.tsx"), "utf8");
const block = intro.slice(intro.indexOf("const DIALOGUE"), intro.indexOf("const RATES"));
for (const match of block.matchAll(/hanzi: "([^"]+)"/g)) add(match[1]);

function idOf(text) {
  return createHash("sha256").update(text).digest("hex").slice(0, 16);
}

const jobs = [...texts].flatMap((text) => {
  const dest = join(root, "public/audio", `${idOf(text)}.mp3`);
  return existsSync(dest) ? [] : [{ text, dest, rate: "+0%" }];
});
console.log(JSON.stringify({ lines: texts.size, jobs: jobs.length }));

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
        if (done % 40 === 0) console.log(`recorded ${done}/${jobs.length}`);
        break;
      } catch (error) {
        if (attempt === 4) {
          failed += 1;
          console.error("FAIL", job.text, error.message);
        } else await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
      }
    }
  }
}
await Promise.all(Array.from({ length: workers }, () => worker()));
console.log(JSON.stringify({ recorded: done, failed }));
if (failed) process.exitCode = 1;
