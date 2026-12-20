"use client";

import Link from "next/link";
import { useQueryParam } from "@/lib/query";
import { useEffect, useMemo, useRef, useState } from "react";
import { charByCode, isCharUnlocked, practiceCharacters, type PracticeChar } from "@/lib/content";
import { isHan } from "@/lib/learn";
import { loadHanziChar } from "@/lib/hanzi";
import { useLesson, type CourseWord } from "@/lib/level-store";
import { addPractice, removePractice } from "@/lib/intro-practice";
import { unlockLessonAudio } from "@/lib/speech";
import { speakClip } from "@/lib/vocab-clip";
import { isStudioLesson } from "@/lib/studio-pack";
import { Paywall } from "./paywall";
import { XU_UNLOCK } from "@/lib/unlock";
import { ScreenHeader, useLearning } from "./providers";
import { DictSentence, PointHint, useModelAudio, usePointHint } from "./lesson-flow";
import { introLessonHref } from "@/lib/intro-session";
import { SpeakButton } from "./speak-box";
import { useText } from "@/i18n/locale";
import { Button } from "./ui/button";
import { Volume2 } from "lucide-react";
import { writingPadAudio, writingPill } from "@/lib/writing-pill";
import { SectionXuPill, useSectionXu } from "./section-xu";

