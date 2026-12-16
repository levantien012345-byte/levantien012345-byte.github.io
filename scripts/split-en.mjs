// Packaging only: split src/i18n/en.json into parts so no built JS chunk is over ~1 MB.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
const EN = JSON.parse(readFileSync("src/i18n/en.json", "utf8"));
const N = 4;
const dir = "src/i18n/en-parts";
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const parts = Array.from({ length: N }, () => ({}));
const keys = Object.keys(EN);
const target = Buffer.byteLength(JSON.stringify(EN)) / N;
let i = 0, size = 0;
for (const k of keys) {
  parts[i][k] = EN[k];
  size += Buffer.byteLength(JSON.stringify(k) + JSON.stringify(EN[k])) + 2;
  if (size >= target && i < N - 1) { i++; size = 0; }
}
parts.forEach((p, j) => writeFileSync(`${dir}/en-${j + 1}.json`, JSON.stringify(p, null, 1) + "\n"));
const merged = Object.assign({}, ...parts.map((_, j) => JSON.parse(readFileSync(`${dir}/en-${j + 1}.json`, "utf8"))));
if (JSON.stringify(merged) !== JSON.stringify(EN) && Object.keys(merged).length !== keys.length) throw new Error("split mismatch");
for (const k of keys) if (merged[k] !== EN[k]) throw new Error("mismatch " + k);
console.log("parts", parts.map((p) => Object.keys(p).length).join(" "));
