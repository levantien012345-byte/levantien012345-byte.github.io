/** Fail when a level 3 word, sentence, or tappable token has no normal or slow mp3. */

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const manifestPath = join(root, "tools/l3-audio-manifest.json");
if (!existsSync(manifestPath)) {
  console.error("missing tools/l3-audio-manifest.json");
  process.exit(1);
}
const rows = JSON.parse(readFileSync(manifestPath, "utf8"));
const idFile = readFileSync(join(root, "src/lib/vocab-clip-ids.ts"), "utf8");
const slowFile = readFileSync(join(root, "src/lib/slow-clip-ids.ts"), "utf8");
const missing = [];
for (const row of rows) {
  const id = createHash("sha256").update(row.text).digest("hex").slice(0, 16);
  if (id !== row.id) missing.push(`${row.text} id`);
  if (!existsSync(join(root, "public/audio", `${id}.mp3`))) missing.push(`normal ${id} ${row.text}`);
  if (!existsSync(join(root, "public/audio/slow", `${id}.mp3`))) missing.push(`slow ${id} ${row.text}`);
  if (!idFile.includes(`"${id}"`)) missing.push(`normal set ${id}`);
  if (!slowFile.includes(`"${id}"`)) missing.push(`slow set ${id}`);
}
console.log(`level 3 speech strings ${rows.length}, missing ${missing.length}`);
if (missing.length) {
  console.error(missing.slice(0, 30).join("\n"));
  process.exit(1);
}