export function WritingHub({ topicSlug }: { topicSlug?: string }) {
  const text = useText();
  const { progress, premium } = useLearning();
  const chars = practiceCharacters().filter((item) => !topicSlug || item.topicSlug === topicSlug);
  const topics = [...new Map(practiceCharacters().map((item) => [item.topicSlug, item.topicTitle])).entries()];
  const back = !topicSlug ? "/" : chars[0]?.group === "work" ? `/di-lam/?bai=${topicSlug}` : `/chu-de/?bai=${topicSlug}`;
  return (
    <div>
      <ScreenHeader title={topicSlug ? chars[0]?.topicTitle ?? "Luyện viết" : "Luyện viết"} back={back} />
      <div className="px-4">
        <p className="text-sm leading-6 text-soft">{text("Xem nét chữ chạy trước, rồi tô theo. Viết sai nét sẽ được gợi ý.")}</p>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          <Link href="/viet/" className={`shrink-0 rounded-full px-3 py-2 text-sm font-extrabold ${topicSlug ? "bg-white" : "bg-ink text-white"}`}>{text("Tất cả")}</Link>
          {topics.map(([slug, title]) => (
            <Link key={slug} href={`/viet/?bai=${slug}`} className={`shrink-0 rounded-full px-3 py-2 text-sm font-extrabold ${slug === topicSlug ? "bg-ink text-white" : "bg-white"}`}>
              {text(title)}
            </Link>
          ))}
        </div>
        <div className="mt-3 space-y-4">
          {[...new Map(chars.map((item) => [item.topicTitle, item.topicSlug])).entries()].map(([title]) => (
            <section key={title}>
              <h2 className="mb-2 text-sm font-extrabold">{text(title)}</h2>
              <ul className="grid grid-cols-3 gap-2">
                {chars.filter((item) => item.topicTitle === title).map((item) => {
                  const unlocked = isCharUnlocked(item, premium, progress);
                  const clears = progress.chars[item.char]?.clears ?? 0;
                  return (
                    <li key={item.code}>
                      <Link href={unlocked ? `/viet/luyen/?c=${item.code}` : XU_UNLOCK ? `/mo-cap/?bai=${item.topicSlug}` : "/mua-goi/"} className="card flex flex-col items-center px-2 py-3">
                        <span lang="zh-Hans" translate="no" data-no-translate className="hanzi text-4xl">{item.char}</span>
                        <span translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-1 text-xs font-bold text-jade">{item.pinyin}</span>
                        <span className="text-[11px] font-semibold text-soft">{unlocked ? (clears ? text("Đã viết {n}", { n: clears }) : text("Chưa viết")) : text("Khóa")}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WritingHubFromQuery() {
  const bai = useQueryParam("bai") ?? undefined;
  const part = useQueryParam("phan");
  if (bai && isStudioLesson(bai) && part === "bai") return <LessonWriteDeck lessonId={bai} />;
  return <WritingHub topicSlug={bai} />;
}

export function WritingFromQuery() {
  const code = useQueryParam("c");
  const thin = useQueryParam("net") === "mong";
  if (!code) return <WritingHub />;
  return <WritingPractice code={code} thin={thin} />;
}

export function WritingPractice({ code, thin = false }: { code: string; thin?: boolean }) {
  const text = useText();
  const found = charByCode(code);
  const item = found ?? (thin ? introChar(code) : null);
  const { premium, progress, recordChar } = useLearning();
  if (!item) return <ScreenHeader title="Luyện viết" back="/viet/" />;
  if (!isCharUnlocked(item, premium, progress)) {
    return (
      <div>
        <ScreenHeader title={item.char} back="/viet/" />
        <Paywall topicTitle={item.topicTitle} blurb={text("Chữ {char} nằm trong bài khóa.", { char: item.char })} slug={item.topicSlug} />
      </div>
    );
  }
  return <HanziPad item={item} thin={thin} onClear={(misses) => recordChar(item.char, misses)} />;
}

function lessonChars(words: CourseWord[]) {
  const seen = new Set<string>();
  const list: { char: string; code: string; pinyin: string; vi: string; sample: string }[] = [];
  for (const word of words) {
    const chars = [...word.hanzi].filter(isHan);
    chars.forEach((char) => {
      if (seen.has(char)) return;
      seen.add(char);
      list.push({
        char,
        code: char.codePointAt(0)!.toString(16),
        pinyin: word.pinyin,
        vi: word.meaning.vi,
        sample: word.hanzi,
      });
    });
  }
  return list;
}

export function LessonWriteDeck({ lessonId }: { lessonId: string }) {
  const text = useText();
  const view = useLesson(lessonId);
  const chars = useMemo(() => (view.status === "ready" ? lessonChars(view.lesson.parts.flatMap((part) => part.words)) : []), [view]);
  const [cursor, setCursor] = useState(0);
  const current = chars[cursor];
  const finished = view.status === "ready" && chars.length > 0 && cursor >= chars.length;
  const writingXu = useSectionXu(lessonId, "writing", finished);
  // clips: studio mp3 first, then the standard neural Chinese voice (never the device voice).
  const audio = useModelAudio(current?.char ?? null, true);
  const pointHint = usePointHint();
  const charged = useRef<string | null>(null);
  // v37: after the learner finishes tracing the current character, the bottom button becomes "Tiếp tục" / "Hoàn thành".
  const [clearedCursor, setClearedCursor] = useState<number | null>(null);
  const { recordChar } = useLearning();
  if (view.status !== "ready") return <p className="px-4 pt-16 text-center font-bold">{text("Đang mở bài...")}</p>;
  if (cursor >= chars.length) {
    return (
      <div>
        <ScreenHeader title={text("Tập viết")} back={`/bai/hoc/?id=${lessonId}`} />
        <div className="px-4 pt-8 text-center">
          <p className="text-lg font-extrabold">{text("Xong bài")}</p>
          <SectionXuPill xu={writingXu} />
          <Link href={`/bai/hoc/?id=${lessonId}`} className="mt-4 inline-flex h-12 items-center rounded-full bg-cinnabar px-5 font-extrabold text-white">{text("Về bài học")}</Link>
        </div>
      </div>
    );
  }
  if (!current) return <ScreenHeader title={text("Tập viết")} back={`/bai/hoc/?id=${lessonId}`} />;
  const practiceId = `write:${lessonId}:${current.char}`;
  const item: PracticeChar = {
    char: current.char,
    code: current.code,
    pinyin: current.pinyin,
    meaning: current.vi,
    sample: current.sample,
    topicSlug: lessonId,
    topicTitle: text("Tập viết"),
    group: "daily",
    unlockedByFree: true,
  };

  function charge() {
    if (charged.current === current.char) return;
    charged.current = current.char;
    if (addPractice({ id: practiceId, hanzi: current.char, pinyin: current.pinyin, vi: current.vi })) pointHint.flash();
  }

  function advance() {
    const upcoming = chars[cursor + 1]?.char;
    if (upcoming) speakClip(upcoming);
    else unlockLessonAudio();
    charged.current = null;
    setClearedCursor(null);
    setCursor((value) => Math.min(value + 1, chars.length));
  }
  const cleared = clearedCursor === cursor;

  return (
    <div>
      <HanziPad
        key={current.char}
        item={item}
        thin
        hideNav
        lessonPill
        backHref={`/bai/hoc/?id=${lessonId}`}
        onStrokeMiss={(count) => { if (count === 3) charge(); }}
        onClear={(misses) => { recordChar(current.char, misses); removePractice(practiceId); setClearedCursor(cursor); }}
      />
      <div className="px-4 pb-10 text-center">
        <p className="text-sm font-bold text-soft">{cursor + 1}/{chars.length}</p>
        <button type="button" aria-label={text("Nghe")} className="mx-auto mt-3 grid h-14 w-14 place-items-center rounded-full bg-white shadow-sm" onClick={() => audio.replay()}><Volume2 className="h-7 w-7" /></button>
        {audio.hint ? <button type="button" className="mt-3 h-11 w-full rounded-full bg-[#fff1e4] font-extrabold text-ink" onClick={() => audio.replay()}>{text("Chạm để nghe")}</button> : null}
        {cleared ? (
          <button type="button" data-writing-next="true" className="mt-4 h-14 w-full rounded-full bg-cinnabar text-lg font-extrabold text-white active:scale-[0.98]" onClick={() => advance()}>{cursor + 1 < chars.length ? text("Tiếp tục") : text("Hoàn thành")}</button>
        ) : (
          <button type="button" data-writing-skip="true" className="mt-4 h-11 w-full rounded-full bg-white font-extrabold text-ink" onClick={() => { charge(); advance(); }}>{text("Bỏ qua")}</button>
        )}
        <PointHint show={pointHint.show} />
      </div>
    </div>
  );
}

function introChar(code: string): PracticeChar {
  const char = String.fromCodePoint(Number.parseInt(code, 16));
  return { char, code, pinyin: "", meaning: "Mở đầu", sample: char, topicSlug: "mo-dau", topicTitle: "Mở đầu", group: "daily", unlockedByFree: true };
}

function brushWidth(box = 300, padding = 16) {
  const scale = (box - padding * 2) / 1024;
  const pixels = Math.max(8, box * 0.04);
  return pixels / scale;
}

function fadeWrongStroke(root: HTMLElement) {
  const paths = [...root.querySelectorAll("path")].filter((path) => path.getAttribute("stroke-linecap") === "round" && !path.getAttribute("stroke-dasharray"));
  const latest = paths.at(-1);
  if (!latest?.parentElement) return;
  const ghost = latest.cloneNode(true) as SVGPathElement;
  ghost.setAttribute("stroke", "#d0d0d0");
  ghost.setAttribute("opacity", "1");
  ghost.style.transition = "opacity 0.4s linear";
  latest.parentElement.appendChild(ghost);
  window.requestAnimationFrame(() => {
    ghost.style.opacity = "0";
  });
  window.setTimeout(() => ghost.remove(), 420);
}

function HanziPad({ item, thin = false, onClear, onStrokeMiss, hideNav = false, backHref, lessonPill = false }: { item: PracticeChar; thin?: boolean; onClear: (misses: number) => void; onStrokeMiss?: (count: number) => void; hideNav?: boolean; backHref?: string; lessonPill?: boolean }) {
  const text = useText();
  const host = useRef<HTMLDivElement>(null);
  const writerRef = useRef<{ animateCharacter: () => void; quiz: (options?: object) => void; cancelQuiz: () => void } | null>(null);
  const [status, setStatus] = useState("Xem nét chạy, rồi tô lại.");
  const [misses, setMisses] = useState(0);
  const [error, setError] = useState("");
  const chars = practiceCharacters();
  const index = chars.findIndex((entry) => entry.code === item.code);
  const previous = index > 0 ? chars[index - 1] : null;
  const next = index >= 0 && index < chars.length - 1 ? chars[index + 1] : null;

  useEffect(() => {
    const target = host.current;
    if (!target) return;
    let cancelled = false;
    setError("");
    setMisses(0);
    setStatus("Đang tải nét chữ...");
    void (async () => {
      try {
        const data = await loadHanziChar(item.char);
        const hanziModule = await import("hanzi-writer");
        const HanziWriter = hanziModule.default;
        if (cancelled || !target || !HanziWriter) return;
        target.innerHTML = "";
        const writer = HanziWriter.create(target, item.char, {
          width: 300,
          height: 300,
          padding: 16,
          showOutline: true,
          showCharacter: false,
          strokeAnimationSpeed: 0.9,
          delayBetweenStrokes: 280,
          strokeColor: thin ? "#000000" : "#2A1B14",
          outlineColor: "#F0D0C4",
          highlightColor: thin ? "#000000" : "#E23D2B",
          drawingColor: thin ? "#000000" : "#0F8F72",
          radicalColor: "#C98412",
          drawingWidth: thin ? brushWidth() : 4,
          drawingFadeDuration: thin ? 0 : 300,
          strokeFadeDuration: thin ? 0 : 400,
          charDataLoader: (_char, onLoad) => onLoad(data),
        });
        writerRef.current = writer;
        setStatus(target.querySelector("svg") ? "Xem nét trước, rồi bấm Tập tô." : "Đang tải nét chữ...");
      } catch (error) {
        console.error(error);
        if (!cancelled) setError(error instanceof Error ? error.message : "Chưa tải được nét chữ này.");
      }
    })();
    return () => {
      cancelled = true;
      writerRef.current = null;
      target.innerHTML = "";
    };
  }, [item.char, thin]);

  return (
    <div>
      <ScreenHeader title={item.topicTitle} back={backHref ?? (thin ? introLessonHref() : `/viet/?bai=${item.topicSlug}`)} historyBack={thin && !backHref} />
      <div className="px-4 text-center">
        {lessonPill ? null : (
        <>
        <div className="text-sm font-bold text-soft">Trong từ {thin ? <DictSentence text={item.sample} className="inline hanzi" /> : item.sample} · {item.meaning}</div>
        {thin ? <DictSentence text={item.char} className="hanzi mt-1 text-5xl" /> : <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-1 text-5xl">{item.char}</p>}
        <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin font-extrabold text-jade">{item.pinyin}</p>
                </>
        )}
        <div ref={host} className={`hanzi-pad card mx-auto mt-3 aspect-square w-full max-w-[320px] cursor-crosshair overflow-hidden ${thin ? "thin" : ""}`} />
        <p className="mt-2 text-sm font-semibold text-soft">{error || status}{misses ? ` ${text("· sai {n} nét", { n: misses })}` : ""}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => { writerRef.current?.cancelQuiz(); void writerRef.current?.animateCharacter(); setStatus("Đang xem thứ tự nét."); }}>
            {text("Xem nét")}
          </Button>
          <Button variant="jade" onClick={() => {
            setMisses(0);
            setStatus("Tô theo nét mờ. Sai sẽ có gợi ý.");
            writerRef.current?.quiz({
              showHintAfterMisses: 2,
              onMistake: () => {
                setMisses((count) => {
                  const next = count + 1;
                  onStrokeMiss?.(next);
                  return next;
                });
                if (thin && host.current) fadeWrongStroke(host.current);
              },
              onCorrectStroke: () => setStatus("Đúng nét."),
              onComplete: (summary: { totalMistakes: number }) => {
                setStatus(summary.totalMistakes === 0 ? "Hoàn hảo!" : "Viết xong rồi.");
                onClear(summary.totalMistakes);
              },
            });
          }}>
            {text("Tập tô")}
          </Button>
        </div>
        {writingPadAudio(lessonPill ? "lesson" : "standalone").infoPill ? <WritingInfoPill item={item} /> : null}
        {writingPadAudio(lessonPill ? "lesson" : "standalone").topSpeak ? <div className="mt-3 flex justify-center"><SpeakButton text={item.char} label="Nghe chữ" /></div> : null}
        {hideNav ? null : (
          <div className="mt-4 flex justify-between text-sm font-extrabold">
            {previous ? <Link href={`/viet/luyen/?c=${previous.code}`}>← {previous.char}</Link> : <span />}
            {next ? <Link href={`/viet/luyen/?c=${next.code}`}>{next.char} →</Link> : <span />}
          </div>
        )}
      </div>
    </div>
  );
}

/** v36: replaces the top "Nghe chữ" button in a lesson writing deck: Chữ Hán · Pinyin + Nghĩa. The round speaker below reads it. */
function WritingInfoPill({ item }: { item: PracticeChar }) {
  const text = useText();
  const pill = writingPill(item);
  return (
    <div className="mt-3 flex justify-center" data-writing-pill>
      <div className="inline-flex max-w-full items-center gap-3 rounded-2xl bg-white px-4 py-2 text-left shadow-sm ring-1 ring-[#f1e4d3]">
        <span lang="zh-Hans" translate="no" data-no-translate className="hanzi text-[32px] font-bold leading-none text-ink">{pill.char}</span>
        <span aria-hidden className="h-9 w-px shrink-0 bg-[#eadfce]" />
        <span className="flex min-w-0 flex-col">
          <span translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin text-base font-extrabold leading-tight text-jade">{pill.pinyin}</span>
          <span className="text-sm font-semibold leading-tight text-soft">{text(pill.meaning)}</span>
        </span>
      </div>
    </div>
  );
}
