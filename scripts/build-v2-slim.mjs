/** Packaging only: copy scripts/course-src/v2/<id>.json to src/data/v2/<id>.json without the fields the app never reads
 * (characters[].look and the English "en" strings; English UI text comes from src/i18n/en.json), so the main JS chunk stays
 * under the ~1.1 MB deploy upload limit. Run after editing any v2 source (build-v2-audio.mjs runs it too). */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const root = process.cwd();
const src = join(root, "scripts/course-src/v2");
const out = join(root, "src/data/v2");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const strip = (value) => {
  if (Array.isArray(value)) return value.map(strip);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).filter(([key]) => key !== "en" && key !== "look").map(([key, v]) => [key, strip(v)]));
  return value;
};
let count = 0;
for (const name of readdirSync(src).filter((f) => /^l\d+-\d+\.json$/.test(f))) {
  const lesson = JSON.parse(readFileSync(join(src, name), "utf8"));
  writeFileSync(join(out, name), JSON.stringify(strip(lesson)) + "\n");
  count += 1;
}
console.log("v2 slim", count);
