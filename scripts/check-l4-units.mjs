/** Every level 4 word, in every round, needs a learn card, one spoken sentence, and one game. */

import { readFileSync } from "node:fs";
import { planUsageRounds } from "../src/lib/vocab-rounds.ts";

const course = JSON.parse(readFileSync(new URL("../public/course/level-4.json", import.meta.url), "utf8"));
const missing = [];
let cards = 0;
for (const lesson of course.lessons) {
  const words = lesson.parts.flatMap((part) => part.words);
  const steps = planUsageRounds(words);
  for (let round = 1; round <= 5; round += 1) {
    const chunk = words.slice((round - 1) * 5, round * 5);
    for (const word of chunk) {
      cards += 1;
      const unit = steps.filter((step) => step.round === round && step.wordId === word.id && (step.kind === "learn" || step.kind === "usage" || step.id.startsWith(`q-${round}-`)));
      const usage = unit.find((step) => step.kind === "usage");
      const quiz = unit.find((step) => step.kind !== "learn" && step.kind !== "usage");
      const line = usage?.kind === "usage" ? usage.lines[0] : undefined;
      if (unit[0]?.kind !== "learn" || !line?.hanzi.includes(word.hanzi) || !quiz) {
        missing.push(`${lesson.id} vòng ${round} ${word.hanzi}`);
      }
    }
  }
}
console.log(`level 4 cards ${cards}, missing sentence or game ${missing.length}`);
const source = readFileSync(new URL("../src/components/vocab-rounds.tsx", import.meta.url), "utf8");
const learnMic = source.includes("data-learn-mic") && source.includes("readingMic={level4}");
const sentenceMic = source.includes('data-usage-screen="true"') && source.includes('aria-label={text("Mic")}');
console.log(`learn card mic in the screen ${learnMic}, sentence screen mic ${sentenceMic}`);
if (missing.length || !learnMic || !sentenceMic) {
  console.error(missing.join("\n"));
  process.exit(1);
}
