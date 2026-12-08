"use client";

import { useEffect, useState } from "react";
import { DictSentence } from "@/components/lesson-flow";
import { ScreenHeader } from "@/components/providers";
import { useText } from "@/i18n/locale";
import { resolveAnalysis } from "@/lib/intro-lexicon";
import { introLessonHref } from "@/lib/intro-session";
import { useQueryParam } from "@/lib/query";
import {  } from "@/lib/speech";
import { speakClip } from "@/lib/vocab-clip";
import { Volume2 } from "lucide-react";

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
      <ScreenHeader title={text("Phân tích")} back={introLessonHref()} historyBack />
      {gloss ? (
        <article className="space-y-3 px-4 pb-16">
          <div className="card px-4 py-5 text-center">
            <DictSentence text={gloss.hanzi} className="hanzi text-6xl" />
            <p className="mt-2 text-xl font-extrabold text-jade">{gloss.pinyin}</p>
            <p className="mt-1 text-lg">{text({ vi: gloss.vi, th: gloss.th })}</p>
            <button type="button" className="mx-auto mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-extrabold" onClick={() => speakClip(gloss.hanzi)}><Volume2 className="h-5 w-5" />{text("Nghe")}</button>
          </div>
          <section className="card px-4 py-4">
            <h2 className="text-sm font-extrabold text-[#c98412]">{text("Từ loại")}</h2>
            <p className="mt-1 text-lg font-bold">{text(gloss.pos)}</p>
          </section>
          <section className="card px-4 py-4">
            <h2 className="text-sm font-extrabold text-[#c98412]">{text("Nghĩa trong câu")}</h2>
            <p className="mt-1 text-lg leading-7">{gloss.inSentence}</p>
          </section>
          <section className="card px-4 py-4">
            <h2 className="text-sm font-extrabold text-[#c98412]">{text("Cách dùng")}</h2>
            <p className="mt-1 text-lg leading-7">{gloss.usage || gloss.inSentence}</p>
          </section>
          {gloss.examples.length ? (
            <section className="card px-4 py-4">
              <h2 className="text-sm font-extrabold text-[#c98412]">{text("Ví dụ")}</h2>
              <ul className="mt-2 space-y-3">
                {gloss.examples.map((line) => (
                  <li key={line.hanzi}>
                    <DictSentence text={line.hanzi} className="hanzi text-2xl" />
                    <p className="font-bold text-jade">{line.pinyin}</p>
                    <p>{line.vi}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </article>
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
