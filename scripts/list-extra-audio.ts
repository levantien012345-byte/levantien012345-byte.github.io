/** Lists every Chinese text a listen button can speak, and which of them have no recording yet.
 *   npx tsx scripts/list-extra-audio.ts            prints counts per source
 *   npx tsx scripts/list-extra-audio.ts --write    writes tools/extra-audio-manifest.json (texts with no file)
 * Then: node scripts/rerecord-audio.mjs --missing  (records them) and node scripts/write-clip-ids.mjs. */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { allTopics } from "../src/lib/content";
import { CHAT_TOPICS, DM_OPENERS, DM_REPLIES, GUESS_WORDS, MOMENT_POSTS } from "../src/lib/chat-script";

const root = process.cwd();
const idOf = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 16);
const han = /[\u3400-\u9fff]/;
const sources = new Map<string, Set<string>>();
function add(source: string, text: string | undefined) {
  const value = text?.trim();
  if (!value || !han.test(value)) return;
  if (!sources.has(source)) sources.set(source, new Set());
  sources.get(source)!.add(value);
}

for (let level = 1; level <= 7; level += 1) {
  const data = JSON.parse(readFileSync(join(root, `public/course/level-${level}.json`), "utf8")) as { lessons: { grammar?: { examples?: { hanzi: string }[] }; parts: { words: { hanzi: string }[]; sentences: { hanzi: string }[] }[] }[] };
  for (const lesson of data.lessons) {
    for (const example of lesson.grammar?.examples ?? []) add(`grammar-l${level}`, example.hanzi);
    for (const part of lesson.parts) {
      for (const word of part.words) add(`words-l${level}`, word.hanzi);
      for (const sentence of part.sentences) add(`sentences-l${level}`, sentence.hanzi);
    }
  }
}
for (const topic of allTopics) {
  for (const word of topic.words) {
    add("topics-words", word.hanzi);
    add("topics-examples", word.example.hanzi);
  }
  for (const line of topic.dialogue.lines) add("topics-dialogue", line.hanzi);
}
for (const topic of CHAT_TOPICS) {
  for (const key of Object.keys(topic) as (keyof typeof topic)[]) {
    const value = topic[key] as unknown;
    if (Array.isArray(value)) for (const item of value as { hanzi?: string }[]) add("chat", item?.hanzi);
  }
}
for (const word of GUESS_WORDS) { add("chat", word.hanzi); add("chat", word.clue.hanzi); for (const option of word.options) add("chat", option); }
for (const post of MOMENT_POSTS) add("chat", post.hanzi);
for (const lines of Object.values(DM_OPENERS)) for (const line of lines) add("chat", line.hanzi);
for (const line of DM_REPLIES) add("chat", line.hanzi);
const intro = readFileSync(join(root, "src/components/intro-stage.tsx"), "utf8");
for (const match of intro.matchAll(/\bhanzi: "([^"]+)"/g)) add("intro-stage", match[1]);
for (const file of ["src/lib/studio-pack.ts", "src/lib/studio-pack-l1-rest.ts"]) {
  for (const match of readFileSync(join(root, file), "utf8").matchAll(/(?:hanzi|zh): "([^"]+)"/g)) add("studio-pack", match[1]);
}

const missing = new Map<string, string>();
for (const [source, set] of sources) {
  let absent = 0;
  for (const text of set) {
    if (!existsSync(join(root, "public/audio", `${idOf(text)}.mp3`))) { absent += 1; missing.set(idOf(text), text); }
  }
  console.log(`${source.padEnd(18)} texts ${String(set.size).padStart(5)}  no mp3 ${String(absent).padStart(5)}`);
}
console.log(`unique missing: ${missing.size}`);
if (process.argv.includes("--write")) {
  writeFileSync(join(root, "tools/extra-audio-manifest.json"), JSON.stringify([...missing].map(([id, text]) => ({ id, text })), null, 0));
  console.log("wrote tools/extra-audio-manifest.json");
}
