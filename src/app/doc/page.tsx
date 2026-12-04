"use client";

import { LessonFlow } from "@/components/lesson-flow";
import { LessonScoreProvider } from "@/components/lesson-score";
import { ReadAlong } from "@/components/read-along";
import { VocabRounds } from "@/components/vocab-rounds";
import { useQueryParam } from "@/lib/query";
import { ROUND_LESSONS } from "@/lib/vocab-rounds";

export default function Page() {
  const id = useQueryParam("id");
  const part = useQueryParam("phan");
  const screen = part === "cau" ? <ReadAlong /> : id && ROUND_LESSONS.has(id) ? <VocabRounds /> : <LessonFlow />;
  return <LessonScoreProvider lessonId={id ?? ""}>{screen}</LessonScoreProvider>;
}
