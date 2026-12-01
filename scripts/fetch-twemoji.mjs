import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const dir = join(root, "public/icons/twemoji");
mkdirSync(dir, { recursive: true });
const codes = new Set();
for (const file of readdirSync(join(root, "public/course"))) {
  if (!file.endsWith(".json")) continue;
  const data = JSON.parse(readFileSync(join(root, "public/course", file), "utf8"));
  for (const lesson of data.lessons ?? []) {
    for (const part of lesson.parts ?? []) {
      for (const word of part.words ?? []) {
        if (word.image) codes.add(word.image);
        for (const example of word.examples ?? []) if (example.image) codes.add(example.image);
      }
    }
  }
}

let fetched = 0;
const missing = [];
for (const code of codes) {
  const path = join(dir, `${code}.svg`);
  if (existsSync(path)) continue;
  const url = `https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/${code}.svg`;
  const response = await fetch(url);
  if (!response.ok) {
    missing.push(code);
    continue;
  }
  writeFileSync(path, Buffer.from(await response.arrayBuffer()));
  fetched += 1;
}
console.log(`twemoji ${codes.size} codes, fetched ${fetched}, missing ${missing.length}`);
if (missing.length) console.log(missing.join(" "));
if (missing.length) process.exitCode = 1;

const symbols = readdirSync(dir)
  .filter((file) => file.endsWith(".svg"))
  .map((file) => {
    const id = file.slice(0, -4);
    const raw = readFileSync(join(dir, file), "utf8");
    const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
    return `<symbol id="e-${id}" viewBox="0 0 36 36">${inner}</symbol>`;
  });
writeFileSync(join(root, "public/icons/twemoji.svg"), `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join("")}</svg>`);
