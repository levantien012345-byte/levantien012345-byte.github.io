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

function packAudio(dir, binName, indexName) {
  let names = [];
  try {
    names = readdirSync(dir).filter((name) => name.endsWith(".mp3")).sort();
  } catch {
    return 0;
  }
  const spans = {};
  const chunks = [];
  let offset = 0;
  for (const name of names) {
    const data = readFileSync(join(dir, name));
    spans[name.slice(0, -4)] = [offset, data.length];
    chunks.push(data);
    offset += data.length;
    unlinkSync(join(dir, name));
  }
  if (!names.length) return 0;
  writeFileSync(join(dir, binName), gzipSync(Buffer.concat(chunks), { level: 9 }));
  writeFileSync(join(dir, indexName), JSON.stringify(spans));
  return names.length;
}

const audioDir = join(out, "audio");
const mp3s = packAudio(audioDir, "vocab.bin.gz", "vocab-index.json");
const slowPacked = packAudio(join(audioDir, "slow"), "vocab-slow.bin.gz", "vocab-slow-index.json");

const hanziPath = join(out, "hanzi.json");
writeFileSync(join(out, "hanzi.json.gz"), gzipSync(readFileSync(hanziPath), { level: 9 }));
unlinkSync(hanziPath);

console.log(`shipstatic fix: ${patchedJs} scripts, ${patchedHtml} pages, dropped ${droppedEmoji} emoji files, packed ${mp3s} clips, ${slowPacked} slow`);
