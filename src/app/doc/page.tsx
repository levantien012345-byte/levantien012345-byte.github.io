"use client";

import { LessonFlow } from "@/components/lesson-flow";
import { ReadAlong } from "@/components/read-along";
import { VocabRounds } from "@/components/vocab-rounds";
import { useQueryParam } from "@/lib/query";
import { ROUND_LESSONS } from "@/lib/vocab-rounds";

export default function Page() {
  const id = useQueryParam("id");
  const part = useQueryParam("phan");
  if (part === "cau") return <ReadAlong />;
  if (id && ROUND_LESSONS.has(id)) return <VocabRounds />;
  return <LessonFlow />;
}
