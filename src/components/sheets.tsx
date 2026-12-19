"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { Volume2, X } from "lucide-react";
import { useText } from "@/i18n/locale";
import { lookupGloss, segmentIntro, type IntroGloss } from "@/lib/intro-lexicon";
import { pushBackLayer } from "@/lib/back-close";
import { sheetClosed, sheetOpened } from "@/lib/sheet-bus";
import { playWordAudio } from "@/lib/vocab-clip";
import { DictSentence } from "./lesson-flow";

export type SentenceSheet = { kind: "sentence"; hanzi: string; pinyin: string; vi: string; th: string };
export type BreakdownSheet = { kind: "breakdown"; hanzi: string };
type Sheet = (SentenceSheet | BreakdownSheet) & { id: number; dismiss: () => void };

let stack: Sheet[] = [];
let seq = 0;
const listeners = new Set<() => void>();
function emit() {
  for (const listener of [...listeners]) listener();
}

function push(sheet: SentenceSheet | BreakdownSheet) {
  const id = ++seq;
  const dismiss = pushBackLayer(() => drop(id, false));
  stack = [...stack, { ...sheet, id, dismiss }];
  sheetOpened();
  emit();
}

function drop(id: number, fromUi: boolean) {
  const sheet = stack.find((item) => item.id === id);
  if (!sheet) return;
  stack = stack.filter((item) => item.id !== id);
  if (fromUi) sheet.dismiss();
  sheetClosed();
  emit();
}

/** "Analyze sentence": every word of the line with its pinyin, part of speech and meaning in the UI language. */
export function openSentenceSheet(line: Omit<SentenceSheet, "kind">) {
  push({ kind: "sentence", ...line });
}

/** "Breakdown" of one word, as a sheet over the current screen (the story keeps its place). */
export function openBreakdownSheet(hanzi: string) {
  push({ kind: "breakdown", hanzi });
}

export function closeTopSheet() {
  const top = stack[stack.length - 1];
  if (top) drop(top.id, true);
}

function useSheets() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => stack,
    () => stack,
  );
}

export function SheetHost() {
  const sheets = useSheets();
  const top = sheets[sheets.length - 1];
  if (!top) return null;
  return <SheetFrame key={top.id} sheet={top} onClose={() => drop(top.id, true)} />;
}

