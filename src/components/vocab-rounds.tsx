"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Mic, Pause, Play, Star, Turtle, Volume2 } from "lucide-react";
import { useLesson, type CourseWord } from "@/lib/level-store";
import { useQueryParam } from "@/lib/query";
import { useText } from "@/i18n/locale";
import { clearClipHooks, noteMicUsed, playCue, playLessonClip, playModel, primeAudio, setClipHooks, soundsMuted, stopSpeaking, takeLessonAudio, unlockLessonAudio } from "@/lib/speech";
import { vocabClipIdSync, vocabClipUrl, vocabSlowUrl } from "@/lib/clip-id";
import { SLOW_CLIP_IDS } from "@/lib/slow-clip-ids";
import { VOCAB_CLIP_IDS } from "@/lib/vocab-clip-ids";
import { cachedVocabClip, playVocabModel, playVocabSlow, preloadVocabClips } from "@/lib/vocab-clip";
import { mockPercentile, type CharMark } from "@/lib/pronunciation";
import { lookupGloss } from "@/lib/intro-lexicon";
import { scoreLevel1Reading } from "@/lib/l1-mic";
import { bindMicWarmup, finishActiveListen, micV2Enabled, releaseMicWarmup, scoreV2Enabled, usageManualNextEnabled } from "@/lib/mic-v2";
import { useMicOpening } from "./mic-opening";
import { readingCounts } from "@/lib/score-streak";
import { usagePinyinEnabled, usagePinyinPieces } from "@/lib/usage-pinyin";
import { HeardLine } from "./heard-line";
import { karaokeChars, karaokeLesson, useClipKaraoke } from "@/lib/word-timing";
import { L1_NOTES } from "@/lib/l1-notes";
import { L2_NOTES } from "@/lib/l2-notes";
import { placeLevel1Popover } from "@/lib/l1-popover";
import { L3_01_NOTES } from "@/lib/l3-01-notes";
import { L4_NOTES } from "@/lib/l4-notes";
import { toggleStar, useStars } from "@/lib/memory";
import { blankParts, bubbleVisible, cardImage, cardLine, choiceControl, choiceStrikes, columnPick, gradeTry, listenPinyinVisible, locksLastPairAutomatically, pairReveal, placePopover, planLaterLevels, planUsageRounds, planVocabRounds, revealedChoiceFaces, retryQuiz, reviewSteps, roundTotals, segmentByWords, toggleWord, usesMiniRounds, type VocabStep } from "@/lib/vocab-rounds";
import { EmptyState, useLearning } from "./providers";
import { clearLessonRun, isLessonDone, loadLessonRun, markLessonDone, saveLessonRun } from "@/lib/lesson-run";
import { EntryChoiceDialog } from "./entry-choice";
import { ExitButton } from "./exit-button";
import { Twemoji } from "./lesson-flow";
import { vocabPhoto } from "@/lib/vocab-photos";
import { ScoreHud, ScoreSummary, useLessonScore } from "./lesson-score";

const MIC_HELP = "Chưa bật được mic. Bạn bật quyền micro rồi thử lại, hoặc bấm mũi tên để bỏ qua.";
const MIC_DENIED = "Bật micro trong Cài đặt rồi thử lại.";
const MIC_UNCLEAR = "Chưa nghe rõ. Bạn nói lại nhé.";
const MIC_SETTINGS = "Cài đặt > Safari > Micro";

type Sheet = { ok: boolean; title: string; replay: string; hanzi: string; pinyin: string; vi?: string; th?: string };
type VocabRun = { planKey: string; cursor: number; steps: VocabStep[]; reviewDone: boolean; sheet: Sheet | null; misses: Record<string, number>; combo: number };

/** Karaoke highlighting on for this lesson's sentences (see lib/word-timing). */
const KaraokeOn = createContext(false);

