import { readdirSync, readFileSync, rmSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const root = new URL("..", import.meta.url).pathname;
const out = join(root, "out");
const marker = "self.TURBOPACK_ASSET_SUFFIX";

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

const resolveFrom = 'D("string"==typeof e?x(e):e.src).resolve()';
const resolveTo = '(function(u){var b=String(u).replace(/[?#].*$/,"");D(u).resolve();D(b).resolve()})("string"==typeof e?x(e):e.src)';
const closeFrom = '"loading"===document.readyState?document.addEventListener("DOMContentLoaded",M,!1):setTimeout(M)';
const closeTo = '(document.readyState==="complete"?setTimeout(M):window.addEventListener("load",function(){setTimeout(M)}))';

let patchedJs = 0;
let patchedHtml = 0;
for (const path of walk(out)) {
  if (path.endsWith(".js")) {
    const source = readFileSync(path, "utf8");
    let next = source;
    if (next.includes(resolveFrom)) next = next.replace(resolveFrom, resolveTo);
    if (next.includes(closeFrom)) next = next.replace(closeFrom, closeTo);
    if (next !== source) {
      writeFileSync(path, next);
      patchedJs += 1;
    }
  }
  if (path.endsWith(".html")) {
    const source = readFileSync(path, "utf8");
    if (source.includes(marker) || !source.includes("<head>")) continue;
    writeFileSync(path, source.replace("<head>", `<head><script>${marker}=""</script>`));
    patchedHtml += 1;
  }
}

const emojiDir = join(out, "icons/twemoji");
let droppedEmoji = 0;
try {
  droppedEmoji = readdirSync(emojiDir).length;
  rmSync(emojiDir, { recursive: true, force: true });
} catch {
  droppedEmoji = 0;
}

const audioDir = join(out, "audio");
const mp3s = readdirSync(audioDir).filter((name) => name.endsWith(".mp3")).sort();
const spans = {};
const chunks = [];
let offset = 0;
for (const name of mp3s) {
  const data = readFileSync(join(audioDir, name));
  spans[name.slice(0, -4)] = [offset, data.length];
  chunks.push(data);
  offset += data.length;
  unlinkSync(join(audioDir, name));
}
writeFileSync(join(audioDir, "vocab.bin.gz"), gzipSync(Buffer.concat(chunks), { level: 9 }));
writeFileSync(join(audioDir, "vocab-index.json"), JSON.stringify(spans));

const hanziPath = join(out, "hanzi.json");
writeFileSync(join(out, "hanzi.json.gz"), gzipSync(readFileSync(hanziPath), { level: 9 }));
unlinkSync(hanziPath);

console.log(`shipstatic fix: ${patchedJs} scripts, ${patchedHtml} pages, dropped ${droppedEmoji} emoji files, packed ${mp3s.length} clips`);
