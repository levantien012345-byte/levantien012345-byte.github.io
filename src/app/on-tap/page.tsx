"use client";

import { QuizSession } from "@/components/study";
import { useLearning } from "@/components/providers";
import { courseNodes, visualState } from "@/lib/course";
import { findLesson } from "@/lib/hsk";
import type { Word } from "@/lib/types";

export default function Page() {
  const { progress, premium, today, finishQuiz } = useLearning();
  const nodes = courseNodes();
  const open = nodes.filter((node) => {
    const state = visualState(node, nodes, progress, premium);
    return state === "done" || state === "current";
  });
  const pool = (open.length ? open : nodes.slice(0, 1)).flatMap((node) => findLesson(node.topic.slug)?.words ?? []);
  const words: Word[] = uniqueWords(pool).slice(0, 8).map((word) => ({
    id: word.id,
    hanzi: word.hanzi,
    pinyin: word.pinyin,
    meaning: word.meaning,
    example: { hanzi: word.hanzi, pinyin: word.pinyin, meaning: word.meaning },
  }));
  return (
    <QuizSession
      title="Ôn tập"
      back="/"
      words={words}
      seed={`on-tap:${today}`}
      onFinish={(score) => finishQuiz("on-tap", score)}
    />
  );
}

function uniqueWords<T extends { meaning: string }>(words: T[]) {
  const seen = new Set<string>();
  return words.filter((word) => {
    if (seen.has(word.meaning)) return false;
    seen.add(word.meaning);
    return true;
  });
}

