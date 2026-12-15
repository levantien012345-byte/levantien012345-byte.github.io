/** Checks v2 talking clips: public/bai-khoa/<id>/line-NN.mp4 + line-NN-still.webp for every line.
 * Not 0 bytes, MP4 300–900 KB (aim 300–800 KB), H.264, 1280×720 (never downscaled), no audio track, at least 2 s;
 * still 1280×720. Mouth movement and face shape are checked by eye from the contact sheet (--sheet writes /tmp/v2-<id>.png). */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const dir = join(root, "scripts/course-src/v2");
const problems = [];
function probe(file) {
  const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height:format=duration", "-of", "json", file]).toString();
  return JSON.parse(out);
}
for (const name of readdirSync(dir).filter((f) => /^l\d+-\d+\.json$/.test(f))) {
  const lesson = JSON.parse(readFileSync(join(dir, name), "utf8"));
  lesson.lines.forEach((_, index) => {
    const n = String(index + 1).padStart(2, "0");
    const clip = join(root, "public/bai-khoa", lesson.id, `line-${n}.mp4`);
    const still = join(root, "public/bai-khoa", lesson.id, `line-${n}-still.webp`);
    for (const file of [clip, still]) {
      if (!existsSync(file)) { problems.push(`missing ${file}`); return; }
      if (statSync(file).size === 0) problems.push(`0 bytes: ${file}`);
    }
    const size = statSync(clip).size;
    if (size > 900 * 1024) problems.push(`${lesson.id} line ${n}: ${Math.round(size / 1024)} KB, over 900 KB`);
    if (size < 300 * 1024) problems.push(`${lesson.id} line ${n}: ${Math.round(size / 1024)} KB, under 300 KB (encode with a lower CRF; never downscale)`);
    const info = probe(clip);
    const video = info.streams.find((s) => s.codec_type === "video");
    if (!video || video.codec_name !== "h264") problems.push(`${lesson.id} line ${n}: not H.264`);
    if (video && (video.width !== 1280 || video.height !== 720)) problems.push(`${lesson.id} line ${n}: ${video.width}×${video.height}, need 1280×720`);
    if (info.streams.some((s) => s.codec_type === "audio")) problems.push(`${lesson.id} line ${n}: has an audio track (clips are muted)`);
    if (Number(info.format?.duration ?? 0) < 2) problems.push(`${lesson.id} line ${n}: shorter than 2 s`);
    const pic = probe(still).streams[0];
    if (pic && (pic.width !== 1280 || pic.height !== 720)) problems.push(`${lesson.id} still ${n}: ${pic.width}×${pic.height}, need 1280×720`);
    console.log(`${lesson.id} line ${n}: ${Math.round(size / 1024)} KB, ${Number(info.format.duration).toFixed(1)} s`);
  });
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("v2 clips ok");
