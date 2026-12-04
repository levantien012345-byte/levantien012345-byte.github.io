/** Every level 4 string that can be shown or tapped needs a normal and a slow mp3. */

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const manifestPath = join(root, "tools/l4-audio-manifest.json");
if (!existsSync(manifestPath)) {
  console.error("missing tools/l4-audio-manifest.json");
  process.exit(1);
}
const rows = JSON.parse(readFileSync(manifestPath, "utf8"));
const idFile = readFileSync(join(root, "src/lib/vocab-clip-ids.ts"), "utf8");
const slowFile = readFileSync(join(root, "src/lib/slow-clip-ids.ts"), "utf8");
const missing = [];
for (const row of rows) {
  const id = createHash("sha256").update(row.text).digest("hex").slice(0, 16);
  if (id !== row.id) missing.push(`${row.text} id`);
  if (!existsSync(join(root, "public/audio", `${id}.mp3`))) missing.push(`normal ${id}`);
  if (!existsSync(join(root, "public/audio/slow", `${id}.mp3`))) missing.push(`slow ${id}`);
  if (!idFile.includes(`"${id}"`)) missing.push(`normal set ${id}`);
  if (!slowFile.includes(`"${id}"`)) missing.push(`slow set ${id}`);
}
console.log(`level 4 speech strings ${rows.length}, missing ${missing.length}`);
if (missing.length) {
  console.error(missing.slice(0, 20).join("\n"));
  process.exit(1);
}
