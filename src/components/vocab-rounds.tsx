"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Mic, Pause, Play, Turtle, Volume2 } from "lucide-react";
import { useLesson, type CourseWord } from "@/lib/level-store";
import { useQueryParam } from "@/lib/query";
import { useText } from "@/i18n/locale";
import { listenChinese, playCue, primeAudio, stopSpeaking } from "@/lib/speech";
import { playVocabModel, playVocabSlow, preloadVocabClips } from "@/lib/vocab-clip";
import { createPronunciationScorer, mockAssessment, mockPercentile, resultFromAssessment, type CharMark } from "@/lib/pronunciation";
import { scoreReading } from "@/lib/pinyin-score";
import { segmentIntro } from "@/lib/intro-lexicon";
import { blankParts, cardImage, cardLine, planUsageRounds, planVocabRounds, retryQuiz, reviewSteps, roundTotals, type VocabStep } from "@/lib/vocab-rounds";
import { EmptyState, useLearning } from "./providers";
import { Twemoji } from "./lesson-flow";

const COIN = 2;

export function VocabRounds() {
  const text = useText();
  const id = useQueryParam("id");
  const view = useLesson(id);
  const lesson = view.status === "ready" ? view.lesson : null;
  const words = useMemo(() => lesson?.parts.flatMap((part) => part.words) ?? [], [lesson]);
  const bare = lesson?.id === "l3-01";
  const planned = useMemo(() => (bare ? planUsageRounds(words) : planVocabRounds(words)), [bare, words]);
  const totals = roundTotals(words);
  const { progress, grantXu, markWord, recordSpeak } = useLearning();
  const planKey = planned.map((item) => item.id).join("|");
  const [planSeen, setPlanSeen] = useState(planKey);
  const [steps, setSteps] = useState<VocabStep[]>(planned);
  const [cursor, setCursor] = useState(0);
  const [paused, setPaused] = useState(false);
  const [combo, setCombo] = useState(0);
  const [burst, setBurst] = useState(0);
  const [showCombo, setShowCombo] = useState(0);
  const [sheet, setSheet] = useState<{ ok: boolean; title: string; replay: string; hanzi: string; pinyin: string; vi?: string; th?: string } | null>(null);
  const [sheetGloss, setSheetGloss] = useState(true);
  const [micNote, setMicNote] = useState("");
  const [listening, setListening] = useState(false);
  const [reviewDone, setReviewDone] = useState(false);
  const [misses, setMisses] = useState<Record<string, number>>({});
  const audio = useRef<(() => void) | null>(null);
  if (planKey !== planSeen) {
    setPlanSeen(planKey);
    setSteps(planned);
    setCursor(0);
    setReviewDone(false);
    setSheet(null);
    setMisses({});
  }
  const step = steps[cursor];

  useEffect(() => {
    if (!lesson) return;
    preloadVocabClips(words.flatMap((word) => [word.hanzi, ...(word.examples ?? []).map((line) => line.hanzi)]));
  }, [lesson, words]);

  const learnHanzi = bare && step?.kind === "learn" ? words.find((word) => word.id === step.wordId)?.hanzi ?? "" : "";
  const learnKey = step?.kind === "learn" ? step.id : "";
  useEffect(() => {
    if (!learnHanzi) return;
    primeAudio();
    audio.current?.();
    audio.current = playVocabModel(learnHanzi);
  }, [learnHanzi, learnKey]);

  const cueKey = bare && step && (step.kind === "judge" || step.kind === "listen" || step.kind === "sent-listen" || step.kind === "blank" || step.kind === "meaning") ? step.id : "";
  const cueText = cueFor(step, words);
  useEffect(() => {
    if (!cueKey || !cueText) return;
    primeAudio();
    audio.current?.();
    audio.current = playVocabModel(cueText);
  }, [cueKey, cueText]);

  useEffect(() => () => {
    audio.current?.();
    stopSpeaking();
  }, []);

  const play = useCallback((textValue: string) => {
    primeAudio();
    audio.current?.();
    audio.current = playVocabModel(textValue);
  }, []);

  const playSlow = useCallback((textValue: string) => {
    primeAudio();
    audio.current?.();
    audio.current = playVocabSlow(textValue);
  }, []);

  function byId(wordId: string) {
    return words.find((word) => word.id === wordId) ?? words[0];
  }

  function finishQuiz(ok: boolean, word: CourseWord, replay: string, title: string, failedKind: string, pinyin = word.pinyin, gloss?: { vi: string; th: string }) {
    if (ok) {
      const next = combo + 1;
      setCombo(next);
      setBurst((value) => value + 1);
      if (next >= 2) setShowCombo(next);
      grantXu(COIN);
      markWord(word.id, true);
    } else {
      setCombo(0);
      setShowCombo(0);
      setMisses((current) => ({ ...current, [word.id]: (current[word.id] ?? 0) + 1 }));
      setSteps((current) => {
        if (current.slice(cursor + 1).some((item) => item.id.startsWith(`retry-${word.id}-`))) return current;
        return [...current, retryQuiz(word, words, failedKind, current.length, bare)];
      });
    }
    setSheetGloss(true);
    setSheet({ ok, title, replay, hanzi: word.hanzi, pinyin, vi: gloss?.vi, th: gloss?.th });
  }

  function advance() {
    setSheet(null);
    if (cursor + 1 < steps.length) {
      setCursor((value) => value + 1);
      return;
    }
    if (!reviewDone) {
      setSteps((current) => [...current, ...reviewSteps(words, misses, bare)]);
      setReviewDone(true);
      setCursor((value) => value + 1);
      return;
    }
    setCursor(steps.length);
  }

  async function practice(word: CourseWord) {
    primeAudio();
    setListening(true);
    setMicNote("");
    try {
      const scorer = createPronunciationScorer();
      const result = scorer.available() ? await scorer.score(word.hanzi) : resultFromAssessment(mockAssessment(word.hanzi), "mock");
      setMicNote(text("{score} điểm", { score: result.score }));
      recordSpeak(word.id, result.score);
    } catch {
      setMicNote(text("Máy này không nhận được giọng nói. Bạn có thể bỏ qua thẻ này."));
    } finally {
      setListening(false);
    }
  }

  if (view.status === "loading" || !id) return <p className="px-4 pt-16 text-center font-bold">{text("Đang mở bài...")}</p>;
  if (!lesson || !words.length) return <EmptyState title={text("Không thấy bài")} body={text("Quay lại bản đồ và chọn bài khác.")} />;

  const done = cursor >= steps.length;
  const progressWidth = Math.min(100, Math.round((cursor / Math.max(1, steps.length)) * 100));
  const roundLabel = step ? (step.round > totals.groups ? text("Ôn các từ còn yếu") : text("Vòng {n}/{total}", { n: step.round, total: totals.groups })) : "";

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#fff3e4]">
      <header className="flex items-center gap-3 px-4 pt-[max(0.6rem,env(safe-area-inset-top))]">
        <button type="button" className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-sm" aria-label={paused ? text("Tiếp tục") : text("Tạm dừng")} onClick={() => { audio.current?.(); setPaused((value) => !value); }}>
          {paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
        </button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#f3d7b4]">
          <div className="h-full rounded-full bg-[#f08a24] transition-[width] duration-300" style={{ width: `${progressWidth}%` }} />
        </div>
        <p className="min-w-14 text-right text-sm font-extrabold text-[#c98412]">{progress.xu}</p>
      </header>
      <p className="px-4 pt-2 text-center text-xs font-extrabold text-soft">{roundLabel}</p>
      <div className="relative flex-1 px-4 pt-3 pb-28">
        {burst > 0 ? <p key={burst} className="vocab-float pointer-events-none absolute top-6 right-8 z-20 text-2xl font-extrabold text-[#f08a24]">+{COIN}</p> : null}
        {showCombo >= 2 && sheet?.ok ? <p className="pointer-events-none absolute top-14 right-6 z-20 text-sm font-extrabold text-[#c98412]">{text("✨ Combo x{n} ✨", { n: showCombo })}</p> : null}
        {done ? <Done lessonId={lesson.id} /> : step?.kind === "learn" ? (
          <LearnCard key={step.id} word={byId(step.wordId)} bare={bare} note={micNote} listening={listening} atStart={cursor === 0} onPlay={() => play(byId(step.wordId).hanzi)} onSlow={() => playSlow(byId(step.wordId).hanzi)} onSlowLine={(line) => playSlow(line)} onMic={() => void practice(byId(step.wordId))} onBack={() => setCursor((value) => Math.max(0, value - 1))} onNext={advance} backHref={`/bai/hoc/?id=${lesson.id}`} />
        ) : step?.kind === "usage" ? (
          <UsageCard key={step.id} word={byId(step.wordId)} lines={step.lines} muted={progress.muted} onPlay={play} onSlow={playSlow} onStop={() => { audio.current?.(); stopSpeaking(); }} onSpeak={(wordId, score) => recordSpeak(wordId, score)} onNext={advance} />
        ) : null}
        {step && step.kind !== "learn" && step.kind !== "usage" && !done ? <QuizBody key={step.id} step={step} words={words} detail={bare} play={play} playSlow={playSlow} onGrade={finishQuiz} onContinue={() => { if (step.kind === "match" || step.kind === "sent-match") { setCombo((value) => value + 1); setBurst((value) => value + 1); grantXu(COIN); const ids = step.kind === "match" ? step.wordIds : step.items.map((item) => item.wordId); ids.forEach((wordId) => markWord(wordId, true)); } advance(); }} /> : null}
      </div>
      {sheet ? (
        <div className={`vocab-sheet fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[480px] rounded-t-3xl px-5 pt-5 pb-[max(1.2rem,env(safe-area-inset-bottom))] text-white ${sheet.ok ? "bg-[#0f8f72]" : "bg-[#e23d2b]"}`}>
          <p className="text-sm font-extrabold">{text("Đáp án đúng là:")}</p>
          <div className="mt-2 flex items-center gap-3">
            <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-white/20" aria-label={text("Nghe")} onClick={() => play(sheet.replay)}><Volume2 className="h-6 w-6" /></button>
            <div>
              <button type="button" className="text-left" onClick={() => { if (bare) setSheetGloss((value) => !value); }}>
                <p className="text-lg font-extrabold">{paint(sheet.title, sheet.hanzi, "underline")}</p>
              </button>
              {!bare || sheetGloss ? <p className="text-sm font-bold text-white/80">{sheet.pinyin}</p> : null}
              {bare && sheetGloss && sheet.vi && !sheet.title.includes(sheet.vi) ? <p className="text-sm text-white/90">{text({ vi: sheet.vi, th: sheet.th ?? sheet.vi })}</p> : null}
              {bare && sheetGloss ? <WordBreakdown sentence={sheet.title} onPlay={play} light /> : null}
            </div>
          </div>
          <button type="button" className="mt-4 h-14 w-full rounded-full bg-white text-lg font-extrabold text-ink" onClick={advance}>{text("Tiếp tục")}</button>
        </div>
      ) : null}
      {paused ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-ink/45 px-6">
          <button type="button" className="h-14 w-full max-w-xs rounded-full bg-white text-lg font-extrabold" onClick={() => setPaused(false)}>{text("Tiếp tục")}</button>
        </div>
      ) : null}
    </div>
  );
}

