/** Re-record clips with the full-band encoder, and record clips that do not exist yet.
 *
 *   node scripts/rerecord-audio.mjs              re-record every clip still stored below 40 kbps (the old 24k batch)
 *   node scripts/rerecord-audio.mjs --missing    also record texts in tools/*-audio-manifest.json / tools/extra-audio-manifest.json with no file
 *   node scripts/rerecord-audio.mjs --only-l1    limit to level 1 texts (manifest l1 + bài khóa lines)
 *
 * public/audio/<sha256(text)[:16]>.mp3 (normal, +0%) and public/audio/slow/<id>.mp3 (-40%). Same text = same file name,
 * so files are replaced in place. Voice: zh-CN-XiaoxiaoNeural. Needs `edge-tts` and `ffmpeg` on PATH. */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { encodeClip, run } from "./lib/clip-encode.mjs";
import { mp3Kbps as kbps } from "./lib/mp3-bitrate.mjs";

const root = process.cwd();
const args = new Set(process.argv.slice(2));
const idOf = (text) => createHash("sha256").update(text).digest("hex").slice(0, 16);
const json = (file) => JSON.parse(readFileSync(join(root, file), "utf8"));

/** id -> text, with the levels it belongs to. */
const texts = new Map();
function add(text, level) {
  const value = text?.trim();
  if (!value || !/[\u3400-\u9fff]/.test(value)) return;
  const id = idOf(value);
  const entry = texts.get(id) ?? { text: value, levels: new Set() };
  entry.levels.add(level);
  texts.set(id, entry);
}
for (const level of [1, 2, 3, 4]) {
  for (const row of json(`tools/l${level}-audio-manifest.json`)) add(row.text, level);
}
for (const level of [2, 3, 4]) {
  for (const row of json(`tools/tts-manifest-l${level}.json`)) add(row.text, level);
  for (const scene of json(`tools/clips-l${level}.json`)) for (const line of scene.lines) add(line.zh, level);
}
for (const file of ["src/lib/studio-pack.ts", "src/lib/studio-pack-l1-rest.ts"]) {
  for (const match of readFileSync(join(root, file), "utf8").matchAll(/line\("[^"]+", "([^"]+)"/g)) add(match[1], 1);
}
const intro = readFileSync(join(root, "src/components/intro-stage.tsx"), "utf8");
for (const match of intro.slice(intro.indexOf("const DIALOGUE"), intro.indexOf("const RATES")).matchAll(/hanzi: "([^"]+)"/g)) add(match[1], 1);
const extra = join(root, "tools/extra-audio-manifest.json");
if (existsSync(extra)) for (const row of json("tools/extra-audio-manifest.json")) add(row.text, 0);

const dirs = { normal: join(root, "public/audio"), slow: join(root, "public/audio/slow") };
mkdirSync(dirs.slow, { recursive: true });
const jobs = [];
const stats = { lowFound: 0, unknownText: [] };
for (const [kind, dir] of Object.entries(dirs)) {
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".mp3")) continue;
    const id = name.slice(0, -4);
    const file = join(dir, name);
    if (kbps(file) >= 40) continue;
    stats.lowFound += 1;
    const entry = texts.get(id);
    if (!entry) { stats.unknownText.push(`${kind}/${id}`); continue; }
    if (args.has("--only-l1") && !entry.levels.has(1)) continue;
    jobs.push({ id, text: entry.text, dest: file, rate: kind === "slow" ? "-40%" : "+0%", levels: [...entry.levels] });
  }
}
if (args.has("--missing")) {
  for (const [id, entry] of texts) {
    if (args.has("--only-l1") && !entry.levels.has(1)) continue;
    if (!existsSync(join(dirs.normal, `${id}.mp3`))) jobs.push({ id, text: entry.text, dest: join(dirs.normal, `${id}.mp3`), rate: "+0%", levels: [...entry.levels] });
  }
}
console.log(JSON.stringify({ texts: texts.size, lowBitrateFound: stats.lowFound, unknownText: stats.unknownText.length, jobs: jobs.length }));
if (args.has("--list")) {
  writeFileSync("/tmp/rerecord-jobs.json", JSON.stringify(jobs));
  process.exit(0);
}

async function record(job) {
  const tmp = `${job.dest}.edge.mp3`;
  const textFile = `${job.dest}.txt`;
  const next = `${job.dest}.new.mp3`;
  writeFileSync(textFile, job.text);
  try {
    await run("edge-tts", ["--voice", "zh-CN-XiaoxiaoNeural", `--rate=${job.rate}`, "--file", textFile, "--write-media", tmp, "--no-progress"]);
    await encodeClip(tmp, next);
    renameSync(next, job.dest);
  } finally {
    for (const file of [textFile, tmp, next]) if (existsSync(file)) unlinkSync(file);
  }
}

const workers = Number(process.env.WORKERS ?? 8);
let cursor = 0;
let done = 0;
let failed = 0;
async function worker() {
  while (cursor < jobs.length) {
    const job = jobs[cursor];
    cursor += 1;
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      try {
        await record(job);
        done += 1;
        if (done % 100 === 0) console.log(`recorded ${done}/${jobs.length}`);
        break;
      } catch (error) {
        if (attempt === 5) {
          failed += 1;
          console.error("FAIL", job.id, job.rate, error.message);
        } else await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      }
    }
  }
}
await Promise.all(Array.from({ length: workers }, () => worker()));
console.log(JSON.stringify({ recorded: done, failed }));
if (failed) process.exitCode = 1;
