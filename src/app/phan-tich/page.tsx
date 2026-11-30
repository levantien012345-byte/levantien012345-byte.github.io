"use client";

import { DictSentence } from "@/components/lesson-flow";
import { ScreenHeader } from "@/components/providers";
import { useText } from "@/i18n/locale";
import { lookupIntro } from "@/lib/intro-lexicon";
import { introLessonHref } from "@/lib/intro-session";
import { useQueryParam } from "@/lib/query";
import { speakChinese } from "@/lib/speech";
import { Volume2 } from "lucide-react";

export default function Page() {
  const text = useText();
  const hanzi = useQueryParam("tu");
  const gloss = hanzi ? lookupIntro(hanzi) : null;
  return (
    <div className="intro-large">
      <ScreenHeader title={text("Phân tích")} back={introLessonHref()} historyBack />
      {!gloss ? <p className="px-4 text-base text-soft">{text("Đang mở bài...")}</p> : (
        <article className="space-y-3 px-4 pb-16">
          <div className="card px-4 py-5 text-center">
            <DictSentence text={gloss.hanzi} className="hanzi text-6xl" />
            <p className="mt-2 text-xl font-extrabold text-jade">{gloss.pinyin}</p>
            <p className="mt-1 text-lg">{text({ vi: gloss.vi, th: gloss.th })}</p>
            <button type="button" className="mx-auto mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-extrabold" onClick={() => speakChinese(gloss.hanzi)}><Volume2 className="h-5 w-5" />{text("Nghe")}</button>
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
            <p className="mt-1 text-lg leading-7">{gloss.usage}</p>
          </section>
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
        </article>
      )}
    </div>
  );
}