function LearnCard({ word, bare, note, listening, atStart, onPlay, onSlow, onSlowLine, onMic, onBack, onNext, backHref }: { word: CourseWord; bare: boolean; note: string; listening: boolean; atStart: boolean; onPlay: () => void; onSlow: () => void; onSlowLine: (hanzi: string) => void; onMic: () => void; onBack: () => void; onNext: () => void; backHref: string }) {
  const text = useText();
  const image = cardImage(word);
  const line = bare ? undefined : cardLine(word);
  return (
    <div className="card px-4 py-6 text-center">
      {image ? <Twemoji code={image} className="mx-auto h-28 w-28" /> : null}
      {bare ? <button type="button" className="hanzi text-7xl" onClick={onPlay}>{word.hanzi}</button> : !image ? <p className="hanzi text-7xl">{word.hanzi}</p> : <p className="hanzi mt-3 text-4xl">{word.hanzi}</p>}
      <p className="mt-1 font-bold text-jade">{word.pinyin}</p>
      <p className="mt-1 text-sm font-extrabold text-[#f08a24]">{text(word.pos)}</p>
      <p className="mt-1 text-soft">{text(word.meaning)}</p>
      {line ? (
        <div className="mt-4">
          <p className="hanzi text-lg leading-8">{paint(line.hanzi, word.hanzi, "text-[#f08a24]")}</p>
          <p className="mt-1 text-sm text-soft">{text(line.meaning)}</p>
          <button type="button" className="mx-auto mt-2 grid h-11 w-11 place-items-center rounded-full bg-[#f5a623] text-white" aria-label={text("Nghe chậm")} onClick={() => onSlowLine(line.hanzi)}><Turtle className="h-5 w-5" /></button>
        </div>
      ) : null}
      {listening ? <p className="mt-3 font-extrabold text-cinnabar">{text("Đang nghe...")}</p> : null}
      {note ? <p className="mt-2 text-sm font-bold">{note}</p> : null}
      <div className="mt-6 flex items-center justify-between">
        {atStart ? <Link href={backHref} className="grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Quay lại")}><ChevronLeft className="h-6 w-6" /></Link> : <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Quay lại")} onClick={onBack}><ChevronLeft className="h-6 w-6" /></button>}
        <button type="button" className="grid h-14 w-14 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Nghe")} onClick={onPlay}><Volume2 className="h-7 w-7" /></button>
        <button type="button" className="grid h-14 w-14 place-items-center rounded-full bg-jade text-white shadow-sm" aria-label={text("Mic")} onClick={onMic}><Mic className="h-7 w-7" /></button>
        {bare ? null : <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-[#f5a623] text-white shadow-sm" aria-label={text("Nghe chậm")} onClick={onSlow}><Turtle className="h-6 w-6" /></button>}
        <button type="button" className="grid h-14 w-14 place-items-center rounded-full bg-[#f08a24] text-white shadow-sm" aria-label={text("Tiếp")} onClick={onNext}><ChevronRight className="h-7 w-7" /></button>
      </div>
    </div>
  );
}

