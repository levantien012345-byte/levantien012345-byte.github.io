/** Fail when a level 1–4 lesson points at a missing clip or picture. */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const sprite = readFileSync(join(root, "public/icons/twemoji.svg"), "utf8");
const problems = [];

for (const level of [1, 2, 3, 4]) {
  const course = JSON.parse(readFileSync(join(root, `public/course/level-${level}.json`), "utf8"));
  for (const lesson of course.lessons) {
    for (const part of lesson.parts) {
      for (const word of part.words ?? []) {
        if (word.image && !sprite.includes(`id="e-${word.image}"`)) problems.push(`${lesson.id} ${word.hanzi} missing sprite ${word.image}`);
      }
    }
    const dir = lesson.id === "l1-00" ? join(root, "public/bai-khoa") : join(root, "public/bai-khoa", lesson.id);
    if (!existsSync(dir)) {
      problems.push(`${lesson.id} missing clip folder`);
      continue;
    }
    const names = new Set(readdirSync(dir));
    const motions = [...names].filter((name) => /^line-\d+\.webp$/.test(name)).sort();
    if (!motions.length) problems.push(`${lesson.id} no motion clips`);
    for (const motion of motions) {
      const still = motion.replace(".webp", "-still.webp");
      if (!names.has(still)) problems.push(`${lesson.id} missing ${still}`);
    }
  }
}

console.log(`clip and picture paths, problems ${problems.length}`);
if (problems.length) {
  console.error(problems.slice(0, 30).join("\n"));
  process.exit(1);
}
