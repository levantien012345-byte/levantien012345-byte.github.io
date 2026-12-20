"use client";
import { ExitButton } from "./exit-button";
import { isLessonDone, markLessonDone } from "@/lib/lesson-run";
import { EntryChoiceDialog } from "./entry-choice";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLesson, type CourseWord, type CourseLine } from "@/lib/level-store";
import { PASS_SCORE } from "@/lib/economy";
import { mockAssessment, mockPercentile, mockWrongIndexes, resultFromAssessment, type CharMark } from "@/lib/pronunciation";
import { segmentIntro } from "@/lib/intro-lexicon";
import { setIntroReturn } from "@/lib/intro-session";
import { addPractice, removePractice } from "@/lib/intro-practice";
import { isStudioLesson } from "@/lib/studio-pack";
import { useQueryParam } from "@/lib/query";
import { playCue, primeAudio, speechRecognitionAvailable, stopSpeaking, unlockLessonAudio } from "@/lib/speech";
import { speakClip } from "@/lib/vocab-clip";
import { XU_UNLOCK } from "@/lib/unlock";
import { scoreLevel1Reading } from "@/lib/l1-mic";
import { bindMicWarmup, finishActiveListen, scoreV2Enabled } from "@/lib/mic-v2";
import { useMicOpening } from "./mic-opening";
import { HeardLine } from "./heard-line";
import type { Gloss } from "@/i18n";
import { useText } from "@/i18n/locale";
import { dictPress, dictTone, ModelButtons, PointHint, SoundToggle, Twemoji, usePointHint } from "./lesson-flow";
import { ScoreHud, useLessonScore } from "./lesson-score";
import { EmptyState, ScreenHeader, useLearning } from "./providers";

type Item = { kind: "word" | "sentence"; id: string; hanzi: string; pinyin: string; meaning: Gloss | string; pos?: string; image?: string };