function praiseFor(score: number) {
  if (score >= 90) return "Tuyệt quá!";
  if (score >= 70) return "Tốt lắm!";
  if (score >= 40) return "Đạt rồi, cố thêm chút nhé";
  return "Gần được rồi";
}

function UsageCard({ word, lines, muted, onPlay, onSlow, onStop, onSpeak, onNext }: { word: CourseWord; lines: { hanzi: string; pinyin: string; meaning: { vi: string; th: string } }[]; muted: boolean; onPlay: (value: string) => void; onSlow: (value: string) => void; onStop: () => void; onSpeak: (wordId: string, score: number) => void; onNext: () => void }) {
  const text = useText();
  const [lineIndex, setLineIndex] = useState(0);
  const [tries, setTries] = useState(0);
  const [score, setScore] = useState<number | null>(null);
  const [marks, setMarks] = useState<CharMark[]>([]);
  const [praise, setPraise] = useState("");
  const [block, setBlock] = useState("");
  const [listening, setListening] = useState(false);
  const [percentile, setPercentile] = useState<number | null>(null);
  const wait = useRef<number | null>(null);
  const line = lines[Math.min(lineIndex, lines.length - 1)];
  const spoken = line?.hanzi ?? "";
  useEffect(() => {
    if (!spoken) return;
    onPlay(spoken);
  }, [onPlay, spoken]);
  useEffect(() => () => { if (wait.current != null) window.clearTimeout(wait.current); }, []);
  function goOn() {
    if (lineIndex + 1 < lines.length) {
      setLineIndex((value) => value + 1);
      setTries(0);
      setScore(null);
      setMarks([]);
      setPraise("");
      setBlock("");
      setPercentile(null);
      return;
    }
    onNext();
  }
  async function grade() {
    if (listening || !line) return;
    if (wait.current != null) window.clearTimeout(wait.current);
    primeAudio();
    onStop();
    setListening(true);
    setBlock("");
    try {
      const heard = await listenChinese();
      if (!heard.ok) {
        setBlock(heard.reason === "denied" ? "Chưa được dùng micro. Bạn có thể bỏ qua thẻ này." : "Máy này không nhận được giọng nói. Bạn có thể bỏ qua thẻ này.");
        return;
      }
      const result = scoreReading(line.hanzi, heard.alternatives);
      const nextTries = tries + 1;
      setTries(nextTries);
      setScore(result.score);
      setMarks(result.marks);
      setPraise(praiseFor(result.score));
      setPercentile(result.score >= 90 ? mockPercentile(result.score) : null);
      onSpeak(word.id, result.score);
      playCue(result.score >= 90 ? "jingle" : result.score >= 40 ? "ting" : "soft", muted);
      if (result.score >= 40 || nextTries >= 3) wait.current = window.setTimeout(goOn, 700);
    } finally {
      setListening(false);
    }
  }
  return (
    <div className="card px-4 py-6 text-center">
      <p className="hanzi text-3xl">{word.hanzi}</p>
      <p className="mt-1 text-sm font-extrabold text-[#f08a24]">{text(word.pos)}</p>
      {lines.map((item, index) => {
        const current = index === lineIndex;
        return (
          <div key={item.hanzi} className={`mt-5 ${current ? "" : "opacity-45"}`}>
            <TappableSentence sentence={item.hanzi} pinyin={item.pinyin} focus={word.hanzi} marks={current ? marks : []} onPlay={onPlay} className="text-lg leading-8" />
            <p className="mt-1 text-sm text-soft">{text(item.meaning)}</p>
            <div className="mt-2 flex justify-center gap-3">
              <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Nghe")} onClick={() => onPlay(item.hanzi)}><Volume2 className="h-6 w-6" /></button>
              <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-[#f5a623] text-white" aria-label={text("Nghe chậm")} onClick={() => onSlow(item.hanzi)}><Turtle className="h-6 w-6" /></button>
            </div>
          </div>
        );
      })}
      <p className="mt-4 text-sm font-extrabold text-cinnabar">{text("Đến lượt bạn")}</p>
      <button type="button" className={`mx-auto mt-2 grid h-14 w-14 place-items-center rounded-full text-white ${listening ? "animate-pulse bg-cinnabar" : "bg-jade"}`} aria-label={text("Mic")} disabled={listening} onClick={() => void grade()}><Mic className="h-7 w-7" /></button>
      {listening ? <p className="mt-3 font-extrabold text-cinnabar">{text("Đang nghe...")}</p> : null}
      {block ? <p className="mt-3 text-sm font-bold text-cinnabar">{text(block)}</p> : null}
      {score != null ? (
        <div className="mt-3">
          <p className="text-lg font-extrabold">{text("{score} điểm", { score })}</p>
          <p className={`text-base font-extrabold ${score < 40 ? "text-cinnabar" : "text-jade"}`}>{text(praise)}</p>
          {score >= 90 && percentile != null ? <p className="mt-1 text-sm font-bold text-soft">{text("Bạn phát âm chuẩn hơn {n}% người chơi khác", { n: percentile })}</p> : null}
        </div>
      ) : null}
      <button type="button" className="mt-4 h-11 w-full rounded-full bg-white font-extrabold text-ink" onClick={() => { if (wait.current != null) window.clearTimeout(wait.current); goOn(); }}>{text("Bỏ qua")}</button>
    </div>
  );
}

function paintMarks(sentence: string, token: string, marks: CharMark[]) {
  let hanIndex = 0;
  return [...sentence].map((char, index) => {
    if (!/[\u3400-\u9fff]/.test(char)) return <span key={index}>{char}</span>;
    const mark = marks[hanIndex] ?? "unknown";
    hanIndex += 1;
    const color = mark === "good" ? "text-jade" : mark === "bad" ? "text-cinnabar" : sentence.slice(index, index + token.length) === token ? "text-[#f08a24]" : "";
    return <span key={index} className={`font-extrabold ${color}`}>{char}</span>;
  });
}

function QuizBody({ step, words, detail, play, playSlow, onGrade, onContinue }: {
  step: Exclude<VocabStep, { kind: "learn" } | { kind: "usage" }>;
  words: CourseWord[];
  detail: boolean;
  play: (value: string) => void;
  playSlow: (value: string) => void;
  onGrade: (ok: boolean, word: CourseWord, replay: string, title: string, kind: string, pinyin?: string, gloss?: { vi: string; th: string }) => void;
  onContinue: () => void;
}) {
  const text = useText();
  const word = (id: string) => words.find((item) => item.id === id) ?? words[0];
  const [blank, setBlank] = useState<string | null>(null);
  const [blankMark, setBlankMark] = useState<"ok" | "bad" | null>(null);
  const [locked, setLocked] = useState<string[]>([]);
  const [leftId, setLeftId] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [matched, setMatched] = useState(false);
  const matchKey = step.kind === "match" ? step.wordIds.join("|") : "";
  useEffect(() => {
    const pairIds = matchKey ? matchKey.split("|") : [];
    if (!pairIds.length || matched || locked.length !== pairIds.length - 1) return;
    const timer = window.setTimeout(() => {
      setLocked(pairIds);
      window.setTimeout(() => setMatched(true), 450);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [locked, matched, matchKey]);
  if (step.kind === "meaning") {
    const target = word(step.wordId);
    return (
      <section>
        <h2 className="text-center text-sm font-bold text-soft">{text("Chọn đáp án đúng")}</h2>
        {detail ? <TappableSentence sentence={target.hanzi} pinyin={target.pinyin} gloss={target.meaning} onPlay={play} className="mt-6 text-6xl" /> : <p className="hanzi mt-6 text-center text-6xl">{target.hanzi}</p>}
        <div className="mt-4 space-y-2">
          {step.options.map((option) => (
            <button key={option} type="button" className="h-14 w-full rounded-2xl bg-white text-base font-extrabold shadow-sm" onClick={() => onGrade(option === target.meaning.vi, target, target.hanzi, text(target.meaning), "meaning", target.pinyin, target.meaning)}>{option}</button>
          ))}
        </div>
      </section>
    );
  }
  if (step.kind === "listen") {
    const target = word(step.wordId);
    return (
      <section>
        <h2 className="text-center text-sm font-bold text-soft">{text("Chọn đáp án đúng")}</h2>
        <div className="mt-4 flex justify-center gap-3">
          <button type="button" className="grid h-14 w-14 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Nghe")} onClick={() => play(target.hanzi)}><Volume2 className="h-7 w-7" /></button>
          <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-[#f5a623] text-white" aria-label={text("Nghe chậm")} onClick={() => playSlow(target.hanzi)}><Turtle className="h-6 w-6" /></button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {step.optionIds.map((id) => {
            const option = word(id);
            return (
              <button key={id} type="button" className="min-h-24 rounded-2xl bg-white p-3 text-center shadow-sm" onClick={() => onGrade(id === target.id, target, target.hanzi, `${target.hanzi} · ${text(target.meaning)}`, "listen", target.pinyin, target.meaning)}>
                {step.pictures && cardImage(option) ? <Twemoji code={cardImage(option)!} className="mx-auto h-14 w-14" /> : <p className="hanzi text-3xl">{option.hanzi}</p>}
              </button>
            );
          })}
        </div>
      </section>
    );
  }
  if (step.kind === "blank") {
    const target = word(step.wordId);
    const parts = blankParts(step.hanzi, target.hanzi, blank);
    const tone = blankMark === "ok" ? "text-[#0f8f72]" : blankMark === "bad" ? "text-[#e23d2b]" : "text-ink";
    return (
      <section>
        <h2 className="text-center text-lg font-extrabold">{text("Chọn từ điền vào chỗ trống")}</h2>
        {detail ? <TappableSentence sentence={step.hanzi} pinyin={step.pinyin} gloss={{ vi: step.vi, th: step.th }} focus={target.hanzi} onPlay={play} className="mt-4 text-2xl leading-9" filled={parts} tone={tone} /> : <p className="hanzi mt-4 text-center text-2xl leading-9">{parts.before}<span className={`font-extrabold ${tone}`}>{parts.token}</span>{parts.after}</p>}
        <button type="button" className="mx-auto mt-3 grid h-11 w-11 place-items-center rounded-full bg-[#f5a623] text-white" aria-label={text("Nghe chậm")} onClick={() => playSlow(step.hanzi)}><Turtle className="h-5 w-5" /></button>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {step.chips.map((chip) => (
            <button key={chip} type="button" disabled={blankMark !== null} className={`hanzi h-14 rounded-2xl text-xl shadow-sm ${blank === chip ? "bg-[#ffe1c2]" : "bg-white"}`} onClick={() => setBlank(chip)}>{chip}</button>
          ))}
        </div>
        {blank && !blankMark ? <button type="button" className="mt-4 h-14 w-full rounded-full bg-[#f08a24] text-lg font-extrabold text-white" onClick={() => { const ok = blank === target.hanzi; setBlankMark(ok ? "ok" : "bad"); onGrade(ok, target, step.hanzi, step.hanzi, "blank", step.pinyin, { vi: step.vi, th: step.th }); }}>{text("Nộp bài")}</button> : null}
      </section>
    );
  }
  if (step.kind === "sent-listen") {
    const target = word(step.wordId);
    return (
      <section>
        <h2 className="text-center text-sm font-bold text-soft">{text("Chọn đáp án đúng")}</h2>
        <div className="mt-4 flex justify-center gap-3">
          <button type="button" className="grid h-14 w-14 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Nghe")} onClick={() => play(step.hanzi)}><Volume2 className="h-7 w-7" /></button>
          <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-[#f5a623] text-white" aria-label={text("Nghe chậm")} onClick={() => playSlow(step.hanzi)}><Turtle className="h-6 w-6" /></button>
        </div>
        {detail ? <TappableSentence sentence={step.hanzi} pinyin={step.pinyin} onPlay={play} className="mt-4 text-2xl leading-9" /> : null}
        <div className="mt-4 space-y-2">
          {step.options.map((option) => (
            <button key={option} type="button" className="min-h-14 w-full rounded-2xl bg-white px-3 py-3 text-base font-extrabold shadow-sm" onClick={() => onGrade(option === step.vi, target, step.hanzi, step.hanzi, "sent-listen", step.pinyin, { vi: step.vi, th: step.th })}>{option}</button>
          ))}
        </div>
      </section>
    );
  }
  if (step.kind === "judge") {
    const target = word(step.wordId);
    const verdict = step.match ? text("Khớp") : text("Không khớp");
    return (
      <section className="text-center">
        <h2 className="text-sm font-bold text-soft">{text(step.image ? "Nội dung của hình ảnh và âm thanh có khớp nhau?" : "Nội dung hình ảnh/chữ và âm thanh có khớp nhau?")}</h2>
        <div className="mt-4 flex justify-center gap-3">
          <button type="button" className="grid h-16 w-16 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Nghe")} onClick={() => play(step.audio)}><Volume2 className="h-8 w-8" /></button>
          <button type="button" className="grid h-12 w-12 place-items-center self-center rounded-full bg-[#f5a623] text-white" aria-label={text("Nghe chậm")} onClick={() => playSlow(step.audio)}><Turtle className="h-6 w-6" /></button>
        </div>
        {step.image ? <Twemoji code={step.image} className="mx-auto mt-4 h-28 w-28" /> : <p className="hanzi mt-4 text-2xl leading-9">{step.shown}</p>}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button type="button" className="h-16 rounded-2xl bg-white text-3xl font-extrabold text-[#e23d2b] shadow-sm" aria-label={text("Không khớp")} onClick={() => onGrade(!step.match, target, step.audio, verdict, "judge", step.audioPinyin, target.meaning)}>✕</button>
          <button type="button" className="h-16 rounded-2xl bg-white text-3xl font-extrabold text-[#0f8f72] shadow-sm" aria-label={text("Khớp")} onClick={() => onGrade(step.match, target, step.audio, verdict, "judge", step.audioPinyin, target.meaning)}>✓</button>
        </div>
      </section>
    );
  }
  if (step.kind === "sent-match") {
    return <PairGrid pairs={step.items.map((item) => ({ id: item.wordId, audio: item.hanzi, label: item.vi }))} play={play} playSlow={playSlow} onContinue={onContinue} summary={step.items.map((item) => ({ id: item.wordId, left: item.hanzi, right: item.vi }))} />;
  }
  const rights = [...step.wordIds].reverse();
  return (
    <section>
      <h2 className="text-center text-lg font-extrabold">{text("Chọn cặp tương ứng")}</h2>
      {matched ? (
        <ul className="mt-4 space-y-2">
          {step.wordIds.map((id) => {
            const item = word(id);
            return <li key={id} className="flex items-center justify-between gap-3 rounded-2xl bg-[#e5f6ef] px-4 py-3"><span><span className="hanzi block text-xl">{item.hanzi}</span>{detail ? <span className="text-xs font-bold text-jade">{item.pinyin}</span> : null}</span><span className="font-bold">{text(item.meaning)}</span></li>;
          })}
          <button type="button" className="mt-3 h-14 w-full rounded-full bg-[#f08a24] text-lg font-extrabold text-white" onClick={onContinue}>{text("Tiếp tục")}</button>
        </ul>
      ) : (
        <div className={`mt-4 grid grid-cols-2 gap-2 ${shake ? "vocab-shake" : ""}`}>
          {step.wordIds.map((id, index) => {
            const heard = word(id);
            const mean = word(rights[index]);
            const heardOn = locked.includes(id);
            const meanOn = locked.includes(mean.id);
            return (
              <div key={id} className="contents">
                <div className={`flex h-24 flex-col items-center justify-center rounded-2xl px-2 shadow-sm ${heardOn ? "bg-[#0f8f72] text-white" : leftId === id ? "bg-[#ffe1c2]" : "bg-white"} ${shake && leftId === id ? "bg-[#e23d2b] text-white" : ""}`}>
                  {detail ? (
                    <button type="button" className="text-center" aria-label={text("Nghe")} onClick={() => play(heard.hanzi)}>
                      <span className="hanzi block text-2xl">{heard.hanzi}</span>
                      <span className={`block text-xs font-bold ${heardOn || (shake && leftId === id) ? "text-white" : "text-jade"}`}>{heard.pinyin}</span>
                    </button>
                  ) : (
                    <button type="button" className="grid h-12 w-12 place-items-center" aria-label={text("Nghe")} onClick={() => { play(heard.hanzi); setLeftId(id); }}><Volume2 className="h-7 w-7" /></button>
                  )}
                  {detail ? <button type="button" className="mt-1 text-xs font-extrabold underline" disabled={heardOn} onClick={() => { play(heard.hanzi); setLeftId(id); }}>{text("Chọn")}</button> : null}
                </div>
                <button type="button" disabled={meanOn || !leftId} className={`h-20 rounded-2xl px-2 text-sm font-extrabold shadow-sm ${meanOn ? "bg-[#0f8f72] text-white" : shake && leftId && leftId !== mean.id ? "bg-[#ffd6d1]" : "bg-white"}`} onClick={() => {
                  if (!leftId) return;
                  if (leftId === mean.id) {
                    const next = [...locked, mean.id];
                    setLocked(next);
                    setLeftId(null);
                    if (next.length === step.wordIds.length) setMatched(true);
                  } else {
                    setShake(true);
                    window.setTimeout(() => { setShake(false); setLeftId(null); }, 420);
                  }
                }}>{text(mean.meaning)}</button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function PairGrid({ pairs, play, playSlow, onContinue, summary }: { pairs: { id: string; audio: string; label: string }[]; play: (value: string) => void; playSlow: (value: string) => void; onContinue: () => void; summary: { id: string; left: string; right: string }[] }) {
  const text = useText();
  const [locked, setLocked] = useState<string[]>([]);
  const [leftId, setLeftId] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [matched, setMatched] = useState(false);
  const rights = [...pairs].reverse();
  const pairKey = pairs.map((item) => item.id).join("|");
  useEffect(() => {
    if (matched || locked.length !== pairs.length - 1 || pairs.length < 2) return;
    const ids = pairKey.split("|");
    const timer = window.setTimeout(() => {
      setLocked(ids);
      window.setTimeout(() => setMatched(true), 450);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [locked, matched, pairKey, pairs.length]);
  if (matched) {
    return (
      <section>
        <h2 className="text-center text-sm font-bold text-soft">{text("Chọn cặp tương ứng")}</h2>
        <ul className="mt-4 space-y-2">
          {summary.map((item) => <li key={item.id} className="rounded-2xl bg-[#e5f6ef] px-4 py-3"><p className="hanzi text-lg">{item.left}</p><p className="font-bold">{item.right}</p></li>)}
        </ul>
        <button type="button" className="mt-3 h-14 w-full rounded-full bg-[#f08a24] text-lg font-extrabold text-white" onClick={onContinue}>{text("Tiếp tục")}</button>
      </section>
    );
  }
  return (
    <section>
      <h2 className="text-center text-sm font-bold text-soft">{text("Chọn cặp tương ứng")}</h2>
      <div className={`mt-4 grid grid-cols-2 gap-2 ${shake ? "vocab-shake" : ""}`}>
        {pairs.map((item, index) => {
          const mean = rights[index];
          const heardOn = locked.includes(item.id);
          const meanOn = locked.includes(mean.id);
          return (
            <div key={item.id} className="contents">
              <button type="button" disabled={heardOn} className={`grid h-20 place-items-center rounded-2xl shadow-sm ${heardOn ? "bg-[#0f8f72] text-white" : leftId === item.id ? "bg-[#ffe1c2]" : "bg-white"} ${shake && leftId === item.id ? "bg-[#e23d2b] text-white" : ""}`} aria-label={text("Nghe")} onClick={() => { play(item.audio); setLeftId(item.id); }}>
                <Volume2 className="h-7 w-7" />
              </button>
              <button type="button" disabled={meanOn || !leftId} className={`h-20 rounded-2xl px-2 text-sm font-extrabold shadow-sm ${meanOn ? "bg-[#0f8f72] text-white" : "bg-white"}`} onClick={() => {
                if (leftId === mean.id) {
                  const next = [...locked, mean.id];
                  setLocked(next);
                  setLeftId(null);
                  if (next.length === pairs.length) setMatched(true);
                } else {
                  setShake(true);
                  window.setTimeout(() => { setShake(false); setLeftId(null); }, 420);
                }
              }}>{mean.label}</button>
            </div>
          );
        })}
      </div>
      <button type="button" className="mx-auto mt-3 grid h-11 w-11 place-items-center rounded-full bg-[#f5a623] text-white" aria-label={text("Nghe chậm")} onClick={() => { const current = pairs.find((item) => item.id === leftId) ?? pairs[0]; playSlow(current.audio); }}><Turtle className="h-5 w-5" /></button>
    </section>
  );
}

function Done({ lessonId }: { lessonId: string }) {
  const text = useText();
  return (
    <div className="card px-4 py-8 text-center">
      <p className="text-2xl font-extrabold">{text("Xong bài")}</p>
      <Link href={`/bai/hoc/?id=${lessonId}`} className="mt-6 inline-flex h-14 w-full items-center justify-center rounded-full bg-[#f08a24] text-lg font-extrabold text-white">{text("Về bài học")}</Link>
    </div>
  );
}

function cueFor(step: VocabStep | undefined, list: { id: string; hanzi: string }[]) {
  if (!step) return "";
  if (step.kind === "judge") return step.audio;
  if (step.kind === "listen" || step.kind === "meaning") return list.find((word) => word.id === step.wordId)?.hanzi ?? "";
  if (step.kind === "sent-listen" || step.kind === "blank") return step.hanzi;
  return "";
}

function TappableSentence({ sentence, pinyin, gloss, focus, marks, onPlay, className, filled, tone }: { sentence: string; pinyin?: string; gloss?: { vi: string; th: string }; focus?: string; marks?: CharMark[]; onPlay: (value: string) => void; className?: string; filled?: { before: string; token: string; after: string }; tone?: string }) {
  const text = useText();
  const [open, setOpen] = useState(false);
  return (
    <div className="text-center">
      <button type="button" className={`hanzi w-full ${className ?? ""}`} onClick={() => setOpen((value) => !value)}>
        {filled ? <>{filled.before}<span className={`font-extrabold ${tone ?? ""}`}>{filled.token}</span>{filled.after}</> : marks?.length ? paintMarks(sentence, focus ?? "", marks) : focus ? paint(sentence, focus, "text-[#f08a24]") : sentence}
      </button>
      {open ? (
        <>
          {pinyin ? <p className="mt-1 text-sm font-bold text-jade">{pinyin}</p> : null}
          {gloss ? <p className="mt-1 text-sm text-soft">{text(gloss)}</p> : null}
          <WordBreakdown sentence={sentence} onPlay={onPlay} />
        </>
      ) : null}
    </div>
  );
}

function WordBreakdown({ sentence, onPlay, light }: { sentence: string; onPlay: (value: string) => void; light?: boolean }) {
  const text = useText();
  const parts = segmentIntro(sentence).filter((part) => /[\u3400-\u9fff]/.test(part.text));
  if (!parts.length) return null;
  return (
    <ul className="mt-2 space-y-1 text-left">
      {parts.map((part, index) => (
        <li key={`${part.text}-${index}`}>
          <button type="button" className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left ${light ? "bg-white/15 text-white" : "bg-white"}`} onClick={(event) => { event.stopPropagation(); onPlay(part.text); }}>
            <span className="hanzi text-lg">{part.text}</span>
            <span className={`text-sm font-bold ${light ? "text-white" : "text-jade"}`}>{part.gloss?.pinyin ?? ""}</span>
            <span className="text-sm">{part.gloss ? text({ vi: part.gloss.vi, th: part.gloss.th }) : ""}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function paint(sentence: string, token: string, className: string) {
  if (!token || !sentence.includes(token)) return sentence;
  const at = sentence.indexOf(token);
  return <>{sentence.slice(0, at)}<span className={`font-extrabold ${className}`}>{token}</span>{sentence.slice(at + token.length)}</>;
}