function SheetFrame({ sheet, onClose }: { sheet: Sheet; onClose: () => void }) {
  const text = useText();
  const startY = useRef<number | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  const title = sheet.kind === "sentence" ? text("Phân tích câu") : text("Phân tích");
  return (
    <div className="fixed inset-0 z-40" data-sheet={sheet.kind}>
      <button type="button" aria-label={text("Đóng")} className="absolute inset-0 h-full w-full bg-black/35" data-sheet-backdrop onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-label={title}
        className="absolute inset-x-0 bottom-0 mx-auto max-h-[78dvh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl bg-[#fff6ea] px-4 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
        onTouchStart={(event) => {
          startY.current = (panel.current?.scrollTop ?? 0) <= 0 ? event.touches[0]?.clientY ?? null : null;
        }}
        onTouchEnd={(event) => {
          const from = startY.current;
          startY.current = null;
          const to = event.changedTouches[0]?.clientY;
          if (from != null && to != null && to - from > 90) onClose();
        }}
      >
        <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-[#e5d3bf]" aria-hidden />
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button type="button" aria-label={text("Đóng")} data-sheet-close className="grid h-11 w-11 place-items-center rounded-full bg-white" onClick={onClose}>
            <X className="h-5 w-5" />
          </button>
        </div>
        {sheet.kind === "sentence" ? <SentenceBody sheet={sheet} /> : <WordBreakdown hanzi={sheet.hanzi} />}
      </div>
    </div>
  );
}

function SentenceBody({ sheet }: { sheet: SentenceSheet }) {
  const text = useText();
  const parts = segmentIntro(sheet.hanzi).filter((part) => /[\u3400-\u9fff]/.test(part.text));
  return (
    <div className="mt-2 space-y-3">
      <div className="card px-4 py-4">
        <DictSentence text={sheet.hanzi} className="hanzi text-2xl leading-snug" />
        <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-1 text-sm font-bold text-jade">{sheet.pinyin}</p>
        <p className="mt-1 text-base">{text({ vi: sheet.vi, th: sheet.th })}</p>
      </div>
      <ul className="space-y-2">
        {parts.map((part, index) => {
          const gloss = part.gloss ?? lookupGloss(part.text);
          return (
            <li key={`${part.text}-${index}`} className="card flex items-center gap-3 px-3 py-2">
              <span lang="zh-Hans" translate="no" data-no-translate className="hanzi min-w-12 text-2xl">{part.text}</span>
              <span className="min-w-0 flex-1">
                <span translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin block text-sm font-bold text-jade">{gloss?.pinyin}</span>
                <span className="block text-sm">{gloss ? text({ vi: gloss.vi, th: gloss.th }) : ""}</span>
                {gloss?.pos && gloss.pos !== "từ" ? <span className="block text-xs font-bold text-soft">{text(gloss.pos)}</span> : null}
              </span>
              <button type="button" aria-label={text("Nghe")} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white" onClick={() => playWordAudio(part.text)}>
                <Volume2 className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Word Breakdown, shared by the sheet and the /phan-tich/ page. Explanations follow the UI language. */
export function WordBreakdown({ hanzi, gloss: given }: { hanzi: string; gloss?: IntroGloss | null }) {
  const text = useText();
  const gloss = given ?? lookupGloss(hanzi);
  if (!gloss) return <p className="mt-3 text-base text-soft">{text("Không mở được phần phân tích. Kiểm tra lại từ rồi thử nữa.")}</p>;
  const meaning = text({ vi: gloss.vi, th: gloss.th });
  // Course glosses repeat the meaning as "in this sentence"; translate it the same way.
  const inSentence = gloss.inSentence === gloss.vi ? meaning : text(gloss.inSentence);
  const usage = gloss.usage ? text(gloss.usage) : inSentence;
  return (
    <article className="mt-2 space-y-3 pb-4">
      <div className="card px-4 py-5 text-center">
        <DictSentence text={gloss.hanzi} className="hanzi text-6xl" />
        <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-2 text-xl font-extrabold text-jade">{gloss.pinyin}</p>
        <p className="mt-1 text-lg">{meaning}</p>
        <button type="button" className="mx-auto mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-extrabold" onClick={() => playWordAudio(gloss.hanzi)}><Volume2 className="h-5 w-5" />{text("Nghe")}</button>
      </div>
      {gloss.pos && gloss.pos !== "từ" ? (
        <section className="card px-4 py-4">
          <h3 className="text-sm font-extrabold text-[#c98412]">{text("Từ loại")}</h3>
          <p className="mt-1 text-lg font-bold">{text(gloss.pos)}</p>
        </section>
      ) : null}
      <section className="card px-4 py-4">
        <h3 className="text-sm font-extrabold text-[#c98412]">{text("Nghĩa trong câu")}</h3>
        <p className="mt-1 text-lg leading-7">{inSentence}</p>
      </section>
      <section className="card px-4 py-4">
        <h3 className="text-sm font-extrabold text-[#c98412]">{text("Cách dùng")}</h3>
        <p className="mt-1 text-lg leading-7">{usage}</p>
      </section>
      {gloss.examples.length ? (
        <section className="card px-4 py-4">
          <h3 className="text-sm font-extrabold text-[#c98412]">{text("Ví dụ")}</h3>
          <ul className="mt-2 space-y-3">
            {gloss.examples.map((line) => (
              <li key={line.hanzi}>
                <DictSentence text={line.hanzi} className="hanzi text-2xl" />
                <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin font-bold text-jade">{line.pinyin}</p>
                <p>{text(line.th ? { vi: line.vi, th: line.th } : line.vi)}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
