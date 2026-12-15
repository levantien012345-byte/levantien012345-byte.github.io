"use client";

import { useEffect, useState } from "react";
import { ScreenHeader } from "@/components/providers";
import { WordBreakdown } from "@/components/sheets";
import { useText } from "@/i18n/locale";
import { resolveAnalysis } from "@/lib/intro-lexicon";
import { introLessonHref } from "@/lib/intro-session";
import { useQueryParam } from "@/lib/query";

const RETRIES = 3;

export default function Page() {
  const text = useText();
  const hanzi = useQueryParam("tu");
  const [attempt, setAttempt] = useState(0);
  const gloss = resolveAnalysis(hanzi);
  const failed = !gloss && attempt >= RETRIES;

  useEffect(() => {
    if (gloss || attempt >= RETRIES) return;
    const timer = window.setTimeout(() => setAttempt((value) => value + 1), 200);
    return () => window.clearTimeout(timer);
  }, [gloss, attempt]);

  return (
    <div className="intro-large">
      <ScreenHeader title={text("Phân tích")} back={introLessonHref()} />
      {gloss ? (
        <div className="px-4 pb-16">
          <WordBreakdown hanzi={gloss.hanzi} gloss={gloss} />
        </div>
      ) : failed ? (
        <div className="px-4">
          <p className="text-lg font-bold">{text("Không mở được phần phân tích. Kiểm tra lại từ rồi thử nữa.")}</p>
          <button type="button" className="mt-4 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white" onClick={() => setAttempt(0)}>{text("Thử lại")}</button>
        </div>
      ) : (
        <p className="px-4 text-base text-soft">{text("Đang mở bài...")}</p>
      )}
    </div>
  );
}
