/** Record missing level 2 normal and slow lines.
 * Normal: public/audio/<id>.mp3
 * Slow: public/audio/slow/<id>.mp3 at -40%.
 * Voice: zh-CN-XiaoxiaoNeural. Existing files stay. */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const rows = JSON.parse(readFileSync(join(root, "tools/l2-audio-manifest.json"), "utf8"));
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
        if (done % 80 === 0) console.log(`recorded ${done}/${jobs.length}`);
        break;
      } catch (error) {
        if (attempt === 4) {
          failed += 1;
          console.error("FAIL", job.id, job.rate, error.message);
        } else await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
      }
    }
  }
}
await Promise.all(Array.from({ length: workers }, () => worker()));
console.log(JSON.stringify({ recorded: done, failed }));
if (failed) process.exitCode = 1;
