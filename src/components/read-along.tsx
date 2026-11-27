"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLesson, type CourseWord, type CourseLine } from "@/lib/level-store";
import { PASS_SCORE } from "@/lib/economy";
import { createPronunciationScorer, mockAssessment, mockWrongIndexes, resultFromAssessment, type CharMark } from "@/lib/pronunciation";
import { useQueryParam } from "@/lib/query";
import { speakChinese, startRecording } from "@/lib/speech";
import type { Gloss } from "@/i18n";
import { useText } from "@/i18n/locale";
import { EmptyState, ScreenHeader, useLearning } from "./providers";

type Item = { kind: "word" | "sentence"; id: string; hanzi: string; pinyin: string; meaning: Gloss | string; pos?: string; image?: string };

export function ReadAlong() {
  const text = useText();
  const id = useQueryParam("id");
  const part = useQueryParam("phan");
  const view = useLesson(id);
  const lesson = view.status === "ready" ? view.lesson : null;
  const { progress, passSentence, passWord, finishQuiz } = useLearning();
  const partIndex = Math.max(0, (Number(part) || 1) - 1);
  const sentences = lesson?.parts.flatMap((item) => item.sentences) ?? [];
  const queue = useMemo(() => {
    if (!lesson) return [];
    const all = lesson.parts.flatMap((item) => item.sentences);
    const chosen = lesson.parts[partIndex] ?? lesson.parts[0];
    if (!chosen) return [];
    if (part === "cau") return buildQueue([], chosen.sentences.length ? chosen.sentences : all);
    return buildQueue(chosen.words, chosen.sentences);
  }, [lesson, part, partIndex]);
  const [order, setOrder] = useState<number[]>([]);
  const [cursor, setCursor] = useState(0);
  const [marks, setMarks] = useState<CharMark[] | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [coin, setCoin] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [missMode, setMissMode] = useState<"none" | "alternate" | "second">("none");
  const ready = order.length ? order : queue.map((_, index) => index);
  const item = queue[ready[cursor] ?? 0];

  if (id === null || view.status === "loading") return <p className="px-4 pt-16 text-center font-bold">Đang mở bài...</p>;
  if (view.status === "unready") return <EmptyState title="Bài này chưa có nội dung" body="Chủ đề đã được duyệt. Bản này chưa có thẻ đọc." />;
  if (!lesson || !item) return <EmptyState title="Không có thẻ" body="Bài này chưa có câu để đọc." />;

  const passedCount = sentences.filter((sentence) => (progress.passed[sentence.id] ?? 0) >= PASS_SCORE).length;

  async function grade() {
    setBusy(true);
    setNote("");
    const scorer = createPronunciationScorer();
    try {
      if (scorer.available()) {
        const result = await scorer.score(item.hanzi);
        show(result.score, result.marks, result.engine === "webkit" ? text("Máy nghe được: {text}", { text: result.transcript }) : "");
      } else {
        const recording = await startRecording();
        await new Promise((resolve) => setTimeout(resolve, 2500));
        await recording.stop();
        const mode = missMode === "none" ? "alternate" : missMode;
        const result = resultFromAssessment(mockAssessment(item.hanzi, mockWrongIndexes(item.hanzi, mode)), "mock");
        show(result.score, result.marks, text("Bản giả lập, chưa nối Azure. Chữ đỏ là sai. Bấm chữ đỏ để nghe đúng."));
      }
    } catch {
      setNote(text("Chưa nghe rõ. Bấm mic để nói lại, hoặc tự xác nhận bên dưới."));
    } finally {
      setBusy(false);
    }
  }

  function show(nextScore: number, nextMarks: CharMark[], extra: string) {
    setScore(nextScore);
    setMarks(nextMarks);
    const coinValue = item.kind === "sentence" ? passSentence(item.id, nextScore) : (passWord(item.id, nextScore), 0);
    if (coinValue) setCoin(coinValue);
    if (nextScore < PASS_SCORE) {
      setOrder((current) => {
        const base = current.length ? current : queue.map((_, index) => index);
        return [...base, ready[cursor]];
      });
      setNote(text("Dưới {score}%. Thẻ này sẽ quay lại cuối buổi. {extra}", { score: PASS_SCORE, extra }));
    } else {
      setNote(extra);
      maybeFinish(nextScore);
    }
  }

  function selfPass() {
    const result = resultFromAssessment(mockAssessment(item.hanzi, []), "mock");
    show(70, result.marks, text("Tự chấm 70%. Mọi chữ tạm tô xanh."));
  }

  function simulateWrong() {
    const next = missMode === "none" ? "alternate" : missMode === "alternate" ? "second" : "none";
    setMissMode(next);
    const result = resultFromAssessment(mockAssessment(item.hanzi, mockWrongIndexes(item.hanzi, next)), "mock");
    show(result.score, result.marks, text(next === "none" ? "Giả lập: mọi chữ đúng." : "Giả lập: chữ đỏ là sai. Bấm chữ đỏ để nghe đúng."));
  }

  function maybeFinish(nextScore: number) {
    if (!lesson || item.kind !== "sentence") return;
    const after = { ...progress.passed, [item.id]: Math.max(progress.passed[item.id] ?? 0, nextScore) };
    const all = sentences.every((sentence) => (after[sentence.id] ?? 0) >= PASS_SCORE);
    if (all) finishQuiz(lesson.id, 100);
  }

  function next() {
    setMarks(null);
    setScore(null);
    setNote("");
    setCoin(null);
    setCursor((value) => (value + 1) % ready.length);
  }

  const code = item.hanzi.codePointAt(0)?.toString(16) ?? "";

  return (
    <div className="min-h-dvh bg-[#fff6ea]">
      <ScreenHeader title={text("{done}/{total} câu", { done: passedCount, total: sentences.length })} back={`/bai/hoc/?id=${lesson.id}`} />
      <div className="px-4">
        <div className="h-2 overflow-hidden rounded-full bg-[#f3e0d0]">
          <div className="h-full bg-cinnabar" style={{ width: `${((cursor + 1) / ready.length) * 100}%` }} />
        </div>
        <p className="mt-2 text-center text-xs font-bold text-soft">{item.kind === "word" ? text("Thẻ từ") : text("Thẻ câu")} · {cursor + 1}/{ready.length}</p>
        <div className="card mt-3 w-full px-4 py-6 text-center">
          {item.kind === "word" && item.image ? (
            // Twemoji SVG is already the shipped asset. next/image does not shrink it on a static export.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/icons/twemoji/${item.image}.svg`} alt="" width={88} height={88} loading="lazy" decoding="async" className="mx-auto h-20 w-20" />
          ) : (
            <div className="text-5xl">{lesson.icon}</div>
          )}
          {item.pos ? <p className="mt-3 text-xs font-extrabold text-[#c98412]">{text(item.pos)}</p> : null}
          <p className="hanzi mt-2 text-4xl leading-snug">
            {colorText(item.hanzi, marks, (char) => speakChinese(char, progress.muted), (char) => text("Nghe chữ {char}", { char }))}
          </p>
          <p className="mt-2 font-bold text-jade">{item.pinyin}</p>
          <p className="mt-1 text-soft">{text(item.meaning)}</p>
          <button type="button" className="mt-3 text-sm font-bold text-soft" onClick={() => speakChinese(item.hanzi, progress.muted)}>{text("Nghe cả thẻ")}</button>
          {score !== null ? <p className="mt-3 text-2xl font-extrabold text-cinnabar">{score}%</p> : null}
          {coin ? <p className="mt-2 text-xl font-extrabold text-[#c98412]">+{coin} xu</p> : null}
        </div>
        {note ? <p className="mt-3 text-sm leading-6 text-soft">{note}</p> : null}
        <div className="mt-4 grid grid-cols-4 gap-2">
          <button type="button" className="rounded-2xl bg-white py-3 text-sm font-extrabold" onClick={() => speakChinese(item.hanzi, progress.muted)}>{text("Nghe")}</button>
          <button type="button" className="rounded-2xl bg-jade py-3 text-sm font-extrabold text-white" disabled={busy} onClick={() => void grade()}>{busy ? "..." : text("Mic")}</button>
          <Link href={item.kind === "word" ? `/viet/luyen/?c=${code}` : `/viet/?bai=${lesson.id}`} className="rounded-2xl bg-white py-3 text-center text-sm font-extrabold">{text("Viết")}</Link>
          <button type="button" className="rounded-2xl bg-cinnabar py-3 text-sm font-extrabold text-white" onClick={next}>{text("Tiếp")}</button>
        </div>
        <button type="button" className="mt-3 w-full text-sm font-bold text-soft" onClick={selfPass}>{text("Tự chấm: tạm đạt")}</button>
        <button type="button" className="mt-2 w-full text-sm font-bold text-cinnabar" onClick={simulateWrong}>{text("Giả lập chữ sai")}</button>
      </div>
      {coin ? <div className="toast-pop pointer-events-none fixed bottom-28 left-1/2 z-40 rounded-full bg-gold px-4 py-2 text-lg font-extrabold text-ink">+{coin} xu</div> : null}
    </div>
  );
}

function buildQueue(words: CourseWord[], sentences: CourseLine[]): Item[] {
  return [
    ...words.map((word) => ({ kind: "word" as const, id: word.id, hanzi: word.hanzi, pinyin: word.pinyin, meaning: word.meaning, pos: word.pos, image: word.image })),
    ...sentences.map((sentence) => ({ kind: "sentence" as const, id: sentence.id, hanzi: sentence.hanzi, pinyin: sentence.pinyin, meaning: sentence.meaning })),
  ];
}

function colorText(text: string, marks: CharMark[] | null, onBad: (char: string) => void, label: (char: string) => string) {
  if (!marks) return text;
  let index = 0;
  return [...text].map((char, key) => {
    if (!/[\u3400-\u9fff]/.test(char)) return <span key={key}>{char}</span>;
    const mark = marks[index] ?? "unknown";
    index += 1;
    if (mark === "bad") {
      return (
        <button key={key} type="button" className="text-cinnabar" onClick={() => onBad(char)} aria-label={label(char)}>
          {char}
        </button>
      );
    }
    const color = mark === "good" ? "text-jade" : "text-ink";
    return <span key={key} className={color}>{char}</span>;
  });
}
