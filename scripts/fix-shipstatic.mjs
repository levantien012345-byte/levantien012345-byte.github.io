import { readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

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

console.log(`shipstatic fix: ${patchedJs} scripts, ${patchedHtml} pages, dropped ${droppedEmoji} emoji files`);
