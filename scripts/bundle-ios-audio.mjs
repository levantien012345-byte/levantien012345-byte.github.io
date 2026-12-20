/**
 * iOS store build: bundle the lesson audio inside the app.
 * `next build` + fix-shipstatic packs every /audio mp3 into vocab.bin.gz / vocab-slow.bin.gz and deletes the mp3s,
 * and the old store workflow then deleted all of out/audio, so the app had to stream audio from GitHub Pages,
 * where the v2 lesson clips and the 49 intro clips are missing.
 * This step restores, from public/audio:
 *   - the 49 intro clips            out/audio/intro/*.mp3
 *   - the v2 course clips (V2_AUDIO_IDS, normal + slow) out/audio/<id>.mp3 and out/audio/slow/<id>.mp3
 * and removes the packed duplicates (vocab.bin.gz, vocab-slow.bin.gz and their index files), which the app does not
 * read unless NEXT_PUBLIC_VOCAB_PACK=1. The small karaoke timing files (/audio/<id>.json) stay.
 * Run with NEXT_PUBLIC_V2_LOCAL_MEDIA=1 so the app plays these files from the app itself.
 */
import { copyFileSync, existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const pub = join(root, "public/audio");
const out = join(root, "out/audio");

const media = readFileSync(join(root, "src/lib/v2-media.ts"), "utf8");
const idsBlock = media.slice(media.indexOf("V2_AUDIO_IDS"), media.indexOf("V2_CLIP_LESSONS"));
const ids = [...idsBlock.matchAll(/"([0-9a-f]{16})"/g)].map((m) => m[1]);
if (ids.length !== 1005) throw new Error(`Expected 1005 v2 audio ids, found ${ids.length}`);

let restored = 0;
for (const dir of ["", "slow"]) {
  for (const id of ids) {
    const from = join(pub, dir, id + ".mp3");
    if (!existsSync(from)) throw new Error("Missing public audio " + from);
    copyFileSync(from, join(out, dir, id + ".mp3"));
    restored += 1;
  }
}

const introFrom = join(pub, "intro");
const introNames = readdirSync(introFrom).filter((n) => n.endsWith(".mp3"));
for (const name of introNames) copyFileSync(join(introFrom, name), join(out, "intro", name));

for (const packed of ["vocab.bin.gz", "vocab-index.json", "slow/vocab-slow.bin.gz", "slow/vocab-slow-index.json"]) {
  rmSync(join(out, packed), { force: true });
}

const count = (dir) => readdirSync(dir).filter((n) => n.endsWith(".mp3")).length;
const top = count(out);
const slow = count(join(out, "slow"));
const intro = count(join(out, "intro"));
if (top !== 1005 || slow !== 1005 || intro !== 49) throw new Error(`Unexpected bundle: ${top} normal, ${slow} slow, ${intro} intro`);
let bytes = 0;
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else bytes += statSync(p).size; } };
walk(out);
console.log(`iOS audio bundle: ${top} normal + ${slow} slow v2 clips + ${intro} intro clips, out/audio ${(bytes / 1e6).toFixed(1)} MB`);