export function ReadAlong() {
  const text = useText();
  const id = useQueryParam("id");
  const part = useQueryParam("phan");
  const view = useLesson(id);
  const lesson = view.status === "ready" ? view.lesson : null;
  const { progress, passSentence, passWord, finishQuiz, passTopic } = useLearning();
  // Sentences read correctly in this visit: each pays 1 xu once, and all of them correct = lesson passed.
  const [runPassed, setRunPassed] = useState<string[]>([]);
  const points = useLessonScore();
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
  const [heardLine, setHeardLine] = useState<{ transcript: string; marks: Array<"good" | "bad"> } | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [coin, setCoin] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [missMode, setMissMode] = useState<"none" | "alternate" | "second">("none");
  const ready = order.length ? order : queue.map((_, index) => index);
  useEffect(() => bindMicWarmup(lesson?.id), [lesson?.id]);
  const item = queue[ready[cursor] ?? 0];

  if (id === null || view.status === "loading") return <p className="px-4 pt-16 text-center font-bold">{text("Đang mở bài...")}</p>;
  if (view.status === "unready") return <EmptyState title="Bài này chưa có nội dung" body="Chủ đề đã được duyệt. Bản này chưa có thẻ đọc." />;
  if (!lesson || !item) return <EmptyState title="Không có thẻ" body="Bài này chưa có câu để đọc." />;
  if (isStudioLesson(lesson.id) && part === "cau") {
    return <IntroSentenceDeck lessonId={lesson.id} sentences={lesson.parts.flatMap((entry) => entry.sentences)} />;
  }

  const passedCount = sentences.filter((sentence) => (progress.passed[sentence.id] ?? 0) >= PASS_SCORE).length;

  async function grade() {
    // v33: tapping Mic again while it listens scores what was heard right away.
    if (busyRef.current && finishActiveListen()) return;
    busyRef.current = true;
    setBusy(true);
    setNote("");
    try {
      const heard = await scoreLevel1Reading(item.hanzi, lesson?.id);
      if (!heard.ok) {
        setNote(text(heard.reason === "denied" ? "Bật micro trong Cài đặt rồi thử lại." : "Chưa nghe rõ. Bạn nói lại nhé."));
        return;
      }
      setHeardLine(heard.transcript ? { transcript: heard.transcript, marks: heard.marks } : null);
      show(heard.score, [], heard.approximate ? text("Điểm ước lượng: {score}", { score: heard.score }) : text("Máy nghe được: {text}", { text: heard.transcript }));
    } catch {
      setNote(text("Chưa nghe rõ. Bạn nói lại nhé."));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function show(nextScore: number, nextMarks: CharMark[], extra: string) {
    points.awardReading(nextScore);
    setScore(nextScore);
    setMarks(nextMarks);
    const pay = item.kind === "sentence" && nextScore >= PASS_SCORE && !runPassed.includes(item.id);
    const coinValue = item.kind === "sentence" ? passSentence(item.id, nextScore, pay) : (passWord(item.id, nextScore), 0);
    if (pay) setRunPassed((current) => [...current, item.id]);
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
    if (XU_UNLOCK && (progress.passed[item.id] ?? 0) >= PASS_SCORE) {
      setNote(text("Câu này bạn đã tự chấm rồi. Sang câu tiếp theo nhé."));
      return;
    }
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
    const after = new Set([...runPassed, ...(nextScore >= PASS_SCORE ? [item.id] : [])]);
    const all = sentences.every((sentence) => after.has(sentence.id));
    if (all) {
      finishQuiz(lesson.id, 100);
      passTopic(lesson.id);
    }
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
      <div className="flex justify-end px-4"><ScoreHud /></div>
      <div className="px-4">
        <div className="h-2 overflow-hidden rounded-full bg-[#f3e0d0]">
          <div className="h-full bg-cinnabar" style={{ width: `${((cursor + 1) / ready.length) * 100}%` }} />
        </div>
        <p className="mt-2 text-center text-xs font-bold text-soft">{item.kind === "word" ? text("Thẻ từ") : text("Thẻ câu")} · {cursor + 1}/{ready.length}</p>
        <div className="card mt-3 w-full px-4 py-6 text-center">
          {item.kind === "word" && item.image ? (
            // Twemoji SVG is already the shipped asset. next/image does not shrink it on a static export.
            // eslint-disable-next-line @next/next/no-img-element
            <Twemoji code={item.image} className="mx-auto h-20 w-20" />
          ) : (
            <div className="text-5xl">{lesson.icon}</div>
          )}
          {item.pos ? <p className="mt-3 text-xs font-extrabold text-[#c98412]">{text(item.pos)}</p> : null}
          <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-2 text-4xl leading-snug">
            {colorText(item.hanzi, marks, (char) => speakClip(char, progress.muted), (char) => text("Nghe chữ {char}", { char }))}
            {heardLine ? <HeardLine transcript={heardLine.transcript} marks={heardLine.marks} /> : null}
          </p>
          <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-2 font-bold text-jade">{item.pinyin}</p>
          <p className="mt-1 text-soft">{text(item.meaning)}</p>
          <button type="button" className="mt-3 text-sm font-bold text-soft" onClick={() => speakClip(item.hanzi, progress.muted)}>{text("Nghe cả thẻ")}</button>
          {score !== null ? <p className="mt-3 text-2xl font-extrabold text-cinnabar">{score}%</p> : null}
          {coin ? <p className="mt-2 text-xl font-extrabold text-[#c98412]">+{text("{n} xu", { n: coin })}</p> : null}
        </div>
        {note ? <p className="mt-3 text-sm leading-6 text-soft">{note}</p> : null}
        <div className="mt-4 grid grid-cols-4 gap-2">
          <button type="button" className="rounded-2xl bg-white py-3 text-sm font-extrabold" onClick={() => speakClip(item.hanzi, progress.muted)}>{text("Nghe")}</button>
          <button type="button" className="rounded-2xl bg-jade py-3 text-sm font-extrabold text-white" data-mic-button="true" onClick={() => void grade()}>{busy ? "..." : text("Mic")}</button>
          <Link href={item.kind === "word" ? `/viet/luyen/?c=${code}` : `/viet/?bai=${lesson.id}`} className="rounded-2xl bg-white py-3 text-center text-sm font-extrabold">{text("Viết")}</Link>
          <button type="button" className="rounded-2xl bg-cinnabar py-3 text-sm font-extrabold text-white" onClick={next}>{text("Tiếp")}</button>
        </div>
        {/* In xu mode xu are earned by really reading: self-grading only appears on a device that cannot hear speech at all. */}
        {!XU_UNLOCK || !speechRecognitionAvailable() ? (
          <button type="button" className="mt-3 w-full text-sm font-bold text-soft" onClick={selfPass}>{text(XU_UNLOCK ? "Máy này không nghe được giọng. Tự chấm sau khi đọc to" : "Tự chấm: tạm đạt")}</button>
        ) : null}
        {XU_UNLOCK ? null : <button type="button" className="mt-2 w-full text-sm font-bold text-cinnabar" onClick={simulateWrong}>{text("Giả lập chữ sai")}</button>}
      </div>
      {coin ? <div className="toast-pop pointer-events-none fixed bottom-28 left-1/2 z-40 rounded-full bg-gold px-4 py-2 text-lg font-extrabold text-ink">+{text("{n} xu", { n: coin })}</div> : null}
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

const DECK_KEY = "tieulong.intro-cau.v1";

type DeckRead = {
  tries: number;
  score: number | null;
  passed: boolean;
  flagged: boolean;
  percentile: number | null;
  block: "unsupported" | "denied" | null;
  marks: CharMark[] | null;
  /** This sentence already paid its xu in the current run. */
  paid?: boolean;
};

function loadDeck(key = DECK_KEY) {
  if (typeof window === "undefined") return { cursor: 0, reads: {} as Record<string, DeckRead> };
  try {
    const raw = sessionStorage.getItem(key) ?? localStorage.getItem(key);
    if (!raw) return { cursor: 0, reads: {} as Record<string, DeckRead> };
    return JSON.parse(raw) as { cursor: number; reads: Record<string, DeckRead> };
  } catch {
    return { cursor: 0, reads: {} as Record<string, DeckRead> };
  }
}

function deckPraise(score: number) {
  if (score >= 90) return "Tuyệt quá!";
  if (score >= 70) return "Tốt lắm!";
  if (score >= 40) return "Đạt rồi, cố thêm chút nhé";
  return "Gần được rồi";
}

function IntroSentenceDeck({ sentences, lessonId }: { sentences: CourseLine[]; lessonId: string }) {
  const micOpening = useMicOpening();
  const text = useText();
  const points = useLessonScore();
  const { progress, passSentence, passTopic } = useLearning();
  const [booted, setBooted] = useState(false);
  const [coinFlash, setCoinFlash] = useState<string | null>(null);
  const [finish, setFinish] = useState<{ ok: boolean; missed: number; earned: number } | null>(null);
  const [cursor, setCursor] = useState(0);
  const [reads, setReads] = useState<Record<string, DeckRead>>({});
  const [listening, setListening] = useState(false);
  const [burst, setBurst] = useState(0);
  const [deckHeard, setDeckHeard] = useState<{ transcript: string; marks: Array<"good" | "bad"> } | null>(null);
  const [deckHint, setDeckHint] = useState("");
  const pointHint = usePointHint();
  useEffect(() => bindMicWarmup(lessonId), [lessonId]);
  const deckKey = lessonId === "l1-00" ? DECK_KEY : `${DECK_KEY}:${lessonId}`;
  const [deckAsk, setDeckAsk] = useState<{ kind: "resume" | "completed"; saved: { cursor: number; reads: Record<string, DeckRead> } | null } | null>(null);
  const line = sentences[cursor];

  useEffect(() => {
    const saved = loadDeck(deckKey);
    const rawStep = new URLSearchParams(window.location.search).get("buoc");
    const step = Number(rawStep);
    const urlStep = rawStep !== null && Number.isFinite(step) && step >= 0;
    if (!urlStep && saved.cursor > 0 && saved.cursor < sentences.length) {
      // Saved position: start at 0 underneath and ask "Học tiếp" / "Học lại từ đầu".
      setDeckAsk({ kind: "resume", saved });
      setCursor(0);
      setReads({});
    } else if (!urlStep && isLessonDone(`${lessonId}:cau`)) {
      setDeckAsk({ kind: "completed", saved: null });
      setCursor(0);
      setReads({});
    } else {
      setCursor(urlStep ? Math.min(step, Math.max(0, sentences.length - 1)) : saved.cursor);
      setReads(saved.reads ?? {});
    }
    setBooted(true);
  }, [sentences.length, deckKey]);

  useEffect(() => {
    if (!booted || deckAsk) return;
    sessionStorage.setItem(deckKey, JSON.stringify({ cursor, reads }));
    localStorage.setItem(deckKey, JSON.stringify({ cursor, reads }));
    setIntroReturn(`/doc/?id=${lessonId}&phan=cau&buoc=${cursor}`);
  }, [booted, cursor, reads, deckKey, lessonId]);

  if (!booted || !line) return <p className="px-4 pt-16 text-center font-bold">{text("Đang mở bài...")}</p>;

  const read = reads[line.id];
  const unlocked = Boolean(read && (read.passed || read.flagged || read.block));
  const slow = [...line.hanzi].filter((char) => /[\u3400-\u9fff]/.test(char)).length > 5;

  async function grade() {
    // v33: tapping the mic again while listening scores what was heard right away.
    if (listening && finishActiveListen()) return;
    if (listening) return;
    primeAudio();
    stopSpeaking();
    setListening(true);
    try {
      const heard = await scoreLevel1Reading(line.hanzi, lessonId);
      if (!heard.ok) {
        setDeckHeard(null);
        setDeckHint(text(heard.reason === "denied" ? "Bật micro trong Cài đặt rồi thử lại." : "Chưa nghe rõ. Bạn nói lại nhé."));
        return;
      }
      setDeckHint("");
      points.markSpoken(line.id);
      const result = { score: heard.score, marks: null as CharMark[] | null };
      setDeckHeard(heard.transcript ? { transcript: heard.transcript, marks: heard.marks } : null);
      const percentile = result.score >= 90 ? mockPercentile(result.score) : null;
      const prev = reads[line.id];
      const tries = (prev?.tries ?? 0) + 1;
      const passed = Boolean(prev?.passed) || result.score >= 40;
      // 1.1 xu rule: the first correct read of each sentence in this run pays 1 xu.
      const pay = result.score >= PASS_SCORE && !prev?.paid;
      const coin = passSentence(line.id, result.score, pay);
      setCoinFlash(coin > 0 ? line.id : null);
      const deckItem = { id: `deck:${line.id}`, hanzi: line.hanzi, pinyin: line.pinyin, vi: line.meaning.vi };
      if (passed) removePractice(deckItem.id);
      else if (!prev?.passed && tries >= 3 && addPractice(deckItem)) pointHint.flash();
      setReads((current) => {
        const prev = current[line.id];
        const tries = (prev?.tries ?? 0) + 1;
        return {
          ...current,
          [line.id]: {
            tries,
            score: result.score,
            passed: Boolean(prev?.passed) || result.score >= 40,
            flagged: Boolean(prev?.flagged) || (result.score < 40 && tries >= 3),
            percentile: percentile ?? prev?.percentile ?? null,
            block: null,
            marks: result.marks,
            paid: Boolean(prev?.paid) || result.score >= PASS_SCORE,
          },
        };
      });
      points.awardReading(result.score);
      if (result.score >= 90) setBurst((value) => value + 1);
      playCue(result.score >= 90 ? "jingle" : result.score >= 40 ? "ting" : "soft", progress.muted);
    } finally {
      setListening(false);
    }
  }

  function next() {
    const upcoming = sentences[cursor + 1];
    if (upcoming) speakClip(upcoming.hanzi);
    else unlockLessonAudio();
    if (cursor + 1 >= sentences.length) {
      points.finish();
      // 1.1 rule: the lesson is passed only when this run read every sentence correctly.
      const missed = sentences.filter((sentence) => !reads[sentence.id]?.passed).length;
      const earned = sentences.filter((sentence) => reads[sentence.id]?.paid).length;
      if (missed === 0) {
        passTopic(lessonId);
        markLessonDone(`${lessonId}:cau`);
      }
      try { sessionStorage.removeItem(deckKey); localStorage.removeItem(deckKey); } catch { /* ignore */ }
      setFinish({ ok: missed === 0, missed, earned });
      return;
    }
    setCoinFlash(null);
    setCursor((value) => value + 1);
  }

  function skipCard() {
    if (read?.score == null) {
      if (scoreV2Enabled(lessonId)) points.leaveUnscored(line.id);
      else points.skipMic();
    }
    unlockLessonAudio();
    const deckItem = { id: `deck:${line.id}`, hanzi: line.hanzi, pinyin: line.pinyin, vi: line.meaning.vi };
    if (addPractice(deckItem)) pointHint.flash();
    next();
  }

  const blocked = read?.block === "denied"
    ? "Chưa được dùng micro. Bạn có thể bỏ qua thẻ này."
    : read?.block === "unsupported"
      ? "Máy này không nhận được giọng nói. Bạn có thể bỏ qua thẻ này."
      : "";

  function restartDeck() {
    try { sessionStorage.removeItem(deckKey); localStorage.removeItem(deckKey); } catch { /* ignore */ }
    setFinish(null);
    setCoinFlash(null);
    setDeckHeard(null);
    setDeckHint("");
    setReads({});
    setCursor(0);
  }

  return (
    <div className="intro-large min-h-dvh bg-[#fff6ea] pb-28">
      {finish ? (
        <DeckFinish
          ok={finish.ok}
          missed={finish.missed}
          earned={finish.earned}
          total={sentences.length}
          balance={Math.floor(progress.xu)}
          backHref={`/bai/hoc/?id=${lessonId}`}
          onRestart={restartDeck}
        />
      ) : null}
      {deckAsk ? (
        <EntryChoiceDialog
          kind={deckAsk.kind}
          hint={deckAsk.saved ? text("Bạn đang học tới câu {x}/{y}", { x: deckAsk.saved.cursor + 1, y: sentences.length }) : undefined}
          backHref={`/bai/hoc/?id=${lessonId}`}
          onContinue={() => {
            if (deckAsk.saved) {
              setCursor(Math.min(deckAsk.saved.cursor, Math.max(0, sentences.length - 1)));
              setReads(deckAsk.saved.reads ?? {});
            }
            setDeckAsk(null);
          }}
          onRestart={() => {
            try { sessionStorage.removeItem(deckKey); localStorage.removeItem(deckKey); } catch { /* ignore */ }
            setCursor(0);
            setReads({});
            setDeckAsk(null);
          }}
        />
      ) : null}
      <header className="sticky top-0 z-20 flex items-center gap-2 bg-paper/95 px-3 pt-[max(0.6rem,env(safe-area-inset-top))] pb-2 backdrop-blur">
        <ExitButton href={`/bai/hoc/?id=${lessonId}`} />
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#f3e0d0]"><div className="h-full bg-cinnabar" style={{ width: `${((cursor + 1) / sentences.length) * 100}%` }} /></div>
        <SoundToggle />
        <ScoreHud />
      </header>
      <div className="px-4 pt-3">
        <p className="text-center text-xs font-bold text-soft">{text("Thẻ câu")} · {cursor + 1}/{sentences.length}</p>
        <div className="card relative mt-3 px-4 py-6 text-center">
          {read && read.score != null && read.score >= 90 ? <DeckConfetti burst={burst} /> : null}
          <GlossLine hanzi={line.hanzi} marks={read?.marks ?? null} />
          {deckHeard ? <HeardLine transcript={deckHeard.transcript} marks={deckHeard.marks} /> : null}
          <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-2 text-sm font-bold text-jade">{line.pinyin}</p>
          <p className="mt-1 text-soft">{text(line.meaning)}</p>
          {listening ? <p className="mt-3 text-base font-extrabold text-cinnabar">{text(micOpening ? "Đang mở mic" : "Đang nghe...")}</p> : null}
          {blocked ? <p className="mt-3 text-sm font-bold text-cinnabar">{text(blocked)}</p> : null}
          {deckHint ? <p data-mic-note className="mt-3 text-sm font-medium leading-5 text-soft">{deckHint}{deckHint === text("Bật micro trong Cài đặt rồi thử lại.") ? <span className="mt-1 block text-xs">{text("Cài đặt > Safari > Micro")}</span> : null}</p> : null}
          {read && read.score != null ? (
            <div className="mt-3">
              <p className="text-lg font-extrabold">{text("{score} điểm", { score: read.score })}</p>
              <p className={`text-base font-extrabold ${read.score < 40 ? "text-cinnabar" : "text-jade"}`}>{text(deckPraise(read.score))}</p>
              {read.score >= 90 && read.percentile != null ? <p className="mt-1 text-sm font-bold text-soft">{text("Bạn phát âm chuẩn hơn {n}% người chơi khác", { n: read.percentile })}</p> : null}
              {coinFlash === line.id ? <p className="mt-1 text-base font-extrabold text-[#c98412]">{text("Đọc đúng +1 xu")}</p> : null}
            </div>
          ) : null}
          <ModelButtons line={line.hanzi} listening={listening} onMic={() => void grade()} slow={slow} />
          <button type="button" className="mt-4 h-11 w-full rounded-full bg-white font-extrabold text-ink" onClick={skipCard}>{text("Bỏ qua")}</button>
        </div>
        <button type="button" disabled={!unlocked} className={`mt-4 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white ${unlocked ? "" : "opacity-40"}`} onClick={next}>{text("Tiếp tục")}</button>
        <PointHint show={pointHint.show} />
      </div>
    </div>
  );
}

function DeckFinish({ ok, missed, earned, total, balance, backHref, onRestart }: { ok: boolean; missed: number; earned: number; total: number; balance: number; backHref: string; onRestart: () => void }) {
  const text = useText();
  const primary = "mt-5 h-14 w-full rounded-full bg-cinnabar text-lg font-extrabold text-white active:scale-[0.98]";
  const secondary = "mt-3 grid h-14 w-full place-items-center rounded-full border-2 border-ink/25 bg-white text-lg font-extrabold text-ink active:scale-[0.98]";
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/55 px-6" role="dialog" aria-modal="true" aria-labelledby="deck-finish-title" data-deck-finish={ok ? "pass" : "fail"}>
      <div className="w-full max-w-xs rounded-3xl border border-ink/10 bg-[#fff6ea] p-5 text-center text-ink shadow-xl">
        <p className="text-4xl" aria-hidden>{ok ? "🎉" : "💪"}</p>
        <h2 id="deck-finish-title" className="mt-1 text-xl font-extrabold leading-7">{ok ? text("Qua bài rồi!") : text("Chưa qua bài")}</h2>
        <p className="mt-2 text-base font-bold text-ink/75">
          {ok ? text("Bạn đọc đúng hết {n} câu.", { n: total }) : text("Còn {n}/{total} câu chưa đọc đúng. Phải đọc đúng hết các câu mới qua bài.", { n: missed, total })}
        </p>
        <p className="mt-3 text-lg font-extrabold text-[#c98412]">{text("Lần này +{n} xu · Bạn có {balance} xu", { n: earned, balance })}</p>
        {ok ? (
          <>
            <Link href={backHref} className={`${primary} grid place-items-center`}>{text("Về bài học")}</Link>
            <button type="button" className={secondary} onClick={onRestart}>{text("Đọc lại để kiếm thêm xu")}</button>
          </>
        ) : (
          <>
            <button type="button" className={primary} onClick={onRestart}>{text("Học lại từ đầu")}</button>
            <Link href={backHref} className={secondary}>{text("Về bài học")}</Link>
          </>
        )}
      </div>
    </div>
  );
}

function GlossLine({ hanzi, marks }: { hanzi: string; marks: CharMark[] | null }) {
  let han = 0;
  return (
    <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-3xl leading-snug">
      {segmentIntro(hanzi).map((part, index) => {
        const body = [...part.text].map((char, charIndex) => {
          if (!/[\u3400-\u9fff]/.test(char)) return <span key={charIndex}>{char}</span>;
          const mark = marks?.[han] ?? null;
          han += 1;
          const tone = mark === "good" ? "text-jade" : mark === "bad" ? "text-cinnabar" : "";
          return <span key={charIndex} className={tone}>{char}</span>;
        });
        if (!part.gloss) return <span key={index}>{body}</span>;
        return (
          <button key={index} type="button" className={dictTone(part.text)} {...dictPress(part.gloss)}>
            {body}
          </button>
        );
      })}
    </p>
  );
}

function DeckConfetti({ burst }: { burst: number }) {
  const bits = Array.from({ length: 14 }, (_, index) => index);
  return (
    <span key={burst} className="pointer-events-none absolute inset-0" aria-hidden>
      {bits.map((index) => (
        <span
          key={index}
          className="confetti-bit"
          style={{
            left: `${18 + (index * 37) % 64}%`,
            top: "42%",
            background: ["#E23D2B", "#F0B429", "#0F8F72", "#F5A623", "#fff"][index % 5],
            ["--dx" as string]: `${(index % 2 ? 1 : -1) * (16 + (index % 5) * 12)}px`,
            ["--dy" as string]: `${-28 - (index % 6) * 14}px`,
            animationDelay: `${(index % 5) * 40}ms`,
          }}
        />
      ))}
    </span>
  );
}
