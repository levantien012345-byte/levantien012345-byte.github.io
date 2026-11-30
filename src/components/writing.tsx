"use client";

import Link from "next/link";
import { useQueryParam } from "@/lib/query";
import { useEffect, useRef, useState } from "react";
import { charByCode, isCharUnlocked, practiceCharacters, type PracticeChar } from "@/lib/content";
import { loadHanziChar } from "@/lib/hanzi";
import { Paywall } from "./paywall";
import { ScreenHeader, useLearning } from "./providers";
import { DictSentence } from "./lesson-flow";
import { introLessonHref } from "@/lib/intro-session";
import { SpeakButton } from "./speak-box";
import { useText } from "@/i18n/locale";
import { Button } from "./ui/button";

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
                  const unlocked = isCharUnlocked(item, premium);
                  const clears = progress.chars[item.char]?.clears ?? 0;
                  return (
                    <li key={item.code}>
                      <Link href={unlocked ? `/viet/luyen/?c=${item.code}` : "/mua-goi/"} className="card flex flex-col items-center px-2 py-3">
                        <span className="hanzi text-4xl">{item.char}</span>
                        <span className="mt-1 text-xs font-bold text-jade">{item.pinyin}</span>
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
  return <WritingHub topicSlug={bai} />;
}

export function WritingFromQuery() {
  const code = useQueryParam("c");
  const thin = useQueryParam("net") === "mong";
  if (!code) return <WritingHub />;
  return <WritingPractice code={code} thin={thin} />;
}

export function WritingPractice({ code, thin = false }: { code: string; thin?: boolean }) {
  const found = charByCode(code);
  const item = found ?? (thin ? introChar(code) : null);
  const { premium, recordChar } = useLearning();
  if (!item) return <ScreenHeader title="Luyện viết" back="/viet/" />;
  if (!isCharUnlocked(item, premium)) {
    return (
      <div>
        <ScreenHeader title={item.char} back="/viet/" />
        <Paywall topicTitle={item.topicTitle} blurb={`Chữ ${item.char} nằm trong bài khóa.`} />
      </div>
    );
  }
  return <HanziPad item={item} thin={thin} onClear={(misses) => recordChar(item.char, misses)} />;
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

function HanziPad({ item, thin = false, onClear }: { item: PracticeChar; thin?: boolean; onClear: (misses: number) => void }) {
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
      <ScreenHeader title={item.topicTitle} back={thin ? introLessonHref() : `/viet/?bai=${item.topicSlug}`} historyBack={thin} />
      <div className="px-4 text-center">
        <div className="text-sm font-bold text-soft">Trong từ {thin ? <DictSentence text={item.sample} className="inline hanzi" /> : item.sample} · {item.meaning}</div>
        {thin ? <DictSentence text={item.char} className="hanzi mt-1 text-5xl" /> : <p className="hanzi mt-1 text-5xl">{item.char}</p>}
        <p className="font-extrabold text-jade">{item.pinyin}</p>
        <div ref={host} className={`hanzi-pad card mx-auto mt-3 aspect-square w-full max-w-[320px] cursor-crosshair overflow-hidden ${thin ? "thin" : ""}`} />
        <p className="mt-2 text-sm font-semibold text-soft">{error || status}{misses ? ` · sai ${misses} nét` : ""}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => { writerRef.current?.cancelQuiz(); void writerRef.current?.animateCharacter(); setStatus("Đang xem thứ tự nét."); }}>
            Xem nét
          </Button>
          <Button variant="jade" onClick={() => {
            setMisses(0);
            setStatus("Tô theo nét mờ. Sai sẽ có gợi ý.");
            writerRef.current?.quiz({
              showHintAfterMisses: 2,
              onMistake: () => {
                setMisses((count) => count + 1);
                if (thin && host.current) fadeWrongStroke(host.current);
              },
              onCorrectStroke: () => setStatus("Đúng nét."),
              onComplete: (summary: { totalMistakes: number }) => {
                setStatus(summary.totalMistakes === 0 ? "Hoàn hảo!" : "Viết xong rồi.");
                onClear(summary.totalMistakes);
              },
            });
          }}>
            Tập tô
          </Button>
        </div>
        <div className="mt-3 flex justify-center"><SpeakButton text={item.char} label="Nghe chữ" /></div>
        <div className="mt-4 flex justify-between text-sm font-extrabold">
          {previous ? <Link href={`/viet/luyen/?c=${previous.code}`}>← {previous.char}</Link> : <span />}
          {next ? <Link href={`/viet/luyen/?c=${next.code}`}>{next.char} →</Link> : <span />}
        </div>
      </div>
    </div>
  );
}
