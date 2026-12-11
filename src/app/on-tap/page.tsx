"use client";

import { useMemo } from "react";
import { QuizSession } from "@/components/study";
import { ReviewDeck } from "@/components/lesson-flow";
import { useLearning } from "@/components/providers";
import { useText } from "@/i18n/locale";
import { useLevel } from "@/lib/level-store";
import { passReview, scheduleReview, useDueReviews } from "@/lib/memory";
import type { Gloss } from "@/i18n";
import type { CourseLesson } from "@/lib/level-store";
import type { Word } from "@/lib/types";

export default function Page() {
  const text = useText();
  const due = useDueReviews();
  const level1 = useLevel(1);
  if (due.length) {
    return <ReviewDeck cards={due.map((item) => item.card)} onDone={(id, ok) => (ok ? passReview(id) : scheduleReview(due.find((item) => item.card.id === id)!.card, 0))} />;
  }
  if (level1.status !== "ready") return <p className="px-4 pt-16 text-center font-bold">{text("Đang mở ôn tập...")}</p>;
  return <QuickReview lessons={level1.lessons} />;
}

/** The word list is memoised: QuizSession rebuilds its questions whenever `words` changes identity. */
function QuickReview({ lessons }: { lessons: CourseLesson[] }) {
  const text = useText();
  const { today, finishQuiz } = useLearning();
  const words = useMemo<Word[]>(() => {
    const pool = lessons.flatMap((lesson) => lesson.parts.flatMap((part) => part.words));
    return uniqueWords(pool).slice(0, 8).map((word) => ({
      id: word.id,
      hanzi: word.hanzi,
      pinyin: word.pinyin,
      meaning: text(word.meaning),
      example: { hanzi: word.hanzi, pinyin: word.pinyin, meaning: text(word.meaning) },
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessons]);
  return (
    <QuizSession
      title={text("Ôn tập")}
      back="/"
      words={words}
      seed={`on-tap:${today}`}
      onFinish={(score) => finishQuiz("on-tap", score)}
    />
  );
}

function uniqueWords<T extends { meaning: Gloss }>(words: T[]) {
  const seen = new Set<string>();
  return words.filter((word) => {
    if (seen.has(word.meaning.vi)) return false;
    seen.add(word.meaning.vi);
    return true;
  });
}
