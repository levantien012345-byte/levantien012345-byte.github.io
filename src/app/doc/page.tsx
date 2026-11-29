"use client";

import { LessonFlow } from "@/components/lesson-flow";
import { ReadAlong } from "@/components/read-along";
import { useQueryParam } from "@/lib/query";

export default function Page() {
  const part = useQueryParam("phan");
  if (part === "cau") return <ReadAlong />;
  return <LessonFlow />;
}