export function VocabRounds() {
  const text = useText();
  const id = useQueryParam("id");
  const view = useLesson(id);
  const lesson = view.status === "ready" ? view.lesson : null;
  const words = useMemo(() => lesson?.parts.flatMap((part) => part.words) ?? [], [lesson]);
  const sentences = useMemo(() => lesson?.parts.flatMap((part) => part.sentences) ?? [], [lesson]);
  const bare = lesson?.id === "l3-01";
  const level1 = Boolean(lesson?.id.startsWith("l1-"));
  const level2 = Boolean(lesson?.id.startsWith("l2-"));
  const shaped = level1 || level2;
  const level4 = Boolean(lesson?.id.startsWith("l4-"));
  const later = Boolean(lesson && /^l[5-7]-/.test(lesson.id));
  const mini = Boolean(lesson && usesMiniRounds(lesson.id));
  const guided = mini;
  const planned = useMemo(
    () => (later ? planLaterLevels(words, sentences) : mini ? planUsageRounds(words) : planVocabRounds(words)),
    [later, mini, sentences, words],
  );
  const totals = roundTotals(words);
  const { progress, markWord, recordSpeak } = useLearning();
  const score = useLessonScore();
  const planKey = planned.map((item) => item.id).join("|");
  // null = saved-run check not done yet (also covers data ready on the very first render, as in the bundled iOS app).
  const [planSeen, setPlanSeen] = useState<string | null>(null);
  const [entryAsk, setEntryAsk] = useState<{ kind: "resume" | "completed"; saved: VocabRun | null } | null>(null);
  const [steps, setSteps] = useState<VocabStep[]>(planned);
  const [cursor, setCursor] = useState(0);
  const [paused, setPaused] = useState(false);
  const [combo, setCombo] = useState(0);
  const [burst, setBurst] = useState(0);
  const [showCombo, setShowCombo] = useState(0);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [pop, setPop] = useState<{ hanzi: string; sentence: string; top: number; left: number; maxHeight?: number } | null>(null);
  const [explain, setExplain] = useState(false);
  const [micNote, setMicNote] = useState("");
  const [cardHeard, setCardHeard] = useState<{ transcript: string; marks: Array<"good" | "bad"> } | null>(null);
  const [listening, setListening] = useState(false);
  const [reviewDone, setReviewDone] = useState(false);
  const [misses, setMisses] = useState<Record<string, number>>({});
  const audio = useRef<(() => void) | null>(null);
  const stepLock = useRef(-1);
  if (lesson && planned.length > 0 && planKey !== planSeen) {
    setPlanSeen(planKey);
    const saved = lesson ? loadLessonRun<VocabRun>(lesson.id) : null;
    if (saved && saved.planKey === planKey && saved.steps.length > 0 && (saved.cursor > 0 || saved.sheet) && saved.cursor < saved.steps.length) {
      // Saved progress: start fresh underneath and ask "Học tiếp" / "Học lại từ đầu".
      setEntryAsk({ kind: "resume", saved });
      setSteps(planned);
      setCursor(0);
      setReviewDone(false);
      setSheet(null);
      setMisses({});
    } else if (lesson && isLessonDone(lesson.id)) {
      setEntryAsk({ kind: "completed", saved: null });
      setSteps(planned);
      setCursor(0);
      setReviewDone(false);
      setSheet(null);
      setMisses({});
    } else {
      setSteps(planned);
      setCursor(0);
      setReviewDone(false);
      setSheet(null);
      setMisses({});
    }
  }
  const step = steps[cursor];

  useEffect(() => {
    stepLock.current = -1;
  }, [planKey]);

  useEffect(() => {
    if (scoreV2Enabled(lesson?.id)) stepLock.current = -1;
  }, [cursor, lesson?.id]);

  useEffect(() => bindMicWarmup(lesson?.id), [lesson?.id]);

  useEffect(() => {
    if (!lesson) return;
    preloadVocabClips(words.flatMap((word) => [word.hanzi, ...(word.examples ?? []).map((line) => line.hanzi)]));
  }, [lesson, words]);

  // While "Học tiếp / Học lại từ đầu" is asking, the card underneath waits; it reads once the learner picks.
  const holding = entryAsk != null || planSeen === null;
  const learnHanzi = mini && !holding && step?.kind === "learn" ? words.find((word) => word.id === step.wordId)?.hanzi ?? "" : "";
  const learnKey = step?.kind === "learn" ? step.id : "";
  useEffect(() => {
    if (!learnHanzi || shaped || soundsMuted()) return;
    primeAudio();
    audio.current?.();
    audio.current = playVocabModel(learnHanzi);
  }, [learnHanzi, learnKey, shaped]);

  const cueKey = guided && !holding && step && (step.kind === "judge" || step.kind === "listen" || step.kind === "sent-listen" || step.kind === "blank" || step.kind === "meaning") ? step.id : "";
  const cueText = cueFor(step, words);
  useEffect(() => {
    if (!cueKey || !cueText || shaped || soundsMuted()) return;
    primeAudio();
    audio.current?.();
    audio.current = playVocabModel(cueText);
  }, [cueKey, cueText, shaped]);

  useEffect(() => () => {
    audio.current?.();
    stopSpeaking();
  }, []);

  const packed = process.env.NEXT_PUBLIC_VOCAB_PACK === "1";
  const playFile = useCallback((url: string, textValue: string, rate: number) => {
    // v37: never swap in the silent unlock clip here; that raced with the real clip on iPhone replays.
    primeAudio();
    releaseMicWarmup();
    const element = takeLessonAudio();
    if (!element) return playModel(textValue, { rate });
    const slow = url.includes("/audio/slow/");
    // v37: a clip already in memory plays from its blob, synchronously inside this call.
    const src = cachedVocabClip(textValue, slow) ?? url;
    element.dataset.clipId = vocabClipIdSync(textValue);
    element.dataset.clipSlow = slow ? "1" : "0";
    element.dataset.clipSrc = src;
    let live: HTMLAudioElement = element;
    const onEnd = () => {
      clearClipHooks(live);
    };
    const onError = () => {
      clearClipHooks(live);
    };
    setClipHooks(element, { ended: onEnd, error: onError });
    const playback = playLessonClip(element, src, {
      rate: 1,
      onFail: () => {
        clearClipHooks(live);
        audio.current = playModel(textValue, { rate });
      },
    });
    live = playback.element();
    return () => {
      playback.cancel();
      clearClipHooks(live);
      clearClipHooks(element);
      playback.element().pause();
      stopSpeaking();
    };
  }, []);
  const play = useCallback((textValue: string) => {
    primeAudio();
    if (!shaped) {
      audio.current?.();
      audio.current = playVocabModel(textValue);
      return;
    }
    audio.current?.();
    const id = vocabClipIdSync(textValue);
    const fallback = () => { audio.current = playModel(textValue, { rate: 0.86 }); };
    if (!packed && VOCAB_CLIP_IDS.has(id)) {
      audio.current = playFile(vocabClipUrl(id), textValue, 0.86);
      return;
    }
    audio.current = playVocabModel(textValue, { onBlocked: fallback });
  }, [shaped, packed, playFile]);

  const playSlow = useCallback((textValue: string) => {
    primeAudio();
    audio.current?.();
    const id = vocabClipIdSync(textValue);
    if (shaped && !packed && SLOW_CLIP_IDS.has(id)) {
      audio.current = playFile(vocabSlowUrl(id), textValue, 0.55);
      return;
    }
    audio.current = playVocabSlow(textValue, shaped ? { onBlocked: () => { audio.current = playModel(textValue, { rate: 0.55 }); } } : {});
  }, [shaped, packed, playFile]);

  useEffect(() => {
    if (!shaped || !learnHanzi || soundsMuted()) return;
    play(learnHanzi);
  }, [shaped, learnHanzi, learnKey, play]);

  useEffect(() => {
    if (!shaped || !cueKey || !cueText || soundsMuted()) return;
    play(cueText);
  }, [shaped, cueKey, cueText, play]);

  function byId(wordId: string) {
    return words.find((word) => word.id === wordId) ?? words[0];
  }

  function openWord(hanzi: string, sentence: string, el: HTMLElement, keepExplain = false) {
    const rect = el.getBoundingClientRect();
    const view = window.visualViewport;
    const offset = view?.offsetTop ?? 0;
    const probe = document.createElement("div");
    probe.style.paddingTop = "env(safe-area-inset-top)";
    probe.style.paddingBottom = "env(safe-area-inset-bottom)";
    document.body.appendChild(probe);
    const style = getComputedStyle(probe);
    const safeTop = (Number.parseFloat(style.paddingTop) || 0) + 8;
    const safeBottom = (Number.parseFloat(style.paddingBottom) || 0) + 12;
    probe.remove();
    if (shaped) {
      const sentenceNode = el.closest("p") ?? el;
      const sentenceRect = sentenceNode.getBoundingClientRect();
      const placed = placeLevel1Popover({
        wordTop: rect.top,
        wordBottom: rect.bottom,
        wordLeft: rect.left,
        sentenceTop: sentenceRect.top,
        sentenceBottom: sentenceRect.bottom,
        viewportWidth: view?.width ?? window.innerWidth,
        viewportHeight: view?.height ?? window.innerHeight,
        layoutHeight: window.innerHeight,
        offsetTop: offset,
        safeTop,
        safeBottom,
      });
      setPop((current) => {
        const next = toggleWord(current, hanzi, sentence);
        if (!next) return null;
        return { ...next, top: placed.top + offset, left: placed.left, maxHeight: placed.maxHeight };
      });
      if (!keepExplain) setExplain(false);
      return;
    }
    const sheet = document.querySelector("[data-answer-sheet]");
    const sheetTop = sheet?.getBoundingClientRect().top;
    const blocked = [...document.querySelectorAll(keepExplain ? "[data-explain-copy], [data-choice-copy], [data-continue]" : "[data-choice-copy], [data-continue]")].map((node) => {
      const box = node.getBoundingClientRect();
      return { top: box.top - offset, bottom: box.bottom - offset, left: box.left, right: box.right };
    });
    const placed = placePopover({
      anchorTop: rect.top - offset,
      anchorBottom: rect.bottom - offset,
      anchorLeft: rect.left,
      width: 248,
      height: 248,
      viewportWidth: view?.width ?? window.innerWidth,
      viewportHeight: view?.height ?? window.innerHeight,
      safeTop,
      safeBottom,
      obstacleTop: sheetTop == null ? undefined : sheetTop - offset,
      anchorInObstacle: sheetTop != null && rect.top >= sheetTop - 1,
      blocked,
    });
    setPop((current) => {
      const next = toggleWord(current, hanzi, sentence);
      if (!next) return null;
      return { ...next, top: placed.top + offset, left: placed.left };
    });
    if (!keepExplain) setExplain(false);
  }

  useEffect(() => {
    if (!pop) return;
    function down(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Element && (target.closest("[data-word-pop]") || target.closest("[data-word-hit]"))) return;
      setPop(null);
      setExplain(false);
    }
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [pop]);

  const lessonId = lesson?.id ?? null;
  const saveRun = () => {
    if (entryAsk || planSeen === null) return;
    if (!lessonId || steps.length === 0) return;
    if (cursor >= steps.length) markLessonDone(lessonId);
    if (cursor >= steps.length) {
      clearLessonRun(lessonId);
      return;
    }
    if (cursor === 0 && !sheet) {
      clearLessonRun(lessonId);
      return;
    }
    saveLessonRun(lessonId, { planKey, cursor, steps, reviewDone, sheet, misses, combo });
  };
  const resumeSaved = () => {
    const saved = entryAsk?.saved;
    if (saved) {
      setSteps(saved.steps);
      setCursor(saved.cursor);
      setReviewDone(saved.reviewDone);
      setSheet(saved.sheet);
      setMisses(saved.misses);
      setCombo(saved.combo);
    }
    setEntryAsk(null);
  };
  const restartFresh = () => {
    if (lessonId) clearLessonRun(lessonId);
    setSteps(planned);
    setCursor(0);
    setReviewDone(false);
    setSheet(null);
    setMisses({});
    setCombo(0);
    setEntryAsk(null);
  };
  const saveRunRef = useRef(saveRun);
  useEffect(() => {
    saveRunRef.current = saveRun;
  });
  useEffect(() => {
    saveRunRef.current();
  }, [lessonId, planKey, cursor, steps, reviewDone, sheet, misses, combo]);
  useEffect(() => {
    const flush = () => saveRunRef.current();
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, []);

  const scoreV2 = scoreV2Enabled(lesson?.id);
  function leaveSpeaking() {
    const current = steps[cursor];
    if (!scoreV2 || !current || (current.kind !== "learn" && current.kind !== "usage")) return;
    score.leaveUnscored(current.id);
  }
  function finishQuiz(ok: boolean, word: CourseWord, replay: string, title: string, failedKind: string, pinyin = word.pinyin, gloss?: { vi: string; th: string }, awardCombo = true) {
    if (!scoreV2 || awardCombo) score.award(ok);
    if (ok) {
      if (awardCombo) {
        const next = combo + 1;
        setCombo(next);
        setBurst((value) => value + 1);
        if (next >= 2) setShowCombo(next);
      }
      markWord(word.id, true);
    } else {
      setCombo(0);
      setShowCombo(0);
      setMisses((current) => ({ ...current, [word.id]: (current[word.id] ?? 0) + 1 }));
      setSteps((current) => {
        if (current.slice(cursor + 1).some((item) => item.id.startsWith(`retry-${word.id}-`))) return current;
        return [...current, retryQuiz(word, words, failedKind, current.length, guided)];
      });
    }
    setSheet({ ok, title, replay, hanzi: word.hanzi, pinyin, vi: gloss?.vi, th: gloss?.th });
  }

  function advance() {
    setCardHeard(null);
    setMicNote("");
    if (shaped) unlockLessonAudio();
    if ((shaped || level4) && steps[cursor]?.kind === "learn") {
      if (stepLock.current === cursor) return;
      stepLock.current = cursor;
    }
    leaveSpeaking();
    setSheet(null);
    if (cursor + 1 < steps.length) {
      setCursor((value) => value + 1);
      return;
    }
    if (!reviewDone) {
      setSteps((current) => [...current, ...reviewSteps(words, misses, guided, current[current.length - 1])]);
      setReviewDone(true);
      setCursor((value) => value + 1);
      return;
    }
    setCursor(steps.length);
  }

  async function practiceLevel1(word: CourseWord) {
    // v33: tapping the mic again while listening scores what was heard right away.
    if (listening && finishActiveListen()) return;
    noteMicUsed();
    // Stop the sample first so the iPhone speaker does not clip the first syllable.
    audio.current?.();
    stopSpeaking();
    unlockLessonAudio();
    setListening(true);
    setMicNote("");
    try {
      const heard = await scoreLevel1Reading(word.hanzi, lesson?.id);
      if (!heard.ok) {
        setMicNote(text(heard.reason === "denied" ? MIC_DENIED : MIC_UNCLEAR));
        setCardHeard(null);
        return;
      }
      score.markSpoken(steps[cursor]?.id ?? "");
      score.awardReading(heard.score);
      setCardHeard(heard.transcript ? { transcript: heard.transcript, marks: heard.marks } : null);
      setMicNote(heard.approximate ? text("Điểm ước lượng: {score}", { score: heard.score }) : text("{score} điểm", { score: heard.score }));
      recordSpeak(word.id, heard.score);
      playCue(heard.score >= 90 ? "jingle" : heard.score >= 40 ? "ting" : "soft", progress.muted);
    } finally {
      setListening(false);
    }
  }

  async function practice(word: CourseWord) {
    if (listening && finishActiveListen()) return;
    noteMicUsed();
    audio.current?.();
    stopSpeaking();
    primeAudio();
    setListening(true);
    setMicNote("");
    try {
      const heard = await scoreLevel1Reading(word.hanzi);
      if (!heard.ok) {
        setMicNote(text(heard.reason === "denied" ? MIC_DENIED : MIC_UNCLEAR));
        setCardHeard(null);
        return;
      }
      score.awardReading(heard.score);
      setCardHeard(heard.transcript ? { transcript: heard.transcript, marks: heard.marks } : null);
      setMicNote(heard.approximate ? text("Điểm ước lượng: {score}", { score: heard.score }) : text("{score} điểm", { score: heard.score }));
      recordSpeak(word.id, heard.score);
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
    <KaraokeOn.Provider value={karaokeLesson(lesson.id)}>
    <div className="flex min-h-[100dvh] flex-col bg-[#fff3e4]">
      <header className="flex items-center gap-2 px-4 pt-[max(0.6rem,env(safe-area-inset-top))]">
        <ExitButton href={`/bai/hoc/?id=${lesson.id}`} onClick={() => { audio.current?.(); saveRunRef.current(); }} />
        <button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white shadow-sm" aria-label={paused ? text("Tiếp tục") : text("Tạm dừng")} onClick={() => { audio.current?.(); setPaused((value) => !value); }}>
          {paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
        </button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#f3d7b4]">
          <div className="h-full rounded-full bg-[#f08a24] transition-[width] duration-300" style={{ width: `${progressWidth}%` }} />
        </div>
        <ScoreHud />
      </header>
      <p className="px-4 pt-2 text-center text-xs font-extrabold text-soft">{roundLabel}</p>
      <div className={`relative min-h-0 flex-1 overflow-y-auto px-4 pt-3 ${sheet ? "pb-56" : "pb-28"}`}>
        {burst > 0 ? <p key={burst} className="vocab-float pointer-events-none absolute top-6 right-8 z-20 text-2xl font-extrabold text-[#f08a24]">✓</p> : null}
        {showCombo >= 2 && sheet?.ok ? <p className="pointer-events-none absolute top-14 right-6 z-20 text-sm font-extrabold text-[#c98412]">{text("✨ Combo x{n} ✨", { n: showCombo })}</p> : null}
        {done ? <Done lessonId={lesson.id} /> : step?.kind === "learn" ? (
          <LearnCard key={step.id} word={byId(step.wordId)} bare={bare} hideSentence={mini} showMic readingMic={level4} note={micNote} heard={cardHeard} listening={listening} armPulse={micV2Enabled(lesson.id) && listening} muted={progress.muted} atStart={cursor === 0} onPlay={() => play(byId(step.wordId).hanzi)} onWord={(hanzi, sentence, el) => openWord(hanzi, sentence, el)} onSlow={() => playSlow(byId(step.wordId).hanzi)} onSlowLine={(line) => playSlow(line)} onMic={() => { const word = byId(step.wordId); if (shaped || later) void practiceLevel1(word); else void practice(word); }} prominentNext={shaped} onSpeak={(wordId, score) => recordSpeak(wordId, score)} onStop={() => { audio.current?.(); stopSpeaking(); }} onBack={() => { leaveSpeaking(); setCursor((value) => Math.max(0, value - 1)); }} onLeave={leaveSpeaking} onNext={advance} backHref={`/bai/hoc/?id=${lesson.id}`} />
        ) : step?.kind === "usage" ? (
          <UsageCard hold={holding} key={step.id} word={byId(step.wordId)} lines={step.lines} lexicon={words.map((item) => item.hanzi)} muted={progress.muted} levelMic={shaped} lessonId={lesson.id} itemId={step.id} manualNext={usageManualNextEnabled(lesson.id)} showPinyin={usagePinyinEnabled(lesson.id)} onPlay={play} onSlow={playSlow} onWord={(hanzi, sentence, el) => openWord(hanzi, sentence, el)} onStop={() => { audio.current?.(); stopSpeaking(); }} onSpeak={(wordId, score) => recordSpeak(wordId, score)} onBack={() => { leaveSpeaking(); setCursor((value) => Math.max(0, value - 1)); }} onNext={advance} />
        ) : null}
        {step && step.kind !== "learn" && step.kind !== "usage" && !done ? <QuizBody key={step.id} step={step} words={words} detail={guided} scoreV2={scoreV2} play={play} playSlow={playSlow} onWord={(hanzi, sentence, el) => openWord(hanzi, sentence, el)} onCloseWord={() => setPop(null)} onGrade={finishQuiz} onContinue={(clean = true) => { if (step.kind === "match" || step.kind === "sent-match") { if (clean) { setCombo((value) => value + 1); setBurst((value) => value + 1); } const ids = step.kind === "match" ? step.wordIds : step.items.map((item) => item.wordId); ids.forEach((wordId) => markWord(wordId, true)); } advance(); }} /> : null}
      </div>
      {sheet ? (
        <div data-answer-sheet className={`vocab-sheet fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[480px] rounded-t-3xl px-5 pt-5 pb-[max(1.2rem,env(safe-area-inset-bottom))] text-white ${sheet.ok ? "bg-[#0f8f72]" : "bg-[#e23d2b]"}`}>
          <p className="text-sm font-extrabold">{text("Đáp án đúng là:")}</p>
          <div className="mt-2 flex items-center gap-3">
            <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-white/20" data-sound-control aria-label={text("Nghe")} onClick={() => play(sheet.replay)}><Volume2 className="h-6 w-6" /></button>
            <div>
              {guided ? <HanziSentence sentence={/[\u3400-\u9fff]/.test(sheet.title) ? sheet.title : sheet.replay} lexicon={words.map((item) => item.hanzi)} focus={sheet.hanzi} className="text-lg font-extrabold text-white" light onWord={(hanzi, sentence, el) => openWord(hanzi, sentence, el)} /> : <p className="text-lg font-extrabold">{paint(sheet.title, sheet.hanzi, "underline")}</p>}
              <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin text-sm font-bold text-white/80">{sheet.pinyin}</p>
              {guided && sheet.vi && !sheet.title.includes(sheet.vi) ? <p className="text-sm text-white/90">{text({ vi: sheet.vi, th: sheet.th ?? sheet.vi })}</p> : null}
            </div>
          </div>
          <button type="button" data-continue className="mt-4 h-14 w-full rounded-full bg-white text-lg font-extrabold text-ink" onClick={advance}>{text("Tiếp tục")}</button>
        </div>
      ) : null}
      {pop && guided ? <WordPop pop={pop} words={words} explain={explain} allowExplain={bare || level4 || shaped} level1={shaped} level2={level2} starCode={bare ? "L3-1" : level4 ? `L4-${Number(lesson?.id.split("-")[1] ?? 1)}` : level2 ? `L2-${Number(lesson?.id.split("-")[1] ?? 1)}` : `L1-${Number(lesson?.id.split("-")[1] ?? 0)}`} onPlay={play} onWord={openWord} onExplain={() => setExplain(true)} onClose={() => { setPop(null); setExplain(false); }} /> : null}
      {entryAsk ? (
        <EntryChoiceDialog
          kind={entryAsk.kind}
          hint={entryAsk.saved ? text("Bạn đang học tới câu {x}/{y}", { x: entryAsk.saved.cursor + 1, y: entryAsk.saved.steps.length }) : undefined}
          backHref={`/bai/hoc/?id=${lesson.id}`}
          onContinue={resumeSaved}
          onRestart={restartFresh}
        />
      ) : null}
      {paused ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-ink/45 px-6">
          <div className="flex w-full max-w-xs flex-col gap-3">
            <button type="button" className="h-14 w-full rounded-full bg-white text-lg font-extrabold" onClick={() => setPaused(false)}>{text("Tiếp tục")}</button>
            <Link href={`/bai/hoc/?id=${lesson.id}`} className="grid h-14 w-full place-items-center rounded-full border-2 border-white bg-ink text-lg font-extrabold text-white" onClick={() => { audio.current?.(); saveRunRef.current(); }}>{text("Thoát")}</Link>
          </div>
        </div>
      ) : null}
    </div>
    </KaraokeOn.Provider>
  );
}

function LearnCard({ word, bare, hideSentence, showMic, readingMic = false, prominentNext = false, note, heard = null, listening, armPulse = false, muted = false, atStart, onPlay, onWord, onSlow, onSlowLine, onMic, onSpeak, onStop, onBack, onLeave, onNext, backHref }: { word: CourseWord; bare: boolean; hideSentence: boolean; showMic: boolean; readingMic?: boolean; prominentNext?: boolean; note: string; heard?: { transcript: string; marks: Array<"good" | "bad"> } | null; listening: boolean; armPulse?: boolean; muted?: boolean; atStart: boolean; onPlay: () => void; onWord: (hanzi: string, sentence: string, el: HTMLElement) => void; onSlow: () => void; onSlowLine: (hanzi: string) => void; onMic: () => void; onSpeak?: (wordId: string, score: number) => void; onStop?: () => void; onBack: () => void; onLeave?: () => void; onNext: () => void; backHref: string }) {
  const micOpening = useMicOpening();
  const text = useText();
  const points = useLessonScore();
  const photo = vocabPhoto(word);
  const image = cardImage(word);
  const hasVisual = Boolean(photo || image);
  const line = hideSentence ? undefined : cardLine(word);
  // Karaoke (one lesson for review): the word lights up while it is read; the example lights word by word.
  const karaoke = karaokeLesson(word.id.match(/^l\d+-\d+/)?.[0]);
  const wordRange = useClipKaraoke(word.hanzi, karaoke);
  const lineRange = useClipKaraoke(line?.hanzi ?? "", karaoke && Boolean(line));
  const wordLit = karaoke && wordRange !== undefined;
  const wordFace = karaoke ? <span className={wordLit ? "karaoke-on" : ""}>{word.hanzi}</span> : word.hanzi;
  const [hearing, setHearing] = useState(false);
  const [block, setBlock] = useState("");
  const [score, setScore] = useState<number | null>(null);
  const [praise, setPraise] = useState("");
  const [localHeard, setLocalHeard] = useState<{ transcript: string; marks: Array<"good" | "bad"> } | null>(null);
  async function gradeWord() {
    // v33: tapping the mic again while listening scores what was heard right away.
    if (hearing && finishActiveListen()) return;
    if (hearing) return;
    setHearing(true);
    setBlock("");
    onStop?.();
    try {
      const heard = await scoreLevel1Reading(word.hanzi);
      if (!heard.ok) {
        setLocalHeard(null);
        setBlock(text(heard.reason === "denied" ? MIC_DENIED : MIC_UNCLEAR));
        return;
      }
      setScore(heard.score);
      setPraise(heard.approximate ? text("Điểm ước lượng: {score}", { score: heard.score }) : praiseFor(heard.score));
      setLocalHeard(heard.transcript ? { transcript: heard.transcript, marks: heard.marks } : null);
      onSpeak?.(word.id, heard.score);
      points.awardReading(heard.score);
      playCue(heard.score >= 90 ? "jingle" : heard.score >= 40 ? "ting" : "soft", muted);
    } finally {
      setHearing(false);
    }
  }
  return (
    <div className="card px-4 py-6 text-center">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" width={192} height={192} data-vocab-photo={word.id} className="mx-auto h-48 w-48 rounded-3xl object-cover shadow-md ring-1 ring-black/5" />
      ) : image ? <Twemoji code={image} className="mx-auto h-28 w-28" /> : null}
      {bare ? <button type="button" data-word-hit={word.hanzi} lang="zh-Hans" translate="no" data-no-translate className={hasVisual ? "hanzi mt-4 text-5xl" : "hanzi text-7xl"} onClick={(event) => { onPlay(); onWord(word.hanzi, word.hanzi, event.currentTarget); }}>{wordFace}</button> : hideSentence ? <button type="button" data-word-hit={word.hanzi} lang="zh-Hans" translate="no" data-no-translate className={hasVisual ? "hanzi mt-4 text-4xl" : "hanzi text-7xl"} onClick={(event) => { onPlay(); onWord(word.hanzi, word.hanzi, event.currentTarget); }}>{wordFace}</button> : !hasVisual ? <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-7xl">{wordFace}</p> : <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-4 text-4xl">{wordFace}</p>}
      <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-1 font-bold text-jade"><span className={wordLit ? "karaoke-on" : ""}>{word.pinyin}</span></p>
      {localHeard || heard ? <HeardLine transcript={(localHeard ?? heard)!.transcript} marks={(localHeard ?? heard)!.marks} /> : null}
      <p className="mt-1 text-sm font-extrabold text-[#f08a24]">{text(word.pos)}</p>
      <p className="mt-1 text-soft">{text(word.meaning)}</p>
      {line ? (
        <div className="mt-4">
          <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-lg leading-8">{karaoke && lineRange !== undefined ? karaokeChars(line.hanzi, lineRange).map((item) => <span key={item.index} className={item.on ? "karaoke-on" : ""}>{item.char}</span>) : paint(line.hanzi, word.hanzi, "text-[#f08a24]")}</p>
          <p className="mt-1 text-sm text-soft">{text(line.meaning)}</p>
          <button type="button" className="mx-auto mt-2 grid h-11 w-11 place-items-center rounded-full bg-[#f5a623] text-white" data-sound-control aria-label={text("Nghe chậm")} onClick={() => onSlowLine(line.hanzi)}><Turtle className="h-5 w-5" /></button>
        </div>
      ) : null}
      {listening || hearing ? <p className="mt-3 font-extrabold text-cinnabar">{text(micOpening ? "Đang mở mic" : "Đang nghe...")}</p> : null}
      {block ? <p data-mic-note className={`mt-2 text-sm leading-5 ${block === text(MIC_UNCLEAR) || block === text(MIC_DENIED) ? "font-medium text-soft" : "font-bold text-cinnabar"}`}>{block}{block === text(MIC_DENIED) ? <span className="mt-1 block text-xs">{text(MIC_SETTINGS)}</span> : null}</p> : null}
      {score != null ? <p className="mt-2 text-sm font-extrabold">{text("{score} điểm", { score })} {text(praise)}</p> : null}
      {note ? <p data-mic-note className={`mt-2 text-sm leading-5 ${prominentNext || note === text(MIC_UNCLEAR) || note === text(MIC_DENIED) ? "font-medium text-soft" : "font-bold"}`}>{note}</p> : null}
      {prominentNext && (note === text(MIC_HELP) || note === text(MIC_DENIED)) ? <p className="mt-1 text-xs leading-4 text-soft">{text(MIC_SETTINGS)}</p> : null}
      <div className="mt-6 flex items-center justify-between">
        {atStart ? <Link href={backHref} className="grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Quay lại")} onClick={onLeave}><ChevronLeft className="h-6 w-6" /></Link> : <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Quay lại")} onClick={onBack}><ChevronLeft className="h-6 w-6" /></button>}
        <button type="button" className="grid h-14 w-14 place-items-center rounded-full bg-white shadow-sm" data-sound-control aria-label={text("Nghe")} onClick={onPlay}><Volume2 className="h-7 w-7" /></button>
        {showMic || readingMic ? <button type="button" data-learn-mic="true" data-mic-button="true" className={`grid h-14 w-14 place-items-center rounded-full text-white shadow-sm ${hearing || armPulse ? "animate-pulse bg-cinnabar" : "bg-jade"}`} data-sound-control aria-label={text("Mic")} onClick={() => { if (readingMic) void gradeWord(); else onMic(); }}><Mic className="h-7 w-7" /></button> : null}
        {bare ? null : <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-[#f5a623] text-white shadow-sm" data-sound-control aria-label={text("Nghe chậm")} onClick={onSlow}><Turtle className="h-6 w-6" /></button>}
        <button type="button" data-skip={prominentNext ? "true" : undefined} className={`grid place-items-center rounded-full bg-[#f08a24] text-white shadow-sm ${prominentNext ? "h-16 w-16 ring-4 ring-[#f08a24]/30" : "h-14 w-14"}`} aria-label={text("Tiếp")} onClick={onNext}><ChevronRight className="h-7 w-7" /></button>
      </div>
    </div>
  );
}

function UsagePinyin({ sentence, focus }: { sentence: string; focus: string }) {
  const pieces = usagePinyinPieces(sentence, focus);
  return (
    <p translate="no" data-no-translate lang="zh-Latn-pinyin" data-usage-pinyin={sentence} className="mt-1 max-w-full text-[13px] font-medium leading-5 break-words text-balance text-soft">
      {pieces.map((piece, index) => (
        <span key={`${piece.text}-${index}`}>
          {index > 0 && !piece.tight ? " " : ""}
          <span className={piece.highlight ? "font-extrabold text-[#f08a24]" : undefined}>{piece.text}</span>
        </span>
      ))}
    </p>
  );
}

function praiseFor(score: number) {
  if (score >= 90) return "Tuyệt quá!";
  if (score >= 70) return "Tốt lắm!";
  if (score >= 40) return "Đạt rồi, cố thêm chút nhé";
  return "Gần được rồi";
}

function UsageCard({ word, lines, lexicon, muted, levelMic = false, lessonId, itemId = "", manualNext = false, showPinyin = false, onPlay, onSlow, onWord, onStop, onSpeak, onBack, onNext, hold = false }: { word: CourseWord; lines: { hanzi: string; pinyin: string; meaning: { vi: string; th: string } }[]; lexicon: string[]; muted: boolean; levelMic?: boolean; lessonId?: string; itemId?: string; manualNext?: boolean; showPinyin?: boolean; onPlay: (value: string) => void; onSlow: (value: string) => void; onWord: (hanzi: string, sentence: string, el: HTMLElement) => void; onStop: () => void; onSpeak: (wordId: string, score: number) => void; onBack?: () => void; onNext: () => void; hold?: boolean }) {
  const micOpening = useMicOpening();
  const text = useText();
  const points = useLessonScore();
  const [lineIndex, setLineIndex] = useState(0);
  const [tries, setTries] = useState(0);
  const [score, setScore] = useState<number | null>(null);
  const [marks, setMarks] = useState<CharMark[]>([]);
  const [heardLine, setHeardLine] = useState<{ transcript: string; marks: Array<"good" | "bad"> } | null>(null);
  const [praise, setPraise] = useState("");
  const [block, setBlock] = useState("");
  const [listening, setListening] = useState(false);
  const [percentile, setPercentile] = useState<number | null>(null);
  const wait = useRef<number | null>(null);
  const passedLine = useRef(new Set<string>());
  const line = lines[Math.min(lineIndex, lines.length - 1)];
  const spoken = line?.hanzi ?? "";
  // v37: while "Học tiếp / Ôn lại từ đầu" is asking, the usage card waits; it reads once the learner picks,
  // so a resumed or replayed run always plays its sentence on run 2, 3, ... N.
  useEffect(() => {
    if (hold || !spoken || soundsMuted()) return;
    onPlay(spoken);
  }, [onPlay, spoken, hold]);
  useEffect(() => () => { if (wait.current != null) window.clearTimeout(wait.current); }, []);
  function goOn() {
    if (lineIndex + 1 < lines.length) {
      setLineIndex((value) => value + 1);
      setTries(0);
      setScore(null);
      setMarks([]);
      setHeardLine(null);
      setPraise("");
      setBlock("");
      setPercentile(null);
      return;
    }
    onNext();
  }
  async function grade() {
    // v33: tapping the mic again while listening scores what was heard right away.
    if (listening && finishActiveListen()) return;
    if (listening || !line) return;
    noteMicUsed();
    if (wait.current != null) window.clearTimeout(wait.current);
    primeAudio();
    onStop();
    setListening(true);
    setBlock("");
    try {
      const heard = await scoreLevel1Reading(line.hanzi, lessonId);
      if (!heard.ok) {
        setHeardLine(null);
        setBlock(text(heard.reason === "denied" ? MIC_DENIED : MIC_UNCLEAR));
        return;
      }
      const nextTries = tries + 1;
      setTries(nextTries);
      setScore(heard.score);
      setMarks([]);
      setHeardLine(heard.transcript ? { transcript: heard.transcript, marks: heard.marks } : null);
      setPraise(heard.approximate ? text("Điểm ước lượng: {score}", { score: heard.score }) : praiseFor(heard.score));
      setPercentile(!heard.approximate && heard.score >= 90 ? mockPercentile(heard.score) : null);
      onSpeak(word.id, heard.score);
      points.markSpoken(itemId);
      const lineKey = line.hanzi;
      const alreadyPassed = manualNext && passedLine.current.has(lineKey);
      if (!alreadyPassed) {
        points.awardReading(heard.score);
        if (manualNext && readingCounts(heard.score)) passedLine.current.add(lineKey);
      }
      playCue(heard.score >= 90 ? "jingle" : heard.score >= 40 ? "ting" : "soft", muted);
      if (!manualNext && (heard.score >= 40 || nextTries >= 3)) wait.current = window.setTimeout(goOn, 700);
    } finally {
      setListening(false);
    }
  }
  return (
    <div className="card px-4 py-6 text-center" data-usage-screen="true">
      <p className="text-sm font-extrabold text-soft">{text("Câu vận dụng")}</p>
      <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-2 text-3xl">{word.hanzi}</p>
      <p className="mt-1 text-sm font-extrabold text-[#f08a24]">{text(word.pos)}</p>
      {lines.map((item, index) => {
        const current = index === lineIndex;
        return (
          <div key={item.hanzi} className={`mt-5 ${current ? "" : "opacity-45"}`}>
            <HanziSentence sentence={item.hanzi} lexicon={lexicon} focus={word.hanzi} marks={current ? marks : []} onWord={onWord} className="text-lg leading-8" />
            {showPinyin ? <UsagePinyin sentence={item.hanzi} focus={word.hanzi} /> : null}
            {current && heardLine ? <HeardLine transcript={heardLine.transcript} marks={heardLine.marks} /> : null}
            <p className="mt-1 text-sm text-soft">{text(item.meaning)}</p>
            <div className="mt-2 flex justify-center gap-3">
              <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm" data-sound-control aria-label={text("Nghe")} onClick={() => onPlay(item.hanzi)}><Volume2 className="h-6 w-6" /></button>
              <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-[#f5a623] text-white" data-sound-control aria-label={text("Nghe chậm")} onClick={() => onSlow(item.hanzi)}><Turtle className="h-6 w-6" /></button>
            </div>
          </div>
        );
      })}
      <p className="mt-4 text-sm font-extrabold text-cinnabar">{text("Đến lượt bạn")}</p>
      <button type="button" className={`mx-auto mt-2 grid h-14 w-14 place-items-center rounded-full text-white ${listening ? "animate-pulse bg-cinnabar" : "bg-jade"}`} data-sound-control data-mic-button="true" aria-label={text("Mic")} onClick={() => void grade()}><Mic className="h-7 w-7" /></button>
      {listening ? <p className="mt-3 font-extrabold text-cinnabar">{text(micOpening ? "Đang mở mic" : "Đang nghe...")}</p> : null}
      {block ? <p data-mic-note className="mt-3 text-sm font-medium leading-5 text-soft">{block}{block === text(MIC_DENIED) ? <span className="mt-1 block text-xs">{text(MIC_SETTINGS)}</span> : null}</p> : null}
      {score != null ? (
        <div className="mt-3">
          <p className="text-lg font-extrabold">{text("{score} điểm", { score })}</p>
          <p className={`text-base font-extrabold ${score < 40 ? "text-cinnabar" : "text-jade"}`}>{text(praise)}</p>
          {score >= 90 && percentile != null ? <p className="mt-1 text-sm font-bold text-soft">{text("Bạn phát âm chuẩn hơn {n}% người chơi khác", { n: percentile })}</p> : null}
        </div>
      ) : null}
      {manualNext ? (
        <div className="mt-6 flex items-center justify-between">
          <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Quay lại")} onClick={() => { if (wait.current != null) window.clearTimeout(wait.current); if (lineIndex > 0) { setLineIndex((value) => value - 1); setTries(0); setScore(null); setMarks([]); setHeardLine(null); setPraise(""); setBlock(""); setPercentile(null); return; } onBack?.(); }}><ChevronLeft className="h-6 w-6" /></button>
          <button type="button" data-usage-next="true" className="grid h-16 w-16 place-items-center rounded-full bg-[#f08a24] text-white shadow-sm ring-4 ring-[#f08a24]/30" aria-label={text("Tiếp")} onClick={() => { if (wait.current != null) window.clearTimeout(wait.current); goOn(); }}><ChevronRight className="h-7 w-7" /></button>
        </div>
      ) : null}
      <button type="button" className="mt-4 h-11 w-full rounded-full bg-white font-extrabold text-ink" onClick={() => { if (wait.current != null) window.clearTimeout(wait.current); if (score == null && !scoreV2Enabled(lessonId)) points.skipMic(); goOn(); }}>{text("Bỏ qua")}</button>
    </div>
  );
}

function QuizBody({ step, words, detail, scoreV2 = false, play, playSlow, onWord, onCloseWord, onGrade, onContinue }: {
  step: Exclude<VocabStep, { kind: "learn" } | { kind: "usage" }>;
  words: CourseWord[];
  detail: boolean;
  scoreV2?: boolean;
  play: (value: string) => void;
  playSlow: (value: string) => void;
  onWord: (hanzi: string, sentence: string, el: HTMLElement, keepExplain?: boolean) => void;
  onCloseWord: () => void;
  onGrade: (ok: boolean, word: CourseWord, replay: string, title: string, kind: string, pinyin?: string, gloss?: { vi: string; th: string }, awardCombo?: boolean) => void;
  onContinue: (clean?: boolean) => void;
}) {
  const text = useText();
  const points = useLessonScore();
  const word = (id: string) => words.find((item) => item.id === id) ?? words[0];
  const lexicon = words.map((item) => item.hanzi);
  const [blank, setBlank] = useState<string | null>(null);
  const [blankMark, setBlankMark] = useState<"ok" | "bad" | null>(null);
  const [tries, setTries] = useState(0);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [soft, setSoft] = useState(false);
  const [solved, setSolved] = useState<string | null>(null);
  const [pairMiss, setPairMiss] = useState<Record<string, number>>({});
  function settle(ok: boolean, key: string, emit: (awardCombo: boolean) => void, strikes = 2) {
    if (!detail) {
      emit(true);
      return;
    }
    const result = gradeTry(tries, ok, strikes);
    if (result.pass) {
      emit(result.combo);
      return;
    }
    setTries(result.tries);
    setSoft(true);
    if (!result.reveal) {
      if (!(scoreV2 && tries > 0)) points.award(false);
      setBlocked((list) => list.includes(key) ? list : [...list, key]);
      return;
    }
    emit(false);
  }
  const [locked, setLocked] = useState<string[]>([]);
  const [leftId, setLeftId] = useState<string | null>(null);
  const [rightId, setRightId] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [matched, setMatched] = useState(false);
  const matchKey = step.kind === "match" ? step.wordIds.join("|") : "";
  const boardWrong = useRef(false);
  const boardPaid = useRef(false);
  function payForBoard(count: number, total: number) {
    if (!scoreV2 || count !== total || boardPaid.current || boardWrong.current) return;
    boardPaid.current = true;
    points.award(true);
  }
  function attemptPair(left: string, right: string, total: number) {
    if (left === right) {
      if (!scoreV2) points.award(true);
      const next = [...locked, left];
      setLocked(next);
      setLeftId(null);
      setRightId(null);
      if (next.length === total) setMatched(true);
      payForBoard(next.length, total);
      return;
    }
    if (scoreV2) {
      if (!boardWrong.current) {
        boardWrong.current = true;
        points.award(false);
      }
    } else points.award(false);
    const result = pairReveal(pairMiss[left] ?? 0);
    setPairMiss((current) => ({ ...current, [left]: result.misses }));
    setSoft(true);
    setShake(true);
    if (result.reveal) {
      const next = locked.includes(left) ? locked : [...locked, left];
      setLocked(next);
      setLeftId(null);
      setRightId(null);
      setShake(false);
      if (next.length === total) setMatched(true);
      payForBoard(next.length, total);
      return;
    }
    window.setTimeout(() => { setShake(false); setLeftId(null); setRightId(null); }, 420);
  }
  useEffect(() => {
    const pairIds = matchKey ? matchKey.split("|") : [];
    if (!locksLastPairAutomatically(detail, locked.length, pairIds.length) || matched) return;
    const timer = window.setTimeout(() => {
      setLocked(pairIds);
      window.setTimeout(() => setMatched(true), 450);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [detail, locked, matched, matchKey]);
  if (step.kind === "meaning") {
    const target = word(step.wordId);
    return (
      <section>
        <h2 className="text-center text-sm font-bold text-soft">{text("Chọn đáp án đúng")}</h2>
        {detail ? <HanziSentence sentence={target.hanzi} lexicon={lexicon} onWord={onWord} className="mt-6 text-6xl" /> : <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-6 text-center text-6xl">{target.hanzi}</p>}
        <div className="mt-4 space-y-2">
          {step.options.map((option) => (
            <button key={option} type="button" disabled={blocked.includes(option)} className={`h-14 w-full rounded-2xl bg-white text-base font-extrabold shadow-sm ${blocked.includes(option) ? "opacity-40" : ""}`} onClick={() => settle(option === target.meaning.vi, option, (award) => onGrade(option === target.meaning.vi, target, target.hanzi, text(target.meaning), "meaning", target.pinyin, target.meaning, award))}>{option}</button>
          ))}
        </div>
        {detail && soft ? <RetryHint /> : null}
      </section>
    );
  }
  if (step.kind === "listen") {
    const target = word(step.wordId);
    return (
      <section>
        <h2 className="text-center text-sm font-bold text-soft">{text("Chọn đáp án đúng")}</h2>
        <div className="mt-4 flex justify-center gap-3">
          <button type="button" className="grid h-14 w-14 place-items-center rounded-full bg-white shadow-sm" data-sound-control aria-label={text("Nghe")} onClick={() => play(target.hanzi)}><Volume2 className="h-7 w-7" /></button>
          <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-[#f5a623] text-white" data-sound-control aria-label={text("Nghe chậm")} onClick={() => playSlow(target.hanzi)}><Turtle className="h-6 w-6" /></button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1.5">
          {step.optionIds.map((id) => {
            const option = word(id);
            const optionPhoto = vocabPhoto(option);
            const image = cardImage(option);
            const missed = blocked.includes(id);
            const right = solved === id;
            if (!detail) {
              return (
                <button key={id} type="button" className="min-h-24 rounded-2xl bg-white p-3 text-center shadow-sm" onClick={() => onGrade(id === target.id, target, target.hanzi, `${target.hanzi} · ${text(target.meaning)}`, "listen", target.pinyin, target.meaning)}>
                  {step.pictures && optionPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={optionPhoto} alt="" width={72} height={72} className="mx-auto h-18 w-18 rounded-2xl object-cover shadow-xs" />
                  ) : step.pictures && image ? <Twemoji code={image} className="mx-auto h-14 w-14" /> : <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-3xl">{option.hanzi}</p>}
                </button>
              );
            }
            const phase = solved ? "sheet" : missed ? "locked" : "answering";
            const showMeaning = listenPinyinVisible(Boolean(solved));
            function choose() {
              if (choiceControl("card", phase) !== "submit") return;
              onCloseWord();
              const ok = id === target.id;
              const strikes = choiceStrikes("listen");
              const result = gradeTry(tries, ok, strikes);
              if (result.pass || result.reveal) setSolved(target.id);
              settle(ok, id, (award) => onGrade(ok, target, target.hanzi, `${target.hanzi} · ${text(target.meaning)}`, "listen", target.pinyin, target.meaning, award), strikes);
            }
            return (
              <div key={id} className={`rounded-2xl px-1 py-1 text-center shadow-sm ${right ? "bg-[#0f8f72] text-white" : missed ? "bg-[#ffd5d0]" : "bg-white"}`} onClick={(event) => { if (event.target instanceof Element && event.target.closest("[data-card-control]")) return; choose(); }}>
                {optionPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={optionPhoto} alt="" width={40} height={40} className="mx-auto mb-1 h-10 w-10 rounded-xl object-cover" />
                ) : image ? <Twemoji code={image} className="mx-auto h-6 w-6" /> : null}
                <span data-choice-copy lang="zh-Hans" translate="no" data-no-translate className="hanzi block text-lg leading-none font-extrabold" onClick={(event) => { if (choiceControl("hanzi", phase) !== "submit") event.stopPropagation(); }}>{option.hanzi}</span>
                {listenPinyinVisible(Boolean(solved)) ? <p translate="no" data-no-translate lang="zh-Latn-pinyin" data-choice-copy className={`pinyin text-[10px] font-bold leading-none ${right ? "text-white" : "text-jade"}`}>{option.pinyin}</p> : null}
                {showMeaning ? <p data-choice-copy className={`line-clamp-2 text-[10px] leading-tight ${right ? "text-white" : "text-soft"}`}>{text(option.meaning)}</p> : null}
                <div className="mt-0.5 flex items-center justify-center gap-1">
                  <button type="button" data-card-control className={`pointer-events-auto relative z-40 grid h-8 w-8 place-items-center rounded-full ${right ? "bg-white/25 text-white" : "bg-[#fff1e4]"}`} data-sound-control aria-label={text("Nghe")} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); if (choiceControl("speaker", phase) === "speak") play(option.hanzi); }}><Volume2 className="h-3.5 w-3.5" /></button>
                  <button type="button" data-card-control data-word-hit={option.hanzi} className={`pointer-events-auto relative z-40 h-8 rounded-full px-2 text-[10px] font-extrabold ${right ? "bg-white/25 text-white" : "bg-[#fff1e4]"}`} aria-label={text("dịch")} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); if (choiceControl("gloss", phase) === "popover") onWord(option.hanzi, option.hanzi, event.currentTarget); }}>{text("dịch")}</button>
                </div>
              </div>
            );
          })}
        </div>
        {detail && soft && !solved ? <RetryHint /> : null}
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
        {detail ? <HanziSentence sentence={step.hanzi} lexicon={lexicon} focus={target.hanzi} blank={blank} tone={tone} onWord={onWord} className="mt-4 text-2xl leading-9" /> : <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-4 text-center text-2xl leading-9">{parts.before}<span className={`font-extrabold ${tone}`}>{parts.token}</span>{parts.after}</p>}
        <div className="mt-3 flex justify-center gap-3">
          {detail ? <button type="button" className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-sm" data-sound-control aria-label={text("Nghe")} onClick={() => play(step.hanzi)}><Volume2 className="h-5 w-5" /></button> : null}
          <button type="button" className="grid h-11 w-11 place-items-center rounded-full bg-[#f5a623] text-white" data-sound-control aria-label={text("Nghe chậm")} onClick={() => playSlow(step.hanzi)}><Turtle className="h-5 w-5" /></button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-1.5">
          {step.chips.map((chip) => {
            const source = words.find((item) => item.hanzi === chip);
            const face = revealedChoiceFaces(source ? [source] : [], detail && blankMark !== null)[0];
            return (
              <button key={chip} type="button" disabled={blankMark !== null || blocked.includes(chip)} className={`flex flex-col items-center justify-center rounded-2xl px-2 py-1 shadow-sm ${face ? "" : "h-14"} ${blank === chip ? "bg-[#ffe1c2]" : "bg-white"} ${blocked.includes(chip) ? "opacity-40" : ""}`} onClick={() => setBlank(chip)}>
                <span lang="zh-Hans" translate="no" data-no-translate className={`hanzi block leading-none ${face ? "text-lg" : "text-xl"}`}>{chip}</span>
                {face ? <span translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-0.5 block text-[10px] font-bold leading-none text-jade">{face.pinyin}</span> : null}
                {face ? <span className="line-clamp-2 mt-0.5 block text-[10px] font-bold leading-tight text-soft">{text({ vi: face.vi, th: face.th })}</span> : null}
              </button>
            );
          })}
        </div>
        {detail && soft && blankMark == null ? <RetryHint /> : null}
        {blank && !blankMark ? <button type="button" className="mt-4 h-14 w-full rounded-full bg-[#f08a24] text-lg font-extrabold text-white" onClick={() => {
          const ok = blank === target.hanzi;
          if (!detail) {
            setBlankMark(ok ? "ok" : "bad");
            onGrade(ok, target, step.hanzi, step.hanzi, "blank", step.pinyin, { vi: step.vi, th: step.th });
            return;
          }
          const result = gradeTry(tries, ok, choiceStrikes("blank"));
          if (result.pass) {
            setBlankMark("ok");
            onGrade(true, target, step.hanzi, step.hanzi, "blank", step.pinyin, { vi: step.vi, th: step.th }, result.combo);
            return;
          }
          setTries(result.tries);
          setSoft(true);
          if (!result.reveal) {
            if (!(scoreV2 && tries > 0)) points.award(false);
            setBlocked((list) => list.includes(blank) ? list : [...list, blank]);
            setBlank(null);
            return;
          }
          setBlankMark("bad");
          onGrade(false, target, step.hanzi, step.hanzi, "blank", step.pinyin, { vi: step.vi, th: step.th }, false);
        }}>{text("Nộp bài")}</button> : null}
      </section>
    );
  }
  if (step.kind === "sent-listen") {
    const target = word(step.wordId);
    return (
      <section>
        <h2 className="text-center text-sm font-bold text-soft">{text("Chọn đáp án đúng")}</h2>
        <div className="mt-4 flex justify-center gap-3">
          <button type="button" className="grid h-14 w-14 place-items-center rounded-full bg-white shadow-sm" data-sound-control aria-label={text("Nghe")} onClick={() => play(step.hanzi)}><Volume2 className="h-7 w-7" /></button>
          <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-[#f5a623] text-white" data-sound-control aria-label={text("Nghe chậm")} onClick={() => playSlow(step.hanzi)}><Turtle className="h-6 w-6" /></button>
        </div>
        {detail ? <HanziSentence sentence={step.hanzi} lexicon={lexicon} onWord={onWord} className="mt-4 text-2xl leading-9" /> : null}
        <div className="mt-4 space-y-2">
          {step.options.map((option) => (
            <button key={option} type="button" disabled={blocked.includes(option)} className={`min-h-14 w-full rounded-2xl bg-white px-3 py-3 text-base font-extrabold shadow-sm ${blocked.includes(option) ? "opacity-40" : ""}`} onClick={() => settle(option === step.vi, option, (award) => onGrade(option === step.vi, target, step.hanzi, step.hanzi, "sent-listen", step.pinyin, { vi: step.vi, th: step.th }, award))}>{option}</button>
          ))}
        </div>
        {detail && soft ? <RetryHint /> : null}
      </section>
    );
  }
  if (step.kind === "judge") {
    const target = word(step.wordId);
    const judgePhoto = step.image ? vocabPhoto(target) : null;
    const verdict = step.match ? text("Khớp") : text("Không khớp");
    return (
      <section className="text-center">
        <h2 className="text-sm font-bold text-soft">{text(step.image ? "Nội dung của hình ảnh và âm thanh có khớp nhau?" : "Nội dung hình ảnh/chữ và âm thanh có khớp nhau?")}</h2>
        <div className="mt-4 flex justify-center gap-3">
          <button type="button" className="grid h-16 w-16 place-items-center rounded-full bg-white shadow-sm" data-sound-control aria-label={text("Nghe")} onClick={() => play(step.audio)}><Volume2 className="h-8 w-8" /></button>
          <button type="button" className="grid h-12 w-12 place-items-center self-center rounded-full bg-[#f5a623] text-white" data-sound-control aria-label={text("Nghe chậm")} onClick={() => playSlow(step.audio)}><Turtle className="h-6 w-6" /></button>
        </div>
        {judgePhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={judgePhoto} alt="" width={160} height={160} className="mx-auto mt-4 h-40 w-40 rounded-3xl object-cover shadow-md ring-1 ring-black/5" />
        ) : step.image ? <Twemoji code={step.image} className="mx-auto mt-4 h-28 w-28" /> : detail ? <HanziSentence sentence={step.shown} lexicon={lexicon} onWord={onWord} className="mt-4 text-2xl leading-9" /> : <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-4 text-2xl leading-9">{step.shown}</p>}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button type="button" disabled={blocked.includes("no")} className={`h-16 rounded-2xl bg-white text-3xl font-extrabold text-[#e23d2b] shadow-sm ${blocked.includes("no") ? "opacity-40" : ""}`} aria-label={text("Không khớp")} onClick={() => settle(!step.match, "no", (award) => onGrade(!step.match, target, step.audio, verdict, "judge", step.audioPinyin, target.meaning, award))}>✕</button>
          <button type="button" disabled={blocked.includes("yes")} className={`h-16 rounded-2xl bg-white text-3xl font-extrabold text-[#0f8f72] shadow-sm ${blocked.includes("yes") ? "opacity-40" : ""}`} aria-label={text("Khớp")} onClick={() => settle(step.match, "yes", (award) => onGrade(step.match, target, step.audio, verdict, "judge", step.audioPinyin, target.meaning, award))}>✓</button>
        </div>
        {detail && soft ? <RetryHint /> : null}
      </section>
    );
  }
  if (step.kind === "sent-match") {
    return <PairGrid pairs={step.items.map((item) => ({ id: item.wordId, audio: item.hanzi, label: item.vi }))} play={play} playSlow={playSlow} manual={detail} scoreV2={scoreV2} onContinue={() => onContinue()} summary={step.items.map((item) => ({ id: item.wordId, left: item.hanzi, right: item.vi }))} />;
  }
  const rights = [...step.wordIds].reverse();
  return (
    <section>
      <h2 className="text-center text-lg font-extrabold">{text("Chọn cặp tương ứng")}</h2>
      {matched ? (
        <ul className="mt-4 space-y-2">
          {step.wordIds.map((id) => {
            const item = word(id);
            return <li key={id} className="flex items-center justify-between gap-3 rounded-2xl bg-[#e5f6ef] px-4 py-3"><span>{detail ? <button type="button" className="text-left" onClick={(event) => onWord(item.hanzi, item.hanzi, event.currentTarget)}><span lang="zh-Hans" translate="no" data-no-translate className="hanzi block text-xl">{item.hanzi}</span><span translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin text-xs font-bold text-jade">{item.pinyin}</span></button> : <span lang="zh-Hans" translate="no" data-no-translate className="hanzi block text-xl">{item.hanzi}</span>}</span><span className="font-bold">{text(item.meaning)}</span></li>;
          })}
          {detail && soft ? <RetryHint /> : null}
          <button type="button" className="mt-3 h-14 w-full rounded-full bg-[#f08a24] text-lg font-extrabold text-white" onClick={() => onContinue(!Object.values(pairMiss).some((count) => count >= 2))}>{text("Tiếp tục")}</button>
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
                <div className={`flex h-24 flex-col items-center justify-center rounded-2xl px-2 shadow-sm ${heardOn ? "bg-[#0f8f72] text-white" : leftId === id ? "bg-[#ffe1c2]" : "bg-white"} ${shake && leftId === id ? "bg-[#e23d2b] text-white" : ""}`} onClick={() => { if (!detail || heardOn) return; const next = columnPick(leftId, id, locked); setLeftId(next); if (next) play(heard.hanzi); if (next && rightId) attemptPair(next, rightId, step.wordIds.length); }}>
                  {detail ? (
                    <button type="button" data-word-hit={heard.hanzi} className="text-center" data-sound-control aria-label={text("Nghe")} onClick={(event) => { event.stopPropagation(); onWord(heard.hanzi, heard.hanzi, event.currentTarget); }}>
                      <span lang="zh-Hans" translate="no" data-no-translate className="hanzi block text-2xl">{heard.hanzi}</span>
                      <span translate="no" data-no-translate lang="zh-Latn-pinyin" className={`pinyin block text-xs font-bold ${heardOn || (shake && leftId === id) ? "text-white" : "text-jade"}`}>{heard.pinyin}</span>
                    </button>
                  ) : (
                    <button type="button" className="grid h-12 w-12 place-items-center" data-sound-control aria-label={text("Nghe")} onClick={() => { play(heard.hanzi); setLeftId(id); }}><Volume2 className="h-7 w-7" /></button>
                  )}
                  {detail ? <span className="mt-1 text-xs font-extrabold underline">{heardOn ? text("Đã nối") : leftId === id ? text("Bỏ chọn") : text("Chọn")}</span> : null}
                </div>
                <button type="button" disabled={detail ? meanOn : meanOn || !leftId} className={`h-20 rounded-2xl px-2 text-sm font-extrabold shadow-sm ${meanOn ? "bg-[#0f8f72] text-white" : rightId === mean.id ? "bg-[#ffe1c2]" : "bg-white"} ${shake && rightId === mean.id ? "bg-[#ffd6d1]" : ""}`} onClick={() => {
                  if (detail) {
                    if (meanOn) return;
                    const next = columnPick(rightId, mean.id, locked);
                    setRightId(next);
                    if (next && leftId) attemptPair(leftId, next, step.wordIds.length);
                    return;
                  }
                  if (!leftId) return;
                  if (leftId === mean.id) {
                    if (!scoreV2) points.award(true);
                    const next = [...locked, mean.id];
                    setLocked(next);
                    setLeftId(null);
                    if (next.length === step.wordIds.length) setMatched(true);
                    payForBoard(next.length, step.wordIds.length);
                  } else if (!detail) {
                    if (scoreV2) {
                      if (!boardWrong.current) {
                        boardWrong.current = true;
                        points.award(false);
                      }
                    } else points.award(false);
                    setShake(true);
                    window.setTimeout(() => { setShake(false); setLeftId(null); }, 420);
                  } else {
                    const result = pairReveal(pairMiss[leftId] ?? 0);
                    setPairMiss((current) => ({ ...current, [leftId]: result.misses }));
                    setSoft(true);
                    setShake(true);
                    if (result.reveal) {
                      setLocked((list) => list.includes(leftId) ? list : [...list, leftId]);
                      setLeftId(null);
                      setShake(false);
                    } else window.setTimeout(() => { setShake(false); setLeftId(null); }, 420);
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

function PairGrid({ pairs, play, playSlow, manual = false, scoreV2 = false, onContinue, summary }: { pairs: { id: string; audio: string; label: string }[]; play: (value: string) => void; playSlow: (value: string) => void; manual?: boolean; scoreV2?: boolean; onContinue: () => void; summary: { id: string; left: string; right: string }[] }) {
  const text = useText();
  const points = useLessonScore();
  const boardWrong = useRef(false);
  const boardPaid = useRef(false);
  const [locked, setLocked] = useState<string[]>([]);
  const [leftId, setLeftId] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [matched, setMatched] = useState(false);
  const rights = [...pairs].reverse();
  const pairKey = pairs.map((item) => item.id).join("|");
  useEffect(() => {
    if (manual || matched || locked.length !== pairs.length - 1 || pairs.length < 2) return;
    const ids = pairKey.split("|");
    const timer = window.setTimeout(() => {
      setLocked(ids);
      window.setTimeout(() => setMatched(true), 450);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [locked, manual, matched, pairKey, pairs.length]);
  if (matched) {
    return (
      <section>
        <h2 className="text-center text-sm font-bold text-soft">{text("Chọn cặp tương ứng")}</h2>
        <ul className="mt-4 space-y-2">
          {summary.map((item) => <li key={item.id} className="rounded-2xl bg-[#e5f6ef] px-4 py-3"><p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-lg">{item.left}</p><p className="font-bold">{item.right}</p></li>)}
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
              <button type="button" disabled={heardOn} className={`grid h-20 place-items-center rounded-2xl shadow-sm ${heardOn ? "bg-[#0f8f72] text-white" : leftId === item.id ? "bg-[#ffe1c2]" : "bg-white"} ${shake && leftId === item.id ? "bg-[#e23d2b] text-white" : ""}`} data-sound-control aria-label={text("Nghe")} onClick={() => { play(item.audio); setLeftId(item.id); }}>
                <Volume2 className="h-7 w-7" />
              </button>
              <button type="button" disabled={meanOn || !leftId} className={`h-20 rounded-2xl px-2 text-sm font-extrabold shadow-sm ${meanOn ? "bg-[#0f8f72] text-white" : "bg-white"}`} onClick={() => {
                if (leftId === mean.id) {
                  if (!scoreV2) points.award(true);
                  const next = [...locked, mean.id];
                  setLocked(next);
                  setLeftId(null);
                  if (next.length === pairs.length) {
                    setMatched(true);
                    if (scoreV2 && !boardWrong.current && !boardPaid.current) {
                      boardPaid.current = true;
                      points.award(true);
                    }
                  }
                } else {
                  if (scoreV2) {
                    if (!boardWrong.current) {
                      boardWrong.current = true;
                      points.award(false);
                    }
                  } else points.award(false);
                  setShake(true);
                  window.setTimeout(() => { setShake(false); setLeftId(null); }, 420);
                }
              }}>{mean.label}</button>
            </div>
          );
        })}
      </div>
      <button type="button" className="mx-auto mt-3 grid h-11 w-11 place-items-center rounded-full bg-[#f5a623] text-white" data-sound-control aria-label={text("Nghe chậm")} onClick={() => { const current = pairs.find((item) => item.id === leftId) ?? pairs[0]; playSlow(current.audio); }}><Turtle className="h-5 w-5" /></button>
    </section>
  );
}

function Done({ lessonId }: { lessonId: string }) {
  const text = useText();
  return (
    <div className="card px-4 py-8 text-center">
      <p className="text-2xl font-extrabold">{text("Xong bài")}</p>
      <ScoreSummary />
      <VocabXuNote lessonId={lessonId} />
      <Link href={`/bai/hoc/?id=${lessonId}`} className="mt-6 inline-flex h-14 w-full items-center justify-center rounded-full bg-[#f08a24] text-lg font-extrabold text-white">{text("Về bài học")}</Link>
    </div>
  );
}

/** Build 16: the Vocabulary run is over. Pass the topic and turn its points into study xu, once per topic. */
function VocabXuNote({ lessonId }: { lessonId: string }) {
  const text = useText();
  const score = useLessonScore();
  const { finishVocab } = useLearning();
  const [claim, setClaim] = useState<ReturnType<typeof finishVocab> | null>(null);
  const claimed = useRef(false);
  useEffect(() => {
    if (claimed.current) return;
    claimed.current = true;
    setClaim(finishVocab(lessonId, score.points));
  }, [finishVocab, lessonId, score.points]);
  if (!claim || !claim.pointsPerXu) return null;
  return (
    <div data-vocab-xu={claim.xu} className="mx-auto mt-4 rounded-2xl bg-[#fff6e0] px-4 py-3 text-center">
      {claim.alreadyClaimed ? (
        <p className="text-base font-extrabold text-[#c98412]">{text("Bài này đã nhận xu từ Từ vựng rồi")}</p>
      ) : claim.xu > 0 ? (
        <p className="text-xl font-extrabold text-[#c98412]">{text("+{xu} xu từ {points} điểm", { xu: claim.xu, points: claim.points })}</p>
      ) : (
        <p className="text-base font-extrabold text-[#c98412]">{text("Chưa đủ điểm để đổi xu")}</p>
      )}
      <p className="mt-1 text-xs font-extrabold text-soft">{text("{n} điểm = 1 xu", { n: claim.pointsPerXu })}</p>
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

function RetryHint() {
  const text = useText();
  return <p className="mt-3 text-center text-sm font-extrabold text-[#e23d2b]">{text("Thử lại nhé")}</p>;
}

function HanziSentence({ sentence, lexicon, focus, marks, blank, tone, onWord, className, light }: { sentence: string; lexicon: string[]; focus?: string; marks?: CharMark[]; blank?: string | null; tone?: string; onWord: (hanzi: string, sentence: string, el: HTMLElement) => void; className?: string; light?: boolean }) {
  const parts = segmentByWords(sentence, lexicon);
  let hanIndex = 0;
  // Karaoke: while this sentence's clip plays, its words light up one by one.
  const karaoke = useContext(KaraokeOn);
  const range = useClipKaraoke(sentence, karaoke && blank === undefined);
  const starts = parts.reduce<number[]>((list, part, index) => [...list, index ? list[index - 1] + [...parts[index - 1].text].length : 0], []);
  return (
    <p lang="zh-Hans" translate="no" data-no-translate className={`hanzi ${className ?? ""}`}>
      {parts.map((part, index) => {
        if (focus && part.text === focus && blank !== undefined) {
          return <span key={index} className={`font-extrabold ${tone ?? ""}`}>{blank ?? "____"}</span>;
        }
        const from = starts[index];
        const lit = range !== undefined && !marks?.length ? karaokeChars(part.text, range ? [range[0] - from, range[1] - from] : null).map((item) => <span key={item.index} className={item.on ? "karaoke-on" : ""}>{item.char}</span>) : null;
        const marked = lit ? lit : marks?.length ? [...part.text].map((char, charIndex) => {
          if (!/[\u3400-\u9fff]/.test(char)) return <span key={charIndex}>{char}</span>;
          const mark = marks[hanIndex] ?? "unknown";
          hanIndex += 1;
          const color = mark === "good" ? "text-jade" : mark === "bad" ? "text-cinnabar" : part.text === focus ? "text-[#f08a24]" : "";
          return <span key={charIndex} className={color}>{char}</span>;
        }) : part.text;
        if (!part.tappable) return <span key={index}>{marked}</span>;
        const focusClass = !marks?.length && part.text === focus ? (light ? "underline" : "text-[#f08a24]") : "";
        return <button key={index} type="button" data-word-hit={part.text} className={`font-extrabold ${focusClass}`} onClick={(event) => onWord(part.text, sentence, event.currentTarget)}>{marked}</button>;
      })}
    </p>
  );
}

function WordPop({ pop, words, explain, allowExplain = true, level1 = false, level2 = false, starCode = "L3-1", onPlay, onWord, onExplain, onClose }: { pop: { hanzi: string; sentence: string; top: number; left: number; maxHeight?: number }; words: CourseWord[]; explain: boolean; allowExplain?: boolean; level1?: boolean; level2?: boolean; starCode?: string; onPlay: (value: string) => void; onWord: (hanzi: string, sentence: string, el: HTMLElement, keepExplain?: boolean) => void; onExplain: () => void; onClose: () => void }) {
  const text = useText();
  const stars = useStars();
  const lesson = words.find((word) => word.hanzi === pop.hanzi);
  const gloss = lookupGloss(pop.hanzi);
  const note = level2 ? L2_NOTES[pop.hanzi] : level1 ? L1_NOTES[pop.hanzi] : (L3_01_NOTES[pop.hanzi] ?? L4_NOTES[pop.hanzi]);
  const pinyin = lesson?.pinyin || gloss?.pinyin || "";
  const vi = lesson?.meaning.vi || gloss?.vi || "";
  const th = lesson?.meaning.th || gloss?.th || vi;
  const pos = lesson?.pos || gloss?.pos || "";
  const saved = stars.some((item) => item.hanzi === pop.hanzi && item.code === starCode);
  const examples = note?.examples ?? (gloss?.examples ?? []).map((item) => ({ ...item, th: item.vi }));
  const firstExample = examples[0]?.hanzi ?? "";
  useEffect(() => {
    if (!explain || !firstExample) return;
    onPlay(firstExample);
  }, [explain, firstExample, onPlay]);
  function star() {
    toggleStar({ id: `${starCode}-${pop.hanzi}`, hanzi: pop.hanzi, pinyin, vi, th, pos: pos || "từ", code: starCode });
  }
  return (
    <>
      {bubbleVisible(explain) ? <div data-word-pop data-popover-top={pop.top} className={`fixed z-[80] w-[248px] max-w-[calc(100vw-1rem)] rounded-2xl bg-[#2b2118] p-3 text-left break-words text-white shadow-lg ${level1 ? "flex flex-col" : "max-h-[70dvh] overflow-y-auto"}`} style={{ top: pop.top, left: pop.left, maxHeight: level1 ? pop.maxHeight : undefined }}>
        <div className={level1 ? "min-h-0 flex-1 overflow-y-auto" : undefined}>
          <p translate="no" data-no-translate lang="zh-Latn-pinyin" data-popover-copy className="pinyin text-sm leading-5 font-bold break-all text-[#f5d7a1]">{pinyin}</p>
          <p data-popover-copy lang="zh-Hans" translate="no" data-no-translate className="hanzi text-4xl leading-tight break-all">{pop.hanzi}</p>
          {pos ? <p data-popover-copy className="text-xs leading-4 font-bold break-all text-white/70">{text(pos)}</p> : null}
          <p data-popover-copy className="text-sm leading-5 break-all">{text({ vi, th })}</p>
          <div className="mt-2 flex gap-2">
            <button type="button" className="grid h-11 w-11 place-items-center rounded-full bg-white/15" data-sound-control aria-label={text("Nghe")} onClick={(event) => { event.stopPropagation(); onPlay(pop.hanzi); }}><Volume2 className="h-5 w-5" /></button>
            <button type="button" className="grid h-11 w-11 place-items-center rounded-full bg-white/15" aria-label={text("Lưu từ")} onClick={star}><Star className={`h-5 w-5 ${saved ? "fill-[#f5d7a1] text-[#f5d7a1]" : ""}`} /></button>
          </div>
        </div>
        {allowExplain ? <button type="button" data-analyze="true" className="mt-3 h-10 w-full shrink-0 rounded-full bg-white text-sm font-extrabold text-ink" onClick={onExplain}>{text("Phân tích")}</button> : null}
      </div> : null}
      {explain ? (
        <div data-word-pop className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/45 px-0" onClick={onClose}>
          <div className="max-h-[80dvh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl bg-white px-5 pt-5 pb-[max(1.2rem,env(safe-area-inset-bottom))] text-left text-ink" onClick={(event) => event.stopPropagation()}>
            <p className="text-sm font-extrabold text-[#f08a24]">{text(pos || "từ")}</p>
            <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-1 text-4xl">{pop.hanzi}</p>
            <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin font-bold text-jade">{pinyin}</p>
            <p className="mt-1">{text({ vi, th })}</p>
            <p data-explain-copy className="mt-3 text-sm leading-6">{text("Trong câu “{sentence}”, “{word}” mang nghĩa “{meaning}”.", { sentence: pop.sentence, word: pop.hanzi, meaning: text({ vi, th }) })}</p>
            {note ? <p data-explain-copy className="mt-2 text-sm leading-6">{text({ vi: note.usage, th: note.usageTh })}</p> : gloss?.usage ? <p data-explain-copy className="mt-2 text-sm leading-6">{gloss.usage}</p> : null}
            <div className="mt-3 space-y-2">
              {examples.slice(0, 2).map((item) => (
                <div key={item.hanzi} className="rounded-2xl bg-[#fff6ea] px-3 py-2">
                  <HanziSentence sentence={item.hanzi} lexicon={words.map((word) => word.hanzi)} onWord={(hanzi, sentence, el) => onWord(hanzi, sentence, el, true)} className="text-lg" />
                  <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin text-sm font-bold text-jade">{item.pinyin}</p>
                  <p className="text-sm">{text({ vi: item.vi, th: item.th })}</p>
                  <button type="button" className="mt-2 grid h-10 w-10 place-items-center rounded-full bg-white shadow-sm" data-sound-control aria-label={text("Nghe")} onClick={() => onPlay(item.hanzi)}><Volume2 className="h-5 w-5" /></button>
                </div>
              ))}
            </div>
            <button type="button" className="mt-4 h-12 w-full rounded-full bg-[#f08a24] font-extrabold text-white" onClick={onClose}>{text("Đóng")}</button>
          </div>
        </div>
      ) : null}
    </>
  );
}

function paint(sentence: string, token: string, className: string) {
  if (!token || !sentence.includes(token)) return sentence;
  const at = sentence.indexOf(token);
  return <>{sentence.slice(0, at)}<span className={`font-extrabold ${className}`}>{token}</span>{sentence.slice(at + token.length)}</>;
}
