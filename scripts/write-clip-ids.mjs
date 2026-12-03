/** Rebuild the id sets from the mp3 files on disk. */

import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

function writeSet(dir, name, comment) {
  const ids = readdirSync(dir).filter((file) => file.endsWith(".mp3")).map((file) => file.slice(0, -4)).sort();
  const body = ids.map((id) => `  "${id}",`).join("\n");
  writeFileSync(join(root, "src/lib", name), `/** ${comment} */\nexport const ${name === "vocab-clip-ids.ts" ? "VOCAB_CLIP_IDS" : "SLOW_CLIP_IDS"} = new Set<string>([\n${body}\n]);\n`);
  console.log(name, ids.length);
}

writeSet(join(root, "public/audio"), "vocab-clip-ids.ts", "Ids shipped for Từ vựng. Missing ids are not requested.");
writeSet(join(root, "public/audio/slow"), "slow-clip-ids.ts", "Ids with a slow recording. Missing ids fall back to device speech.");
