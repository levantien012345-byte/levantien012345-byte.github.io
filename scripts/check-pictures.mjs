import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const GENERIC = "1f4ac";
const problems = [];
for (const level of [1, 2, 3, 4]) {
  const course = JSON.parse(readFileSync(join(root, `public/course/level-${level}.json`), "utf8"));
  for (const lesson of course.lessons) {
    const words = lesson.parts.flatMap((part) => part.words ?? []);
    for (const word of words) {
      if (level === 4 || level === 1 || level === 2) continue;
      if (!word.image || word.image === GENERIC) problems.push(`${lesson.id} ${word.hanzi} generic`);
    }
    if (level === 4) continue;
    if (level === 1 || level === 2) {
      const seen = new Map();
      for (const word of words) {
        if (!word.image) continue;
        if (seen.has(word.image)) problems.push(`${lesson.id} ${seen.get(word.image)} & ${word.hanzi} share ${word.image}`);
        else seen.set(word.image, word.hanzi);
      }
      continue;
    }
    const exercise = words.filter((word) => word.image).slice(0, 4);
    const seen = new Map();
    for (const word of exercise) {
      if (seen.has(word.image)) problems.push(`${lesson.id} ${seen.get(word.image)} & ${word.hanzi} share ${word.image}`);
      else seen.set(word.image, word.hanzi);
    }
  }
}
if (problems.length) {
  console.error(`picture gaps ${problems.length}`);
  for (const line of problems.slice(0, 40)) console.error(line);
  process.exit(1);
}
console.log("pictures ok");
