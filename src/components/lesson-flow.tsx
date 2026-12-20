"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Mic, Pause, PenLine, Play, Star, Turtle, Volume2, VolumeX, X } from "lucide-react";
import { useLesson, type CourseLine, type CourseWord, type RecycleTag } from "@/lib/level-store";
import { useQueryParam } from "@/lib/query";
import { useLocale, useText } from "@/i18n/locale";
import { translatePairLabel } from "@/lib/target-language";
import { playCue, playModel, primeAudio, stopSpeaking, unlockLessonAudio } from "@/lib/speech";
import { scoreLevel1Reading } from "@/lib/l1-mic";
import { bindMicWarmup, finishActiveListen, scoreV2Enabled } from "@/lib/mic-v2";
import { useMicOpening } from "./mic-opening";
import { HeardLine } from "./heard-line";
import { VOCAB_CLIP_LESSONS } from "@/lib/clip-id";
import { playVocabModel, playWordAudio, preloadVocabClips, speakClip } from "@/lib/vocab-clip";
import { pushBackLayer } from "@/lib/back-close";
import { sheetClosed, sheetOpened } from "@/lib/sheet-bus";
import { openBreakdownSheet } from "./sheets";
import { placeLevel1Popover } from "@/lib/l1-popover";
import { mockPercentile, type CharMark } from "@/lib/pronunciation";
import { scheduleReview, toggleStar, useStars, type MemoryCard } from "@/lib/memory";
import { ScoreHud, ScoreSummary, useLessonScore } from "./lesson-score";
import { EmptyState, ScreenHeader, useLearning } from "./providers";
import { lookupGloss, lookupIntro, segmentIntro, type IntroGloss } from "@/lib/intro-lexicon";
import { clearLessonRun, isLessonDone, loadLessonRun, markLessonDone, saveLessonRun } from "@/lib/lesson-run";
import { EntryChoiceDialog } from "./entry-choice";
import { ExitButton } from "./exit-button";
import { clearIntroRun, flushIntroScroll, loadIntroRun, publishIntroRun, setIntroReturn, useIntroDrill, type IntroRead } from "@/lib/intro-session";
import { addPractice, clearPractice, loadPractice, removePractice, type PracticeItem } from "@/lib/intro-practice";
import { isStudioLesson, studioPack } from "@/lib/studio-pack";
import { fillLines } from "@/lib/fill-line";

type Exercise =
  | { id: string; kind: "meaning"; word: CourseWord; options: { vi: string; th: string }[] }
  | { id: string; kind: "picture" | "listen-picture"; word: CourseWord; options: CourseWord[]; withSpeaker?: boolean }
  | { id: string; kind: "match"; pairs: CourseWord[] }
  | { id: string; kind: "pair-meanings"; pairs: { id: string; hanzi: string; pinyin: string; vi: string; th: string }[] }
  | { id: string; kind: "blank"; sentence: string; image?: string; answer: string; chips: string[]; full?: string; pinyin?: string; vi?: string; th?: string; promptVi?: string; promptTh?: string }
  | { id: string; kind: "reply"; prompt: string; promptPinyin?: string; promptVi?: string; promptTh?: string; options: { hanzi: string; pinyin: string; vi: string; th: string }[]; answer: string; pinyin?: string; vi?: string; th?: string }
  | { id: string; kind: "arrange"; tokens: string[]; answer: string; pinyin: string; vi: string };

type Step =
  | { type: "word"; word: CourseWord }
  | { type: "example"; word: CourseWord; line: CourseLine }
  | { type: "exercise"; exercise: Exercise }
  | { type: "summary" };

function cardOf(word: CourseWord, code: string): MemoryCard {
  return { id: word.id, hanzi: word.hanzi, pinyin: word.pinyin, vi: word.meaning.vi, th: word.meaning.th, image: word.image, pos: word.pos, code };
}

function buildSteps(words: CourseWord[], intro = false, lessonId = "l1-00"): Step[] {
  const steps: Step[] = [];
  words.forEach((word, index) => {
    steps.push({ type: "word", word });
    const lines = word.examples?.length ? word.examples : [];
    for (const line of lines) steps.push({ type: "example", word, line });
    if (intro && lessonId === "l1-00" && index === 1) {
      steps.push({ type: "exercise", exercise: { id: "arrange-mid", kind: "arrange", tokens: ["忙", "妈妈", "很", "今天"], answer: "妈妈今天很忙", pinyin: "Māma jīntiān hěn máng.", vi: "Hôm nay mẹ rất bận." } });
    }
    if (intro && lessonId === "l1-01" && index === 1) {
      steps.push({ type: "exercise", exercise: { id: "arrange-mid", kind: "arrange", tokens: ["名字", "什么", "你", "叫"], answer: "你叫什么名字", pinyin: "Nǐ jiào shénme míngzi?", vi: "Bạn tên là gì?" } });
    }
    const arrangeMid = studioPack(lessonId)?.arrangeMid;
    if (intro && arrangeMid && index === 1) {
      steps.push({ type: "exercise", exercise: { id: "arrange-mid", kind: "arrange", ...arrangeMid } });
    }
  });
  const focus = words[0];
  if (focus) {
    const options = [focus.meaning, ...words.filter((item) => item.id !== focus.id).slice(0, 2).map((item) => item.meaning)].slice(0, 3);
    steps.push({ type: "exercise", exercise: { id: `m-${focus.id}`, kind: "meaning", word: focus, options: shuffle(options, focus.id) } });
  }
  const pool = words.filter((word) => word.image);
  if (pool.length >= 4) {
    steps.push({ type: "exercise", exercise: { id: "pic", kind: "picture", word: pool[0], options: shuffle(pool.slice(0, 4), "pic"), withSpeaker: intro } });
    steps.push({ type: "exercise", exercise: { id: "match", kind: "match", pairs: pool.slice(0, 4) } });
    steps.push({ type: "exercise", exercise: { id: "listen", kind: "listen-picture", word: pool[1] ?? pool[0], options: shuffle(pool.slice(0, 4), "listen") } });
  }
  const blank = words.find((word) => word.examples?.[0]);
  if (blank?.examples?.[0]) {
    const line = blank.examples[0];
    const sentence = line.hanzi.replace(blank.hanzi, "____");
    const chips = shuffle([blank.hanzi, ...words.filter((item) => item.id !== blank.id).slice(0, 3).map((item) => item.hanzi)], "blank").slice(0, 4);
    const spoken = fillLines(line.hanzi, blank.hanzi, line.meaning, blank.meaning);
    steps.push({ type: "exercise", exercise: { id: "blank", kind: "blank", sentence, image: blank.image, answer: blank.hanzi, chips, full: line.hanzi, pinyin: line.pinyin, vi: spoken.full.vi, th: spoken.full.th, promptVi: spoken.prompt.vi, promptTh: spoken.prompt.th } });
  }
  const lines = words.flatMap((word) => (word.examples ?? []).map((line) => ({ word, line })));
  const asks = (hanzi: string) => hanzi.includes("？") || hanzi.includes("吗");
  const question = lines.find((item) => asks(item.line.hanzi));
  if (question) {
    const replies = lines.filter((item) => !asks(item.line.hanzi));
    const reply = replies.find((item) => item.line.hanzi.startsWith("我")) ?? replies[0];
    if (reply) {
      const answer = reply.line.hanzi;
      const pool = replies.map((item) => item.line).filter((line) => line.hanzi !== answer);
      const picked = shuffle([reply.line, ...pool], "reply").slice(0, 3);
      if (!picked.some((line) => line.hanzi === answer)) picked[picked.length - 1] = reply.line;
      steps.push({
        type: "exercise",
        exercise: {
          id: "reply",
          kind: "reply",
          prompt: question.line.hanzi,
          promptPinyin: question.line.pinyin,
          promptVi: question.line.meaning.vi,
          promptTh: question.line.meaning.th,
          options: picked.map((line) => ({ hanzi: line.hanzi, pinyin: line.pinyin, vi: line.meaning.vi, th: line.meaning.th })),
          answer,
          pinyin: reply.line.pinyin,
          vi: reply.line.meaning.vi,
          th: reply.line.meaning.th,
        },
      });
    }
  }
  if (intro && words.length >= 4) {
    steps.push({
      type: "exercise",
      exercise: {
        id: "pair-vi",
        kind: "pair-meanings",
        pairs: words.slice(0, 4).map((word) => ({ id: word.id, hanzi: word.hanzi, pinyin: word.pinyin, vi: word.meaning.vi, th: word.meaning.th })),
      },
    });
    const arrangeEnd = studioPack(lessonId)?.arrangeEnd;
    if (lessonId === "l1-01") {
      steps.push({ type: "exercise", exercise: { id: "arrange-end", kind: "arrange", tokens: ["小兰", "叫", "我"], answer: "我叫小兰", pinyin: "Wǒ jiào Xiǎo Lán.", vi: "Tôi tên là Tiểu Lan." } });
    } else if (arrangeEnd) {
      steps.push({ type: "exercise", exercise: { id: "arrange-end", kind: "arrange", ...arrangeEnd } });
    } else if (lessonId === "l1-00") {
      steps.push({ type: "exercise", exercise: { id: "arrange-end", kind: "arrange", tokens: ["马", "很少", "妈妈", "骂"], answer: "妈妈很少骂马", pinyin: "Māma hěn shǎo mà mǎ.", vi: "Mẹ hiếm khi mắng ngựa." } });
    }
  }
  steps.push({ type: "summary" });
  return steps;
}

function shuffle<T>(list: T[], seed: string) {
  const copy = [...list];
  let hash = 0;
  for (const char of seed) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  for (let index = copy.length - 1; index > 0; index -= 1) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const swap = hash % (index + 1);
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function speakKey(step: Step) {
  if (step.type === "word") return `w:${step.word.id}`;
  if (step.type === "example") return `e:${step.line.id}`;
  return null;
}

function practiceOf(step: Step): PracticeItem | null {
  if (step.type === "word") return { id: `w:${step.word.id}`, hanzi: step.word.hanzi, pinyin: step.word.pinyin, vi: step.word.meaning.vi };
  if (step.type === "example") return { id: `e:${step.line.id}`, hanzi: step.line.hanzi, pinyin: step.line.pinyin, vi: step.line.meaning.vi };
  return null;
}

function emptyRead(): IntroRead {
  return { tries: 0, reviewTries: 0, score: null, passed: false, flagged: false, reviewPassed: false, finalMiss: false, great: false, percentile: null, block: null };
}

function praise(score: number) {
  if (score >= 90) return "Tuyệt quá!";
  if (score >= 70) return "Tốt lắm!";
  if (score >= 40) return "Đạt rồi, cố thêm chút nhé";
  return "Gần được rồi";
}

function blockNote(read: IntroRead | undefined) {
  if (read?.block === "denied") return "Chưa được dùng micro. Bạn có thể bỏ qua thẻ này.";
  if (read?.block === "unsupported") return "Máy này không nhận được giọng nói. Bạn có thể bỏ qua thẻ này.";
  return "";
}

type FlowRun = {
  cursor: number;
  queue: number[];
  sheet: { ok: boolean; answer: string } | null;
  picked: string | null;
  matched: string[];
  leftPick: string | null;
  note: string;
  weak: string[];
  hint: string;
  reads: Record<string, IntroRead>;
  phase: "learn" | "review" | "summary" | "practice";
  reviewCursor: number;
  practiceCursor: number;
  rewarded: boolean;
};

export function LessonFlow() {
  const text = useText();
  const micOpening = useMicOpening();
  const id = useQueryParam("id");
  const part = useQueryParam("phan");
  const view = useLesson(id);
  const lesson = view.status === "ready" ? view.lesson : null;
  const { progress } = useLearning();
  const points = useLessonScore();
  const stars = useStars();
  const partIndex = Math.max(0, (Number(part) || 1) - 1);
  const words = useMemo(() => {
    if (!lesson) return [];
    if (part === "cau") return [];
    return (lesson.parts[partIndex] ?? lesson.parts[0])?.words ?? [];
  }, [lesson, part, partIndex]);
  const intro = Boolean(lesson && isStudioLesson(lesson.id));
  useEffect(() => bindMicWarmup(lesson?.id), [lesson?.id]);
  const steps = useMemo(() => buildSteps(words, intro, lesson?.id ?? "l1-00"), [words, intro, lesson?.id]);
  const [cursor, setCursor] = useState(0);
  const [queue, setQueue] = useState<number[]>([]);
  const [paused, setPaused] = useState(false);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showMeaning, setShowMeaning] = useState(true);
  const [sheet, setSheet] = useState<{ ok: boolean; answer: string } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [leftPick, setLeftPick] = useState<string | null>(null);
  const [marks, setMarks] = useState<CharMark[] | null>(null);
  const [heardLine, setHeardLine] = useState<{ transcript: string; marks: Array<"good" | "bad"> } | null>(null);
  const [micHint, setMicHint] = useState("");
  const [note, setNote] = useState("");
  const [weak, setWeak] = useState<string[]>([]);
  const [hint, setHint] = useState("");
  const [reads, setReads] = useState<Record<string, IntroRead>>({});
  const [phase, setPhase] = useState<"learn" | "review" | "summary" | "practice">("learn");
  const [reviewCursor, setReviewCursor] = useState(0);
  const [practice, setPractice] = useState<PracticeItem[]>([]);
  const [practiceCursor, setPracticeCursor] = useState(0);
  const [practiceTries, setPracticeTries] = useState(0);
  const [practiceScore, setPracticeScore] = useState<number | null>(null);
  const [practicePercentile, setPracticePercentile] = useState<number | null>(null);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [practiceNote, setPracticeNote] = useState("");
  const pointHint = usePointHint();
  const [rewarded, setRewarded] = useState(false);
  const [listening, setListening] = useState(false);
  // v33: word/example mic outside the intro does not flip `listening`; this ref tracks its session for tap-to-score.
  const micBusy = useRef(false);
  const [bootFor, setBootFor] = useState<string | null>(null);
  const [flowAsk, setFlowAsk] = useState<{ kind: "resume" | "completed"; saved: FlowRun | null } | null>(null);
  const pendingScroll = useRef<number | null>(null);
  const seenCard = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (!intro || !id || bootFor === id) return;
    const step = new URLSearchParams(window.location.search).get("buoc");
    const stored = step == null ? loadLessonRun<FlowRun>(id) : null;
    if (stored && stored.phase !== "summary" && (stored.cursor > 0 || stored.phase !== "learn" || stored.sheet)) {
      // Saved progress: start fresh underneath and ask "Học tiếp" / "Học lại từ đầu".
      setFlowAsk({ kind: "resume", saved: stored });
    } else if (step == null && isLessonDone(id)) {
      setFlowAsk({ kind: "completed", saved: null });
    } else if (step == null) {
      clearLessonRun(id);
      clearIntroRun();
      clearPractice();
      setPractice([]);
      setCursor(0);
      setQueue([]);
      setSheet(null);
      setPicked(null);
      setMatched([]);
      setLeftPick(null);
      setNote("");
      setWeak([]);
      setHint("");
      pendingScroll.current = null;
    } else {
      const run = loadIntroRun();
      if (run && run.lessonId === id) {
        setCursor(run.cursor);
        setQueue(run.queue);
        setShowPinyin(run.showPinyin);
        setShowMeaning(run.showMeaning);
        setSheet(run.sheet);
        setPicked(run.picked);
        setMatched(run.matched);
        setLeftPick(run.leftPick);
        setNote(run.note);
        setWeak(run.weak);
        setHint(run.hint);
        setReads(run.reads ?? {});
        setPhase(run.phase ?? "learn");
        setReviewCursor(run.reviewCursor ?? 0);
        setPracticeCursor(run.practiceCursor ?? 0);
        setPractice(loadPractice());
        setRewarded(run.rewarded ?? false);
        pendingScroll.current = run.scroll;
      } else {
        setCursor(Number(step) || 0);
        pendingScroll.current = null;
      }
    }
    setBootFor(id);
  }, [intro, id, bootFor]);

  useEffect(() => {
    if (!lesson || !VOCAB_CLIP_LESSONS.has(lesson.id) || part === "cau") return;
    const texts = words.flatMap((word) => [word.hanzi, ...(word.examples ?? []).map((line) => line.hanzi)]);
    preloadVocabClips(texts);
  }, [lesson, part, words]);

  useEffect(() => {
    if (!intro || bootFor !== id || !id) return;
    setIntroReturn(`/doc/?id=${id}&phan=1&buoc=${cursor}`);
    publishIntroRun({
      lessonId: id,
      cursor,
      queue,
      showPinyin,
      showMeaning,
      sheet,
      picked,
      matched,
      leftPick,
      note,
      weak,
      hint,
      reads,
      phase,
      reviewCursor,
      practiceCursor,
      rewarded,
      scroll: pendingScroll.current ?? window.scrollY,
    });
    const url = new URL(window.location.href);
    if (url.searchParams.get("id") !== id) return;
    if (url.searchParams.get("buoc") !== String(cursor)) {
      url.searchParams.set("buoc", String(cursor));
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }, [intro, bootFor, id, cursor, queue, showPinyin, showMeaning, sheet, picked, matched, leftPick, note, weak, hint, reads, phase, reviewCursor, practiceCursor, rewarded]);

  useEffect(() => {
    if (!intro || bootFor !== id) return;
    window.history.scrollRestoration = "manual";
    const y = pendingScroll.current ?? 0;
    pendingScroll.current = null;
    if (y) {
      const apply = () => window.scrollTo(0, y);
      apply();
      window.requestAnimationFrame(apply);
    }
    let frame = 0;
    const onScroll = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => flushIntroScroll());
    };
    const onHide = () => flushIntroScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", onHide);
    };
  }, [intro, bootFor, id]);

  const granted = useRef(false);
  useEffect(() => {
    if (!intro || phase !== "summary" || rewarded || granted.current) return;
    granted.current = true;
    playCue("celebrate", progress.muted);
    // 1.1: xu come only from reading lesson sentences in Luyện nói, so finishing this lesson pays none.
    setRewarded(true);
  }, [intro, phase, rewarded, progress.muted]);

  const saveFlow = () => {
    if (!intro || !id || bootFor !== id) return;
    if (flowAsk) return;
    if (phase === "summary") {
      clearLessonRun(id);
      markLessonDone(id);
      return;
    }
    if (cursor === 0 && phase === "learn" && reviewCursor === 0 && !sheet) {
      clearLessonRun(id);
      return;
    }
    saveLessonRun(id, { cursor, queue, sheet, picked, matched, leftPick, note, weak, hint, reads, phase, reviewCursor, practiceCursor, rewarded });
  };
  const saveFlowRef = useRef(saveFlow);
  useEffect(() => {
    saveFlowRef.current = saveFlow;
  });
  useEffect(() => {
    saveFlowRef.current();
  }, [intro, id, bootFor, cursor, queue, sheet, picked, matched, leftPick, note, weak, hint, reads, phase, reviewCursor, practiceCursor, rewarded]);

  if (id === null || view.status === "loading") return <p className="px-4 pt-16 text-center font-bold">{text("Đang mở bài...")}</p>;
  if (view.status === "unready") return <EmptyState title="Bài này chưa có nội dung" body="Chủ đề đã được duyệt. Bản này chưa có thẻ đọc." />;
  if (!lesson || steps.length === 0) return <EmptyState title="Không có thẻ" body="Bài này chưa có câu để đọc." />;

  if (intro && bootFor !== id) return <p className="px-4 pt-16 text-center font-bold">{text("Đang mở bài...")}</p>;

  const order = queue.length ? queue : steps.map((_, index) => index);
  const reviewItems = intro ? steps.filter((item) => {
    const key = speakKey(item);
    return key != null && reads[key]?.flagged;
  }) : [];
  const learnStep = steps[order[cursor] ?? 0];
  const step = phase === "review" ? (reviewItems[reviewCursor] ?? learnStep) : learnStep;
  const readKey = intro ? speakKey(step) : null;
  if (seenCard.current !== readKey) {
    seenCard.current = readKey;
    if (marks != null) setMarks(null);
  }
  const read = readKey ? reads[readKey] : undefined;
  const reviewing = intro && phase === "review";
  const continueLocked = Boolean(readKey && !read?.block && !(reviewing ? (read?.reviewPassed || (read?.reviewTries ?? 0) >= 3) : (read?.passed || (read?.tries ?? 0) >= 3)));
  const attempted = reviewing ? (read?.reviewTries ?? 0) > 0 : (read?.tries ?? 0) > 0;
  const feedback = !read || read.score == null || !attempted ? null : { score: read.score, line: praise(read.score), bonus: read.great && read.score >= 90, percentile: read.percentile, burst: read.tries + read.reviewTries };
  const speakCount = steps.filter((item) => item.type === "word" || item.type === "example").length;
  const lessonScore = Math.max(0, speakCount - practice.length);
  const practiceItem = practice[practiceCursor];
  const practicing = intro && phase === "practice" && practiceItem != null;
  const code = lesson.index === 0 ? "Mở đầu" : `L${lesson.level}-${lesson.index}`;
  const currentWord = wordOf(step) ?? (step.type === "summary" ? words[0] : undefined);
  const saved = currentWord ? stars.some((item) => item.id === currentWord.id) : false;

  function rememberWrong(word: CourseWord | undefined, label: string) {
    if (!word) return;
    setWeak((current) => (current.includes(word.hanzi) ? current : [...current, word.hanzi]));
    scheduleReview(cardOf(word, code));
    setQueue((current) => {
      const base = current.length ? current : steps.map((_, index) => index);
      return base.includes(order[cursor]) ? [...base, order[cursor]] : base;
    });
    if (label) setNote(label);
  }

  // Cards read themselves when they appear (useModelAudio in ModelButtons), on entry and on every
  // advance, so moving to the next card never starts the same line a second time from here.
  function speakStep(step: Step | undefined) {
    void step;
    return false;
  }

  function next() {
    if (intro) {
      const upcoming = steps[order[Math.min(cursor + 1, order.length - 1)]];
      const reviewFirst = phase === "learn" && upcoming?.type === "summary" && reviewItems.length > 0;
      if (!speakStep(reviewFirst ? reviewItems[0] : upcoming)) unlockLessonAudio();
    }
    setSheet(null);
    setPicked(null);
    setMatched([]);
    setLeftPick(null);
    setMarks(null);
    setNote("");
    setHint("");
    if (intro && phase === "learn") {
      const upcoming = steps[order[Math.min(cursor + 1, order.length - 1)]];
      if (upcoming?.type === "summary" && reviewItems.length > 0) {
        setPhase("review");
        setReviewCursor(0);
        return;
      }
      if (upcoming?.type === "summary") setPhase("summary");
    }
    setCursor((value) => Math.min(value + 1, order.length - 1));
  }

  function advanceReview() {
    if (intro && !speakStep(reviewItems[reviewCursor + 1])) unlockLessonAudio();
    setMarks(null);
    if (reviewCursor + 1 < reviewItems.length) {
      setReviewCursor((value) => value + 1);
      return;
    }
    setPhase("summary");
    setCursor((value) => Math.min(value + 1, order.length - 1));
  }

  function missPoint(item: PracticeItem) {
    if (!addPractice(item)) return;
    setPractice(loadPractice());
    pointHint.flash();
  }

  function dropPoint(id: string) {
    removePractice(id);
    setPractice(loadPractice());
  }

  function applyScore(key: string, score: number, spokenMarks: CharMark[] | null) {
    setMarks(spokenMarks);
    const prev = reads[key] ?? emptyRead();
    const item = practiceOf(step);
    const attempts = (reviewing ? prev.reviewTries : prev.tries) + 1;
    const already = reviewing ? prev.reviewPassed : prev.passed;
    if (item && score >= 40) dropPoint(item.id);
    else if (item && score < 40 && !already && attempts >= 3) missPoint(item);
    setReads((current) => {
      const prior = current[key] ?? emptyRead();
      const great = prior.great || score >= 90;
      const percentile = score >= 90 ? mockPercentile(score) : prior.percentile;
      if (reviewing) {
        const reviewTries = prior.reviewTries + 1;
        const reviewPassed = prior.reviewPassed || score >= 40;
        return { ...current, [key]: { ...prior, reviewTries, score, reviewPassed, finalMiss: prior.finalMiss, great, percentile, block: null } };
      }
      const tries = prior.tries + 1;
      const passed = prior.passed || score >= 40;
      return { ...current, [key]: { ...prior, tries, score, passed, flagged: prior.flagged, great, percentile, block: null } };
    });
    points.awardReading(score);
    playCue(score >= 90 ? "jingle" : score >= 40 ? "ting" : "soft", progress.muted);
  }

  function skipSpeak(key: string, block: "unsupported" | "denied") {
    setReads((current) => {
      const prev = current[key] ?? emptyRead();
      if (reviewing) return { ...current, [key]: { ...prev, block, reviewTries: 3, finalMiss: true } };
      return { ...current, [key]: { ...prev, block, tries: 3, flagged: true } };
    });
  }

  async function gradeSpeak() {
    // v33: a second tap on the mic while listening scores what was heard right away.
    if (listening && finishActiveListen()) return;
    if (practicing && practiceItem) {
      await gradePractice(practiceItem);
      return;
    }
    if (listening || (step.type !== "word" && step.type !== "example")) return;
    const key = speakKey(step);
    if (!key) return;
    const target = step.type === "word" ? step.word.hanzi : step.line.hanzi;
    primeAudio();
    stopSpeaking();
    setListening(true);
    setMicHint("");
    try {
      const heard = await scoreLevel1Reading(target, lesson?.id);
      if (!heard.ok) {
        setHeardLine(null);
        if (heard.reason === "denied") skipSpeak(key, "denied");
        setMicHint(text(heard.reason === "denied" ? "Bật micro trong Cài đặt rồi thử lại." : "Chưa nghe rõ. Bạn nói lại nhé."));
        return;
      }
      setHeardLine(heard.transcript ? { transcript: heard.transcript, marks: heard.marks } : null);
      if (key) points.markSpoken(key);
      setMicHint(heard.approximate ? text("Điểm ước lượng: {score}", { score: heard.score }) : "");
      applyScore(key, heard.score, null);
    } finally {
      setListening(false);
    }
  }

  async function grade(target: string, word?: CourseWord) {
    if (micBusy.current && finishActiveListen()) return;
    micBusy.current = true;
    setMicHint("");
    try {
      const heard = await scoreLevel1Reading(target, lesson?.id);
      if (!heard.ok) {
        setHeardLine(null);
        setMicHint(text(heard.reason === "denied" ? "Bật micro trong Cài đặt rồi thử lại." : "Chưa nghe rõ. Bạn nói lại nhé."));
        return;
      }
      setHeardLine(heard.transcript ? { transcript: heard.transcript, marks: heard.marks } : null);
      setMarks(null);
      points.awardReading(heard.score);
      setMicHint(heard.approximate ? text("Điểm ước lượng: {score}", { score: heard.score }) : text("{score} điểm", { score: heard.score }));
      if (heard.score <= 65 && word) rememberWrong(word, "");
    } catch {
      setMicHint(text("Chưa nghe rõ. Bạn nói lại nhé."));
    }
    finally {
      micBusy.current = false;
    }
  }

  function resetPracticeCard() {
    setPracticeTries(0);
    setPracticeScore(null);
    setPracticePercentile(null);
    setPracticeOpen(false);
    setPracticeNote("");
    setMarks(null);
  }

  function finishPractice(removed: boolean) {
    const items = loadPractice();
    setPractice(items);
    resetPracticeCard();
    const index = removed ? practiceCursor : practiceCursor + 1;
    if (index >= items.length) {
      setPhase("summary");
      setPracticeCursor(0);
      return;
    }
    setPracticeCursor(index);
  }

  function startPractice() {
    const items = loadPractice();
    setPractice(items);
    if (!items.length) return;
    setPracticeCursor(0);
    resetPracticeCard();
    setPhase("practice");
  }

  async function gradePractice(item: PracticeItem) {
    if (listening && finishActiveListen()) return;
    if (listening) return;
    primeAudio();
    stopSpeaking();
    setListening(true);
    try {
      const heard = await scoreLevel1Reading(item.hanzi, lesson?.id);
      if (!heard.ok) {
        setHeardLine(null);
        setPracticeNote(heard.reason === "denied" ? "Bật micro trong Cài đặt rồi thử lại." : "Chưa nghe rõ. Bạn nói lại nhé.");
        setPracticeOpen(heard.reason === "denied");
        return;
      }
      const result = { score: heard.score, marks: null as CharMark[] | null };
      const nextTries = practiceTries + 1;
      setPracticeTries(nextTries);
      setPracticeScore(result.score);
      setPracticePercentile(!heard.approximate && result.score >= 90 ? mockPercentile(result.score) : null);
      setMarks(result.marks);
      setHeardLine(heard.transcript ? { transcript: heard.transcript, marks: heard.marks } : null);
      points.markSpoken(item.id);
      points.awardReading(result.score);
      playCue(result.score >= 90 ? "jingle" : result.score >= 40 ? "ting" : "soft", progress.muted);
      if (result.score >= 40) {
        removePractice(item.id);
        setPracticeOpen(true);
      } else if (nextTries >= 3) setPracticeOpen(true);
    } finally {
      setListening(false);
    }
  }

  function skipReading() {
    if (intro) unlockLessonAudio();
    if (practicing && practiceItem) {
      if (practiceScore == null) {
        if (scoreV2Enabled(lesson?.id)) points.leaveUnscored(practiceItem.id);
        else points.skipMic();
      }
      finishPractice(false);
      return;
    }
    if (step.type !== "word" && step.type !== "example") return;
    const key = speakKey(step);
    if (!key) return;
    const prior = reads[key];
    const attempted = reviewing ? (prior?.reviewTries ?? 0) > 0 : (prior?.tries ?? 0) > 0;
    if (!attempted) {
      if (scoreV2Enabled(lesson?.id)) points.leaveUnscored(key);
      else points.skipMic();
    }
    const item = practiceOf(step);
    if (item) missPoint(item);
    setReads((current) => {
      const prev = current[key] ?? emptyRead();
      if (reviewing) return { ...current, [key]: { ...prev, reviewPassed: true } };
      return { ...current, [key]: { ...prev, passed: true } };
    });
    if (reviewing) advanceReview();
    else next();
  }

  function answerExercise(ok: boolean, answer: string, word?: CourseWord) {
    if (!(ok && answer === "")) points.award(ok);
    setSheet({ ok, answer });
    if (!ok) rememberWrong(word, answer);
  }

  return (
    <div className={`min-h-dvh bg-[#fff6ea] pb-28 ${intro ? "intro-large" : ""}`}>
      <header className="sticky top-0 z-20 flex items-center gap-2 bg-paper/95 px-3 pt-[max(0.6rem,env(safe-area-inset-top))] pb-2 backdrop-blur">
        <ExitButton href={`/bai/hoc/?id=${lesson.id}`} onClick={() => saveFlowRef.current()} />
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#f3e0d0]"><div className="h-full bg-cinnabar" style={{ width: `${practicing ? ((practiceCursor + 1) / practice.length) * 100 : reviewing && reviewItems.length ? ((reviewCursor + 1) / reviewItems.length) * 100 : ((cursor + 1) / order.length) * 100}%` }} /></div>
        {intro ? <SoundToggle /> : null}
        <ScoreHud />
        <button type="button" className="grid h-10 w-10 place-items-center rounded-full bg-white" aria-label={text("Tạm dừng")} onClick={() => setPaused(true)}><Pause className="h-4 w-4" /></button>
        <button type="button" className="grid h-10 w-10 place-items-center rounded-full bg-white" aria-pressed={saved} aria-label={text("Lưu từ")} onClick={() => currentWord && toggleStar(cardOf(currentWord, code))}><Star className={`h-4 w-4 ${saved ? "fill-gold text-gold-deep" : ""}`} /></button>
        <button type="button" className={`grid h-10 min-w-10 place-items-center rounded-full px-2 text-xs font-extrabold ${showMeaning ? "bg-ink text-white" : "bg-white"}`} aria-pressed={showMeaning} aria-label={showMeaning ? text("Ẩn nghĩa") : text("Hiện nghĩa")} onClick={() => setShowMeaning((value) => !value)}><PairLabel /></button>
        <button type="button" className={`grid h-10 w-10 place-items-center rounded-full text-xs font-extrabold ${showPinyin ? "bg-ink text-white" : "bg-white"}`} aria-pressed={showPinyin} aria-label={showPinyin ? text("Ẩn phiên âm") : text("Hiện phiên âm")} onClick={() => setShowPinyin((value) => !value)}>pī</button>
      </header>
      <div className="px-4 pt-3">
        {practicing ? <p className="mb-3 text-center text-lg font-extrabold text-cinnabar">{text("Luyện lại")}</p> : null}
        {reviewing && !practicing ? <p className="mb-3 text-center text-lg font-extrabold text-cinnabar">{text("Đọc lại")}</p> : null}
        {practicing && practiceItem ? (
          <div className="card relative px-4 py-6 text-center">
            {practiceScore != null && practiceScore >= 90 ? <Confetti burst={practiceTries} /> : null}
            <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-5xl">{practiceScore != null ? paint(practiceItem.hanzi, marks) : <DictInline text={practiceItem.hanzi} />}</p>
            {heardLine ? <HeardLine transcript={heardLine.transcript} marks={heardLine.marks} /> : null}
            <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-2 font-bold text-jade">{practiceItem.pinyin}</p>
            <p className="mt-1 text-soft">{practiceItem.vi}</p>
            <ModelButtons line={practiceItem.hanzi} listening={listening} onMic={() => void gradeSpeak()} />
            {listening ? <p className="mt-3 text-base font-extrabold text-cinnabar">{text(micOpening ? "Đang mở mic" : "Đang nghe...")}</p> : null}
            {practiceNote ? <p className="mt-3 text-sm font-bold text-cinnabar">{text(practiceNote)}</p> : null}
            {practiceScore != null ? <SpeakResult feedback={{ score: practiceScore, line: praise(practiceScore), bonus: false, percentile: practicePercentile, burst: practiceTries }} /> : null}
            <button type="button" className="mt-4 h-11 w-full rounded-full bg-white font-extrabold text-ink" onClick={skipReading}>{text("Bỏ qua")}</button>
          </div>
        ) : null}
        {!practicing && step.type === "word" ? <WordCard key={readKey ?? step.word.id} word={step.word} clips={VOCAB_CLIP_LESSONS.has(lesson.id)} showPinyin={showPinyin} showMeaning={showMeaning} marks={intro ? (feedback ? marks : null) : marks} note={micHint || blockNote(read) || note} heard={heardLine} thinWrite={intro} hideSlow={intro} holdAudio={flowAsk != null || (intro && bootFor !== id)} feedback={intro ? feedback : null} listening={intro && listening} onSpeak={(rate) => speakClip(step.word.hanzi, progress.muted, rate)} onMic={() => intro ? void gradeSpeak() : void grade(step.word.hanzi, step.word)} onSkip={intro ? skipReading : undefined} /> : null}
        {!practicing && step.type === "example" ? <ExampleCard key={readKey ?? step.line.id} word={step.word} line={step.line} lessonId={lesson.id} clips={VOCAB_CLIP_LESSONS.has(lesson.id)} showPinyin={showPinyin} showMeaning={showMeaning} hint={hint} onHint={setHint} onSpeak={(rate) => speakClip(step.line.hanzi, progress.muted, rate)} onMic={() => intro ? void gradeSpeak() : void grade(step.line.hanzi, step.word)} holdAudio={flowAsk != null || (intro && bootFor !== id)} scoreMode={intro} gated={intro} gate={intro ? feedback : null} gateMarks={intro && feedback ? marks : null} listening={intro && listening} blockNote={micHint || blockNote(read)} heard={heardLine} onSkip={intro ? skipReading : undefined} /> : null}
        {!practicing && step.type === "exercise" ? <ExerciseCard intro={intro} exercise={step.exercise} showPinyin={showPinyin} picked={picked} matched={matched} leftPick={leftPick} onPick={setPicked} onLeft={setLeftPick} onMatch={setMatched} onSpeak={() => speakClip(step.exercise.kind === "listen-picture" || step.exercise.kind === "picture" ? step.exercise.word.hanzi : step.exercise.kind === "reply" ? step.exercise.prompt : step.exercise.kind === "arrange" ? step.exercise.answer : "", progress.muted)} onAnswer={(ok, answer) => answerExercise(ok, answer, "word" in step.exercise ? step.exercise.word : undefined)} onContinue={next} locked={Boolean(sheet)} /> : null}
        {!practicing && step.type === "summary" ? (
          <div className="card px-4 py-6 text-center">
            <p className="text-lg font-extrabold">{text("Từ còn yếu")}</p>
            {weak.length ? <ul className="mt-3 space-y-2 text-left">{weak.map((item) => <li key={item} className="rounded-2xl bg-white px-3 py-2 font-bold">{intro ? <DictSentence text={item} className="hanzi text-2xl" /> : item}</li>)}</ul> : <p className="mt-3 text-sm text-soft">{text("Xong bài")}</p>}
            {intro ? <p className="mt-3 text-2xl font-extrabold">{text("Điểm: {n}", { n: lessonScore })}</p> : null}
            <ScoreSummary />
            {intro && practice.length > 0 ? (
              <div className="mt-4 text-left">
                <p className="text-center text-lg font-extrabold">{text("Cần luyện lại")}</p>
                <ul className="mt-3 space-y-2">
                  {practice.map((item) => (
                    <li key={item.id} className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-2xl leading-snug"><DictInline text={item.hanzi} /></p>
                        <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin text-sm font-bold text-jade">{item.pinyin}</p>
                        <p className="text-sm text-soft">{item.vi}</p>
                      </div>
                      <button type="button" aria-label={text("Nghe")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#fff1e4]" onClick={() => speakClip(item.hanzi, progress.muted)}><Volume2 className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ul>
                <button type="button" className="mt-3 h-12 w-full rounded-full bg-ink font-extrabold text-white" onClick={startPractice}>{text("Luyện lại các câu này")}</button>
              </div>
            ) : null}
            <Link href={`/bai/hoc/?id=${lesson.id}`} className="mt-4 inline-flex h-12 items-center rounded-full bg-cinnabar px-5 font-extrabold text-white" onClick={() => { if (intro) { clearIntroRun(); clearPractice(); } }}>{text("Về bài học")}</Link>
          </div>
        ) : null}
        {practicing ? <button type="button" disabled={!practiceOpen} className={`mt-4 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white ${practiceOpen ? "" : "opacity-40"}`} onClick={() => finishPractice(practiceScore != null && practiceScore >= 40)}>{text("Tiếp tục")}</button> : null}
        {!practicing && step.type !== "exercise" && step.type !== "summary" ? <button type="button" disabled={continueLocked} className={`mt-4 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white ${continueLocked ? "opacity-40" : ""}`} onClick={reviewing ? advanceReview : next}>{text("Tiếp tục")}</button> : null}
        <PointHint show={pointHint.show} />
      </div>
      {sheet ? (
        <div className={`fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 text-white ${sheet.ok ? "bg-jade" : "bg-cinnabar"}`}>
          <p className="text-lg font-extrabold">{sheet.ok ? text("Trả lời đúng") : text("Đáp án đúng là:")}</p>
          {sheet.ok ? null : (intro && /[\u3400-\u9fff]/.test(sheet.answer) ? <DictSentence text={sheet.answer} className="hanzi mt-1 text-2xl text-white" /> : <p className="mt-1 text-xl font-extrabold">{sheet.answer}</p>)}
          <button type="button" className="mt-3 h-12 w-full rounded-full bg-white font-extrabold text-ink" onClick={next}>{text("Tiếp tục")}</button>
        </div>
      ) : null}
      {flowAsk && lesson ? (
        <EntryChoiceDialog
          kind={flowAsk.kind}
          hint={flowAsk.saved ? text("Bạn đang học tới câu {x}/{y}", { x: flowAsk.saved.cursor + 1, y: Math.max(flowAsk.saved.queue.length, steps.length, flowAsk.saved.cursor + 1) }) : undefined}
          backHref={`/bai/hoc/?id=${lesson.id}`}
          onContinue={() => {
            const saved = flowAsk.saved;
            if (saved) {
              setCursor(saved.cursor);
              setQueue(saved.queue);
              setSheet(saved.sheet);
              setPicked(saved.picked);
              setMatched(saved.matched);
              setLeftPick(saved.leftPick);
              setNote(saved.note);
              setWeak(saved.weak);
              setHint(saved.hint);
              setReads(saved.reads ?? {});
              setPhase(saved.phase ?? "learn");
              setReviewCursor(saved.reviewCursor ?? 0);
              setPracticeCursor(saved.practiceCursor ?? 0);
              setRewarded(saved.rewarded ?? false);
            }
            setFlowAsk(null);
          }}
          onRestart={() => {
            if (id) clearLessonRun(id);
            clearIntroRun();
            clearPractice();
            setPractice([]);
            setCursor(0);
            setQueue([]);
            setSheet(null);
            setPicked(null);
            setMatched([]);
            setLeftPick(null);
            setNote("");
            setWeak([]);
            setHint("");
            setReads({});
            setPhase("learn");
            setReviewCursor(0);
            setPracticeCursor(0);
            setFlowAsk(null);
          }}
        />
      ) : null}
      {paused ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/75 px-6">
          <div className="flex w-full max-w-xs flex-col gap-3">
            <button type="button" className="flex h-14 items-center justify-center gap-2 rounded-full bg-white px-5 font-extrabold" onClick={() => setPaused(false)}><Play className="h-4 w-4" />{text("Học tiếp")}</button>
            <Link href={`/bai/hoc/?id=${lesson.id}`} className="grid h-14 w-full place-items-center rounded-full border-2 border-white bg-ink font-extrabold text-white" onClick={() => saveFlowRef.current()}>{text("Thoát")}</Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

type SpeakFeedback = { score: number; line: string; bonus: boolean; percentile: number | null; burst: number };

function Confetti({ burst }: { burst: number }) {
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

function SpeakResult({ feedback }: { feedback: SpeakFeedback }) {
  const text = useText();
  return (
    <div className="mt-3">
      <p className="text-lg font-extrabold">{text("{score} điểm", { score: feedback.score })}</p>
      <p className={`text-base font-extrabold ${feedback.score < 40 ? "text-cinnabar" : "text-jade"}`}>{text(feedback.line)}</p>
      {feedback.score >= 90 && feedback.percentile != null ? <p className="mt-1 text-sm font-bold text-soft">{text("Bạn phát âm chuẩn hơn {n}% người chơi khác", { n: feedback.percentile })}</p> : null}
    </div>
  );
}

export function useModelAudio(line: string | null, clips = false, hold = false) {
  const { progress } = useLearning();
  const [ready, setReady] = useState(line == null);
  const [hint, setHint] = useState(false);
  const cancelRef = useRef<(() => void) | null>(null);
  const mutedRef = useRef(progress.muted);
  mutedRef.current = progress.muted;

  useEffect(() => {
    cancelRef.current?.();
    cancelRef.current = null;
    if (!line) {
      setReady(true);
      setHint(false);
      return;
    }
    // Held while the "Học tiếp / Học lại từ đầu" question is open; reads as soon as it closes.
    if (hold) {
      setReady(true);
      setHint(false);
      return;
    }
    if (mutedRef.current) {
      setReady(true);
      setHint(false);
      return;
    }
    setReady(false);
    setHint(false);
    const start = clips ? playVocabModel : playModel;
    cancelRef.current = start(line, {
      defer: true,
      onEnd: () => {
        setReady(true);
        setHint(false);
      },
      onBlocked: () => {
        setReady(false);
        setHint(true);
      },
    });
    return () => {
      cancelRef.current?.();
      cancelRef.current = null;
    };
  }, [line, clips, hold]);

  function replay(rate = 0.86) {
    cancelRef.current?.();
    cancelRef.current = null;
    if (!line) return;
    if (mutedRef.current) {
      speakClip(line, true, rate);
      setReady(true);
      setHint(false);
      return;
    }
    setReady(false);
    setHint(false);
    const start = clips ? playVocabModel : playModel;
    cancelRef.current = start(line, {
      rate,
      onEnd: () => {
        setReady(true);
        setHint(false);
      },
      onBlocked: () => {
        setReady(false);
        setHint(true);
      },
    });
  }

  return { ready, hint, replay };
}

export function ModelButtons({ line, listening, onMic, slow, extra, clips = false, hold = false }: { line: string; listening: boolean; onMic: () => void; slow?: boolean; extra?: ReactNode; clips?: boolean; hold?: boolean }) {
  const text = useText();
  const audio = useModelAudio(line, clips, hold);
  return (
    <>
      <div className="mt-4 flex items-center justify-center gap-3">
        <IconButton label={text("Nghe")} tone={`h-14 w-14 bg-white ${audio.hint ? "animate-pulse ring-4 ring-[#f5a623]" : ""}`} onClick={() => audio.replay(0.86)}><Volume2 className="h-7 w-7" /></IconButton>
        {slow ? <IconButton label={text("Nghe chậm")} tone="h-12 w-12 bg-[#f5a623] text-white" onClick={() => audio.replay(0.6)}><Turtle className="h-6 w-6" /></IconButton> : null}
        <IconButton label={text("Mic")} tone={`h-14 w-14 text-white ${!audio.ready ? "bg-jade opacity-40" : listening ? "animate-pulse bg-cinnabar" : "bg-jade"}`} mic disabled={!audio.ready} onClick={onMic}><Mic className="h-7 w-7" /></IconButton>
        {extra}
      </div>
      {audio.hint ? <button type="button" className="mt-3 h-11 w-full rounded-full bg-[#fff1e4] font-extrabold text-ink" onClick={() => audio.replay()}>{text("Chạm để nghe")}</button> : null}
    </>
  );
}

function WordCard({ word, showPinyin, showMeaning, marks, note, heard = null, thinWrite, hideSlow, feedback, listening, onSpeak, onMic, onSkip, clips = false, holdAudio = false }: { word: CourseWord; showPinyin: boolean; showMeaning: boolean; marks: CharMark[] | null; note: string; heard?: { transcript: string; marks: Array<"good" | "bad"> } | null; thinWrite: boolean; hideSlow: boolean; holdAudio?: boolean; feedback: SpeakFeedback | null; listening: boolean; onSpeak: (rate?: number) => void; onMic: () => void; onSkip?: () => void; clips?: boolean }) {
  const text = useText();
  const micOpening = useMicOpening();
  const code = word.hanzi.codePointAt(0)?.toString(16) ?? "";
  const writeHref = thinWrite ? `/viet/luyen/?c=${code}&net=mong` : `/viet/luyen/?c=${code}`;
  return (
    <div className="card relative px-4 py-6 text-center">
      {feedback && feedback.score >= 90 ? <Confetti burst={feedback.burst} /> : null}
      {word.image ? <Twemoji code={word.image} className="mx-auto h-24 w-24" /> : null}
      <p className="mt-2 text-xs font-extrabold text-[#c98412]">{text(word.pos)}</p>
      {hideSlow ? <button type="button" lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-1 text-5xl" {...(lookupGloss(word.hanzi) ? dictPress(lookupGloss(word.hanzi)!) : {})}>{paint(word.hanzi, marks)}</button> : <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-1 text-5xl">{paint(word.hanzi, marks)}</p>}
      {heard ? <HeardLine transcript={heard.transcript} marks={heard.marks} /> : null}
      {showPinyin ? <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-2 font-bold text-jade">{word.pinyin}</p> : null}
      {showMeaning ? <p className="mt-1 text-soft">{text(word.meaning)}</p> : null}
      {hideSlow ? (
        <ModelButtons line={word.hanzi} hold={holdAudio} clips={clips} listening={listening} onMic={onMic} extra={<Link href={writeHref} aria-label={text("Viết")} className="grid h-14 w-14 place-items-center rounded-full bg-white shadow-sm" onClick={() => { if (thinWrite) flushIntroScroll(); }}><PenLine className="h-7 w-7" /></Link>} />
      ) : (
        <div className="mt-4 flex justify-center gap-3">
          <button type="button" className="rounded-full bg-white px-3 py-2 text-sm font-extrabold" onClick={() => onSpeak(0.86)}>{text("Nghe")}</button>
          <button type="button" className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-2 text-sm font-extrabold" onClick={() => onSpeak(0.55)} aria-label={text("Nghe chậm")}><Turtle className="h-4 w-4" />{text("Rùa")}</button>
          <button type="button" data-mic-button="true" className="rounded-full bg-jade px-3 py-2 text-sm font-extrabold text-white" onClick={onMic}>{text("Mic")}</button>
          <Link href={writeHref} className="rounded-full bg-white px-3 py-2 text-sm font-extrabold">{text("Viết")}</Link>
        </div>
      )}
      {listening ? <p className="mt-3 text-base font-extrabold text-cinnabar">{text(micOpening ? "Đang mở mic" : "Đang nghe...")}</p> : null}
      {note ? <p data-mic-note className={`mt-3 text-sm leading-5 ${note === text("Chưa nghe rõ. Bạn nói lại nhé.") || note === text("Bật micro trong Cài đặt rồi thử lại.") ? "font-medium text-soft" : "font-bold text-cinnabar"}`}>{note}{note === text("Bật micro trong Cài đặt rồi thử lại.") ? <span className="mt-1 block text-xs">{text("Cài đặt > Safari > Micro")}</span> : null}</p> : null}
      {feedback ? <SpeakResult feedback={feedback} /> : null}
      {onSkip ? <button type="button" className="mt-4 h-11 w-full rounded-full bg-white font-extrabold text-ink" onClick={onSkip}>{text("Bỏ qua")}</button> : null}
    </div>
  );
}

function ExampleCard({ word, line, lessonId, showPinyin, showMeaning, hint, onHint, onSpeak, onMic, scoreMode, gated, gate, gateMarks, listening, blockNote: blocked, heard = null, onSkip, clips = false, holdAudio = false }: { word: CourseWord; line: CourseLine; holdAudio?: boolean; lessonId?: string; showPinyin: boolean; showMeaning: boolean; hint: string; onHint: (value: string) => void; onSpeak: (rate?: number) => void; onMic: () => void; scoreMode: boolean; gated: boolean; gate: SpeakFeedback | null; gateMarks: CharMark[] | null; listening: boolean; blockNote: string; heard?: { transcript: string; marks: Array<"good" | "bad"> } | null; onSkip?: () => void; clips?: boolean }) {
  const text = useText();
  const micOpening = useMicOpening();
  const points = useLessonScore();
  const [marks, setMarks] = useState<CharMark[] | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [localHeard, setLocalHeard] = useState<{ transcript: string; marks: Array<"good" | "bad"> } | null>(null);
  useEffect(() => {
    setMarks(null);
    setScore(null);
  }, [line.id]);

  async function gradeSentence() {
    // v33: tapping the mic again while it listens scores what was heard right away.
    if (busy && finishActiveListen()) return;
    setBusy(true);
    try {
      const heard = await scoreLevel1Reading(line.hanzi, lessonId);
      if (!heard.ok) {
        setMarks(null);
        setScore(null);
        setLocalHeard(null);
        return;
      }
      setMarks(null);
      setScore(heard.score);
      setLocalHeard(heard.transcript ? { transcript: heard.transcript, marks: heard.marks } : null);
      points.awardReading(heard.score);
    } catch {
      setMarks(null);
      setScore(null);
    } finally {
      setBusy(false);
    }
  }

  const shownScore = gated ? null : score;
  const shownMarks = gated ? (gate ? gateMarks : null) : marks;
  const picture = line.image || word.image;
  return (
    <div className="card relative px-4 py-6 text-center">
      {gate && gate.score >= 90 ? <Confetti burst={gate.burst} /> : null}
      {picture ? <Twemoji code={picture} className="mx-auto h-16 w-16" /> : null}
      <SentenceLine word={word} line={line} marks={scoreMode ? shownMarks : null} onHint={onHint} tapWords={scoreMode} />
      {localHeard || heard ? <HeardLine transcript={(localHeard ?? heard)!.transcript} marks={(localHeard ?? heard)!.marks} /> : null}
      {showPinyin ? <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-2 text-sm font-bold text-jade">{line.pinyin}</p> : null}
      {showMeaning ? <p className="mt-1 text-soft">{text(line.meaning)}</p> : null}
      {hint ? <p className="mt-2 text-xs font-bold text-[#c98412]">{hint}</p> : null}
      {listening ? <p className="mt-3 text-base font-extrabold text-cinnabar">{text(micOpening ? "Đang mở mic" : "Đang nghe...")}</p> : null}
      {blocked ? <p data-mic-note className={`mt-3 text-sm leading-5 ${blocked === "Chưa nghe rõ. Bạn nói lại nhé." || blocked === text("Chưa nghe rõ. Bạn nói lại nhé.") || blocked === "Bật micro trong Cài đặt rồi thử lại." || blocked === text("Bật micro trong Cài đặt rồi thử lại.") ? "font-medium text-soft" : "font-bold text-cinnabar"}`}>{text(blocked)}{blocked === "Bật micro trong Cài đặt rồi thử lại." || blocked === text("Bật micro trong Cài đặt rồi thử lại.") ? <span className="mt-1 block text-xs">{text("Cài đặt > Safari > Micro")}</span> : null}</p> : null}
      {gated ? (gate ? <SpeakResult feedback={gate} /> : null) : scoreMode && shownScore != null ? <p className="mt-3 text-lg font-extrabold">{text("{score} điểm", { score: shownScore })}</p> : null}
      {gated ? <ModelButtons line={line.hanzi} hold={holdAudio} clips={clips} listening={listening || busy} onMic={onMic} slow={hanCount(line.hanzi) > 5} /> : <div className="mt-4 flex items-center justify-center gap-3">
        {scoreMode ? (
          <>
            <IconButton label={text("Nghe")} tone="h-14 w-14 bg-white" onClick={() => onSpeak(0.86)}><Volume2 className="h-7 w-7" /></IconButton>
            {hanCount(line.hanzi) > 5 ? <IconButton label={text("Nghe chậm")} tone="h-12 w-12 bg-[#f5a623] text-white" onClick={() => onSpeak(0.6)}><Turtle className="h-6 w-6" /></IconButton> : null}
            <IconButton label={text("Mic")} tone={`h-14 w-14 text-white ${listening ? "animate-pulse bg-cinnabar" : "bg-jade"}`} mic onClick={() => void gradeSentence()}><Mic className="h-7 w-7" /></IconButton>
          </>
        ) : (
          <>
            <button type="button" className="rounded-full bg-white px-3 py-2 text-sm font-extrabold" onClick={() => onSpeak(0.86)}>{text("Nghe")}</button>
            <button type="button" className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-2 text-sm font-extrabold" onClick={() => onSpeak(0.55)}><Turtle className="h-4 w-4" />{text("Rùa")}</button>
            <button type="button" data-mic-button="true" className="rounded-full bg-jade px-3 py-2 text-sm font-extrabold text-white" disabled={busy} onClick={onMic}>{text("Mic")}</button>
          </>
        )}
        {scoreMode && !gated && shownScore != null ? <button type="button" className="rounded-full bg-white px-3 py-2 text-sm font-extrabold" onClick={() => void gradeSentence()}>{text("Thử lại")}</button> : null}
      </div>}
      {onSkip ? <button type="button" className="mt-4 h-11 w-full rounded-full bg-white font-extrabold text-ink" onClick={onSkip}>{text("Bỏ qua")}</button> : null}
    </div>
  );
}

function SentenceLine({ word, line, marks, onHint, tapWords }: { word: CourseWord; line: CourseLine; marks: CharMark[] | null; onHint: (value: string) => void; tapWords: boolean }) {
  const text = useText();
  const picked = useWordPopup();
  if (marks) {
    let hanIndex = 0;
    return (
      <>
        <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-3 text-2xl leading-9">
          {segmentIntro(line.hanzi).map((part, index) => {
            const chars = [...part.text].map((char) => {
              if (!/[\u3400-\u9fff]/.test(char)) return <span key={char}>{char}</span>;
              const mark = marks[hanIndex] ?? "unknown";
              hanIndex += 1;
              const color = mark === "good" ? "text-jade" : mark === "bad" ? "text-cinnabar" : "";
              return <span key={`${char}-${hanIndex}`} className={color}>{char}</span>;
            });
            if (!part.gloss) return <span key={index}>{chars}</span>;
            return <button key={index} type="button" className={dictTone(part.text, word.hanzi)} {...dictPress(part.gloss)}>{chars}</button>;
          })}
        </p>
      </>
    );
  }
  if (!tapWords) {
    return <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-3 text-2xl leading-9">{highlight(line.hanzi, word.hanzi, line.recycle ?? [], (code) => onHint(text("Từ đã học · bài {code}", { code })))}</p>;
  }
  return (
    <>
      <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-3 text-2xl leading-9">
        {segmentIntro(line.hanzi).map((part, index) => part.gloss ? (
          <button key={`${part.text}-${index}`} type="button" className={`${dictTone(part.text, word.hanzi)} ${picked?.hanzi === part.text ? "bg-[#ffd7a8]" : ""}`} {...dictPress(part.gloss)}>{part.text}</button>
        ) : <span key={`${part.text}-${index}`}>{part.text}</span>)}
      </p>
    </>
  );
}

let wordPopup: (IntroGloss & { anchorTop?: number; anchorBottom?: number; anchorLeft?: number; sentenceTop?: number; sentenceBottom?: number }) | null = null;
const wordPopupListeners = new Set<() => void>();

function emitWordPopup() {
  wordPopupListeners.forEach((listener) => listener());
}

// v2 section 1: the word sheet tells the story screen it opened/closed (sheet-bus) and closes on Android back.
let wordPopupDismiss: (() => void) | null = null;

function wordPopupOpened() {
  wordPopupDismiss = pushBackLayer(() => {
    wordPopupDismiss = null;
    if (!wordPopup) return;
    wordPopup = null;
    sheetClosed();
    emitWordPopup();
  });
  sheetOpened();
}

function wordPopupClosed() {
  const dismiss = wordPopupDismiss;
  wordPopupDismiss = null;
  dismiss?.();
  sheetClosed();
}

export function openWordPopup(gloss: IntroGloss, source?: HTMLElement | null) {
  const wasOpen = Boolean(wordPopup);
  if (wordPopup?.hanzi === gloss.hanzi) {
    wordPopup = null;
    wordPopupClosed();
  } else {
    const rect = source?.getBoundingClientRect();
    const sentence = source?.closest("p")?.getBoundingClientRect();
    wordPopup = {
      ...gloss,
      anchorTop: rect?.top,
      anchorBottom: rect?.bottom,
      anchorLeft: rect?.left,
      sentenceTop: sentence?.top ?? rect?.top,
      sentenceBottom: sentence?.bottom ?? rect?.bottom,
    };
    if (!wasOpen) wordPopupOpened();
  }
  emitWordPopup();
}

function closeWordPopup() {
  if (!wordPopup) return;
  wordPopup = null;
  wordPopupClosed();
  emitWordPopup();
}

function useWordPopup() {
  return useSyncExternalStore(
    (listener) => {
      wordPopupListeners.add(listener);
      return () => wordPopupListeners.delete(listener);
    },
    () => wordPopup,
    () => null,
  );
}

let chipGlossId: string | null = null;
const chipGlossListeners = new Set<() => void>();

function emitChipGloss() {
  chipGlossListeners.forEach((listener) => listener());
}

function toggleChipGloss(id: string) {
  chipGlossId = chipGlossId === id ? null : id;
  emitChipGloss();
}

function hideChipGloss() {
  if (!chipGlossId) return;
  chipGlossId = null;
  emitChipGloss();
}

function useChipGloss() {
  return useSyncExternalStore(
    (listener) => {
      chipGlossListeners.add(listener);
      return () => chipGlossListeners.delete(listener);
    },
    () => chipGlossId,
    () => null,
  );
}

export function WordPopupHost() {
  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Element)) {
        hideChipGloss();
        return;
      }
      const owner = target.closest("[data-chip-gloss]");
      if (owner?.getAttribute("data-chip-gloss") === chipGlossId) return;
      hideChipGloss();
    }
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, []);
  const gloss = useWordPopup();
  if (!gloss) return null;
  return <WordPopup gloss={gloss} onClose={closeWordPopup} />;
}

function WordPopup({ gloss, onClose }: { gloss: IntroGloss & { anchorTop?: number; anchorBottom?: number; anchorLeft?: number; sentenceTop?: number; sentenceBottom?: number }; onClose: () => void }) {
  const text = useText();
  const stars = useStars();
  const panel = useRef<HTMLDivElement>(null);
  const lessonId = useQueryParam("id");
  const level1 = Boolean(lessonId?.startsWith("l1-") || lessonId?.startsWith("l2-"));
  const saved = stars.some((item) => item.hanzi === gloss.hanzi && item.code === "Mở đầu");
  const view = typeof window === "undefined" ? null : window.visualViewport;
  const anchored = level1 && gloss.anchorTop != null && gloss.anchorBottom != null && gloss.anchorLeft != null;
  const placed = anchored ? placeLevel1Popover({
    wordTop: gloss.anchorTop ?? 0,
    wordBottom: gloss.anchorBottom ?? 0,
    wordLeft: gloss.anchorLeft ?? 8,
    sentenceTop: gloss.sentenceTop ?? gloss.anchorTop ?? 0,
    sentenceBottom: gloss.sentenceBottom ?? gloss.anchorBottom ?? 0,
    viewportWidth: view?.width ?? window.innerWidth,
    viewportHeight: view?.height ?? window.innerHeight,
    layoutHeight: window.innerHeight,
    offsetTop: view?.offsetTop ?? 0,
    safeTop: 12,
    safeBottom: 16,
  }) : null;
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    function onPointerDown(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Node && panel.current?.contains(target)) return;
      if (target instanceof Element && target.closest("[data-dict-word]")) return;
      onClose();
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [onClose]);
  return (
    <div ref={panel} role="dialog" aria-label={gloss.hanzi} data-popover-top={placed?.top} className={`dict-popup rounded-3xl bg-ink px-4 py-4 text-left text-white shadow-xl ${placed ? "dict-popup-anchored" : ""}`} style={placed ? { top: placed.top + (view?.offsetTop ?? 0), left: placed.left, maxHeight: placed.maxHeight } : undefined}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin text-sm font-bold text-jade">{gloss.pinyin}</p>
          <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-1 text-3xl">{gloss.hanzi}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" aria-label={text("Nghe")} className="grid h-12 w-12 place-items-center rounded-full bg-white text-ink" onClick={() => playWordAudio(gloss.hanzi)}>
            <Volume2 className="h-6 w-6" />
          </button>
          <button type="button" aria-label={text("Đóng")} className="grid h-12 w-12 place-items-center rounded-full bg-white text-ink" onClick={onClose}>
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>
      <p className="mt-1 text-base">{text({ vi: gloss.vi, th: gloss.th })}</p>
      <div className="mt-3 flex shrink-0 items-center justify-between gap-2">
        <button type="button" className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-2 text-sm font-extrabold" onClick={() => toggleStar({ id: `intro-${gloss.hanzi}`, hanzi: gloss.hanzi, pinyin: gloss.pinyin, vi: gloss.vi, th: gloss.th, pos: gloss.pos, code: "Mở đầu" })}>
          <Star className={`h-4 w-4 ${saved ? "fill-gold text-gold" : ""}`} />{text("Lưu từ")}
        </button>
        <button type="button" data-breakdown className="rounded-full bg-white px-3 py-2 text-sm font-extrabold text-ink" onClick={() => {
          // Open Breakdown first, then close the word sheet: the story stays paused until the last sheet closes.
          openBreakdownSheet(gloss.hanzi);
          onClose();
        }}>{text("Phân tích")}</button>
      </div>
    </div>
  );
}

export function DictInline({ text, focus }: { text: string; focus?: string }) {
  return (
    <>
      {segmentIntro(text).map((part, index) => part.gloss ? (
        <button key={`${part.text}-${index}`} type="button" className={dictTone(part.text, focus)} {...dictPress(part.gloss)}>{part.text}</button>
      ) : <span key={`${part.text}-${index}`}>{part.text}</span>)}
    </>
  );
}

export function DictSentence({ text, className }: { text: string; className?: string }) {
  return (
    <p lang="zh-Hans" translate="no" data-no-translate className={className}>
      <DictInline text={text} />
    </p>
  );
}

export function usePointHint() {
  const [show, setShow] = useState(false);
  const timer = useRef(0);
  function flash() {
    setShow(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShow(false), 1400);
  }
  return { show, flash };
}

export function PointHint({ show }: { show: boolean }) {
  const text = useText();
  if (!show) return null;
  return <div className="toast-pop pointer-events-none fixed bottom-28 left-1/2 z-40 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm font-extrabold text-gold">{text("-1 điểm")}</div>;
}

export function SoundToggle() {
  const text = useText();
  const { progress, setMuted } = useLearning();
  return (
    <button type="button" className="grid h-10 w-10 place-items-center rounded-full bg-white" aria-pressed={!progress.muted} aria-label={progress.muted ? text("Bật âm thanh") : text("Tắt âm thanh")} onClick={() => { primeAudio(); setMuted(!progress.muted); }}>
      {progress.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
    </button>
  );
}

function IconButton({ label, onClick, disabled, tone = "bg-white", mic = false, children }: { label: string; onClick: () => void; disabled?: boolean; tone?: string; mic?: boolean; children: ReactNode }) {
  return <button type="button" data-mic-button={mic ? "true" : undefined} aria-label={label} disabled={disabled} className={`grid place-items-center rounded-full shadow-sm ${tone}`} onClick={onClick}>{children}</button>;
}

function HanziButton({ hanzi, className }: { hanzi: string; className: string }) {
  const entry = lookupGloss(hanzi);
  if (!entry) return <p lang="zh-Hans" translate="no" data-no-translate className={className}>{hanzi}</p>;
  return <button type="button" lang="zh-Hans" translate="no" data-no-translate className={className} {...dictPress(entry)}>{hanzi}</button>;
}

function PressWord({ hanzi, className, disabled, onTap, children }: { hanzi: string; className?: string; disabled?: boolean; onTap: () => void; children: ReactNode }) {
  const text = useText();
  const { progress } = useLearning();
  const held = useRef(false);
  const timer = useRef(0);
  const entry = lookupIntro(hanzi);
  const chip = typeof children === "string" && entry != null;
  const glossKey = hanzi;
  const shown = useChipGloss() === glossKey && entry != null;
  const onJade = className?.includes("bg-jade");
  function open() {
    if (entry) openWordPopup(entry);
  }
  function reveal() {
    toggleChipGloss(glossKey);
  }
  const press = {
    disabled,
    onClick: () => {
      if (held.current) {
        held.current = false;
        return;
      }
      if (chip) reveal();
      onTap();
    },
    onPointerDown: () => {
      held.current = false;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        held.current = true;
        open();
      }, 400);
    },
    onPointerUp: () => window.clearTimeout(timer.current),
    onPointerLeave: () => window.clearTimeout(timer.current),
    onContextMenu: (event: { preventDefault: () => void }) => {
      event.preventDefault();
      held.current = true;
      open();
    },
  };
  if (!chip || !entry) {
    return (
      <>
        <button type="button" className={className} {...press}>{children}</button>
      </>
    );
  }
  const pill = className?.includes("rounded-full");
  return (
    <>
      <div className={`relative ${pill ? "inline-block" : "w-full"} ${className ?? ""}`}>
        <button type="button" data-chip-gloss={glossKey} className="block w-full pr-7 text-inherit" {...press}>
          <span lang="zh-Hans" translate="no" data-no-translate className="hanzi block text-center">{children}</span>
          {shown ? (
            <span className="mt-1 block text-center">
              <span translate="no" data-no-translate lang="zh-Latn-pinyin" className={`pinyin block text-sm font-bold leading-tight ${onJade ? "text-white" : "text-jade"}`}>{entry.pinyin}</span>
              <span className={`block text-sm font-semibold leading-tight ${onJade ? "text-white" : ""}`}>{text({ vi: entry.vi, th: entry.th })}</span>
            </span>
          ) : null}
        </button>
        <button
          type="button"
          aria-label={`${text("Nghe")} ${hanzi}`}
          className={`absolute right-1 top-1 z-10 grid h-7 w-7 place-items-center rounded-full ${onJade ? "bg-white/25 text-white" : "bg-[#fff1e4] text-ink"}`}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            speakClip(entry.hanzi, progress.muted);
          }}
        >
          <Volume2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </>
  );
}

export function dictTone(text: string, focus?: string) {
  const known = lookupIntro(text);
  const mine = Boolean(focus && text === focus);
  return ["dict-hit rounded px-0.5", known ? "" : "dict-lg font-extrabold", mine ? "text-[#e07a00]" : "underline decoration-dotted underline-offset-4"].filter(Boolean).join(" ");
}

export function dictPress(gloss: IntroGloss) {
  const hold = holdOpen(() => openWordPopup(gloss));
  return {
    ...hold,
    "data-dict-word": gloss.hanzi,
    onClick: (event: { stopPropagation: () => void; currentTarget: EventTarget | null }) => {
      event.stopPropagation();
      openWordPopup(gloss, event.currentTarget instanceof HTMLElement ? event.currentTarget : null);
    },
  };
}

function holdOpen(open: () => void) {
  let timer = 0;
  return {
    onClick: open,
    onContextMenu: (event: { preventDefault: () => void }) => {
      event.preventDefault();
      open();
    },
    onTouchStart: () => {
      timer = window.setTimeout(open, 450);
    },
    onTouchEnd: () => window.clearTimeout(timer),
    onTouchMove: () => window.clearTimeout(timer),
  };
}

function highlight(sentence: string, focus: string, recycle: RecycleTag[], onHint: (code: string) => void) {
  const keys = [...recycle.map((item) => ({ ...item, kind: "old" as const })), { hanzi: focus, code: "", kind: "new" as const }].sort((a, b) => b.hanzi.length - a.hanzi.length);
  const nodes = [];
  let index = 0;
  let key = 0;
  while (index < sentence.length) {
    const hit = keys.find((item) => item.hanzi && sentence.startsWith(item.hanzi, index));
    if (!hit) {
      nodes.push(<span key={key}>{sentence[index]}</span>);
      index += 1;
      key += 1;
      continue;
    }
    if (hit.kind === "new") nodes.push(<span key={key} className="text-[#e07a00]">{hit.hanzi}</span>);
    else nodes.push(<button key={key} type="button" className="underline decoration-dotted underline-offset-4" onClick={() => onHint(hit.code)}>{hit.hanzi}</button>);
    index += hit.hanzi.length;
    key += 1;
  }
  return nodes;
}

function paint(text: string, marks: CharMark[] | null) {
  if (!marks) return text;
  let index = 0;
  return [...text].map((char, key) => {
    if (!/[\u3400-\u9fff]/.test(char)) return <span key={key}>{char}</span>;
    const mark = marks[index] ?? "unknown";
    index += 1;
    const color = mark === "good" ? "text-jade" : mark === "bad" ? "text-cinnabar" : "";
    return <span key={key} className={color}>{char}</span>;
  });
}

function ExerciseCard(props: {
  intro: boolean;
  exercise: Exercise;
  showPinyin: boolean;
  picked: string | null;
  matched: string[];
  leftPick: string | null;
  onPick: (value: string) => void;
  onLeft: (value: string | null) => void;
  onMatch: (value: string[]) => void;
  onSpeak: () => void;
  onAnswer: (ok: boolean, answer: string) => void;
  onContinue: () => void;
  locked: boolean;
}) {
  const text = useText();
  const points = useLessonScore();
  const { exercise } = props;
  if (exercise.kind === "meaning") {
    if (props.intro) {
      return (
        <IntroChoice
          drillId={exercise.id}
          title={text("Chọn nghĩa")}
          prompt={<HanziButton hanzi={exercise.word.hanzi} className="hanzi mt-2 text-5xl" />}
          options={exercise.options.map((option) => ({ id: option.vi, label: text(option) }))}
          correctId={exercise.word.meaning.vi}
          answer={{ hanzi: exercise.word.hanzi, pinyin: exercise.word.pinyin, vi: exercise.word.meaning.vi }}
          onContinue={props.onContinue}
        />
      );
    }
    return (
      <div className="card px-4 py-6 text-center">
        <p className="text-xs font-extrabold text-[#c98412]">{text("Chọn nghĩa")}</p>
        <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-2 text-5xl">{exercise.word.hanzi}</p>
        {props.showPinyin ? <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-1 font-bold text-jade">{exercise.word.pinyin}</p> : null}
        <div className="mt-4 grid gap-2">
          {exercise.options.map((option) => <button key={option.vi} type="button" className="rounded-2xl bg-white py-3 font-extrabold" disabled={props.locked} onClick={() => props.onAnswer(option.vi === exercise.word.meaning.vi, text(exercise.word.meaning))}>{text(option)}</button>)}
        </div>
      </div>
    );
  }
  if ((exercise.kind === "picture" || exercise.kind === "listen-picture") && props.intro) {
    return (
      <IntroChoice
        drillId={exercise.id}
        title={text("Chọn tranh")}
        prompt={exercise.kind === "picture" ? <HanziButton hanzi={exercise.word.hanzi} className="hanzi mt-2 text-4xl" /> : <button type="button" className="mx-auto mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-extrabold" onClick={props.onSpeak}><Volume2 className="h-5 w-5" />{text("Nghe")}</button>}
        options={exercise.options.map((option) => ({ id: option.id, label: option.image ? <Twemoji code={option.image} className="mx-auto h-10 w-10" /> : option.hanzi, hanzi: option.hanzi }))}
        correctId={exercise.word.id}
        answer={{ hanzi: exercise.word.hanzi, pinyin: exercise.word.pinyin, vi: exercise.word.meaning.vi }}
        onContinue={props.onContinue}
      />
    );
  }
  if (exercise.kind === "picture" || exercise.kind === "listen-picture") {
    return (
      <div className="card px-4 py-6 text-center">
        <p className="text-xs font-extrabold text-[#c98412]">{text("Chọn tranh")}</p>
        {exercise.kind === "picture" ? (props.intro ? <HanziButton hanzi={exercise.word.hanzi} className="hanzi mt-2 text-4xl" /> : <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-2 text-4xl">{exercise.word.hanzi}</p>) : null}
        {exercise.kind === "listen-picture" || exercise.withSpeaker ? (
          <button type="button" className="mx-auto mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-extrabold" onClick={props.onSpeak}><Volume2 className="h-5 w-5" />{text("Nghe")}</button>
        ) : null}
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {exercise.options.map((option) => props.intro ? (
            <PressWord key={option.id} hanzi={option.hanzi} className="rounded-2xl bg-white p-1.5" disabled={props.locked} onTap={() => props.onAnswer(option.id === exercise.word.id, exercise.word.hanzi)}>
              {option.image ? <Twemoji code={option.image} className="mx-auto h-10 w-10" /> : option.hanzi}
            </PressWord>
          ) : (
            <button key={option.id} type="button" className="rounded-2xl bg-white p-1.5" disabled={props.locked} onClick={() => props.onAnswer(option.id === exercise.word.id, exercise.word.hanzi)}>
              {option.image ? <Twemoji code={option.image} className="mx-auto h-10 w-10" /> : option.hanzi}
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (exercise.kind === "match" && props.intro) return <PictureMatch pairs={exercise.pairs} drillId={exercise.id} onContinue={props.onContinue} />;
  if (exercise.kind === "match") {
    const right = shuffle(exercise.pairs, "right");
    return (
      <div className="card px-3 py-2">
        <p className="text-center text-xs font-extrabold text-[#c98412]">{text("Ghép từ với hình")}</p>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <div className="grid gap-1.5">
            {exercise.pairs.map((word) => <button key={word.id} type="button" className={`rounded-2xl bg-white py-1.5 text-xl font-extrabold ${props.leftPick === word.id ? "ring-2 ring-cinnabar" : ""} ${props.matched.includes(word.id) ? "opacity-40" : ""}`} onClick={() => props.onLeft(word.id)}><span lang="zh-Hans" translate="no" data-no-translate >{word.hanzi}</span></button>)}
          </div>
          <div className="grid gap-1.5">
            {right.map((word) => (
              <button key={word.id} type="button" className="rounded-2xl bg-white p-1" onClick={() => {
                if (!props.leftPick) return;
                if (props.leftPick === word.id) {
                  points.award(true);
                  props.onMatch([...props.matched, word.id]);
                } else props.onAnswer(false, word.hanzi);
                props.onLeft(null);
                if (props.leftPick === word.id && props.matched.length + 1 === exercise.pairs.length) props.onAnswer(true, "");
              }}>{word.image ? <Twemoji code={word.image} className="mx-auto h-8 w-8" /> : <span lang="zh-Hans" translate="no" data-no-translate >{word.hanzi}</span>}</button>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (exercise.kind === "blank" && props.intro) {
    return <IntroBlank drillId={exercise.id} sentence={exercise.sentence} answer={exercise.answer} chips={exercise.chips} image={exercise.image} full={exercise.full ?? exercise.sentence.replace("____", exercise.answer)} pinyin={exercise.pinyin ?? ""} vi={exercise.vi ?? ""} th={exercise.th} promptVi={exercise.promptVi} promptTh={exercise.promptTh} onContinue={props.onContinue} />;
  }
  if (exercise.kind === "blank") {
    return (
      <div className="card px-4 py-6 text-center">
        <p className="text-xs font-extrabold text-[#c98412]">{text("Điền từ")}</p>
        {exercise.image ? <Twemoji code={exercise.image} className="mx-auto mt-2 h-16 w-16" /> : null}
        {props.intro ? <DictSentence text={exercise.sentence} className="hanzi mt-3 text-2xl" /> : <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-3 text-2xl">{exercise.sentence}</p>}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {exercise.chips.map((chip) => props.intro ? (
            <PressWord key={chip} hanzi={chip} className="rounded-2xl bg-white py-3 font-extrabold" disabled={props.locked} onTap={() => props.onAnswer(chip === exercise.answer, exercise.answer)}>{chip}</PressWord>
          ) : (
            <button key={chip} type="button" className="rounded-2xl bg-white py-3 font-extrabold" disabled={props.locked} onClick={() => props.onAnswer(chip === exercise.answer, exercise.answer)}><span lang="zh-Hans" translate="no" data-no-translate >{chip}</span></button>
          ))}
        </div>
      </div>
    );
  }
  if (exercise.kind === "pair-meanings") return <PairMeanings pairs={exercise.pairs} drillId={exercise.id} onContinue={props.onContinue} />;
  if (exercise.kind === "arrange") return <ArrangeExercise drillId={exercise.id} tokens={exercise.tokens} answer={exercise.answer} pinyin={exercise.pinyin} vi={exercise.vi} onContinue={props.onContinue} onSpeak={props.onSpeak} />;
  if (exercise.kind === "reply" && props.intro) {
    return (
      <IntroChoice
        drillId={exercise.id}
        title={text("Chọn câu trả lời")}
        prompt={<div><DictSentence text={exercise.prompt} className="hanzi mt-2 text-xl" />{exercise.promptVi ? <p className="mt-2 text-sm leading-snug text-soft">{text({ vi: exercise.promptVi, th: exercise.promptTh || exercise.promptVi })}</p> : null}</div>}
        options={exercise.options.map((option) => ({ id: option.hanzi, label: option.hanzi, hanzi: option.hanzi, vi: option.vi, th: option.th }))}
        correctId={exercise.answer}
        answer={{ hanzi: exercise.answer, pinyin: exercise.pinyin ?? "", vi: exercise.vi ?? "", th: exercise.th }}
        onContinue={props.onContinue}
      />
    );
  }
  if (exercise.kind !== "reply") return null;
  return (
    <div className="card px-4 py-6 text-center">
      <p className="text-xs font-extrabold text-[#c98412]">{text("Chọn câu trả lời")}</p>
      <button type="button" className="mt-2 text-sm font-extrabold" onClick={props.onSpeak}>{text("Nghe")}</button>
      <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-2 text-xl">{exercise.prompt}</p>
      <div className="mt-4 grid gap-2">
        {exercise.options.map((option) => <button key={option.hanzi} type="button" className="rounded-2xl bg-white px-3 py-3 text-sm font-extrabold" disabled={props.locked} onClick={() => props.onAnswer(option.hanzi === exercise.answer, exercise.answer)}>{option.hanzi}</button>)}
      </div>
    </div>
  );
}

function hanCount(sentence: string) {
  return [...sentence].filter((char) => /[\u3400-\u9fff]/.test(char)).length;
}

function ArrangeExercise({ drillId, tokens, answer, pinyin, vi, onContinue, onSpeak }: { drillId: string; tokens: string[]; answer: string; pinyin: string; vi: string; onContinue: () => void; onSpeak: () => void }) {
  const text = useText();
  const points = useLessonScore();
  const { progress } = useLearning();
  const [placed, setPlaced] = useIntroDrill<number[]>(`${drillId}:placed`, []);
  const [misses, setMisses] = useIntroDrill<number>(`${drillId}:misses`, 0);
  const [note, setNote] = useIntroDrill(`${drillId}:note`, "");
  const [correct, setCorrect] = useIntroDrill(`${drillId}:correct`, false);
  const [reveal, setReveal] = useIntroDrill(`${drillId}:reveal`, false);
  const pool = tokens.map((token, index) => ({ token, index })).filter((item) => !placed.includes(item.index));
  const spoken = `${answer}。`;
  const slow = hanCount(answer) > 5;
  return (
    <>
      <div className="card px-4 py-6 text-center">
        <p className="text-xs font-extrabold text-[#c98412]">{text("Nghe đoạn ghi âm, sắp xếp từ thành câu")}</p>
        <div className="mt-4 flex items-center justify-center gap-3">
          <button type="button" className="grid h-20 w-20 place-items-center rounded-full bg-[#f5a623] text-white shadow-md" aria-label={text("Nghe")} onClick={() => speakClip(spoken, progress.muted, 0.86)}>
            <Volume2 className="h-10 w-10" />
          </button>
          {slow ? (
            <button type="button" className="grid h-14 w-14 place-items-center rounded-full bg-[#f5a623] text-white shadow-md" aria-label={text("Nghe chậm")} onClick={() => speakClip(spoken, progress.muted, 0.6)}>
              <Turtle className="h-7 w-7" />
            </button>
          ) : null}
        </div>
        <p className="mt-4 text-lg font-bold">{vi}</p>
        <div className="mt-4 flex min-h-16 flex-wrap justify-center gap-2 rounded-2xl bg-white px-3 py-3">
          {placed.map((index) => <PressWord key={index} hanzi={tokens[index]} className="rounded-full bg-[#fff1e4] px-3 py-2 text-lg font-extrabold" onTap={() => setPlaced((current) => current.filter((item) => item !== index))}>{tokens[index]}</PressWord>)}
        </div>
        {note ? <p className="mt-2 text-base font-extrabold text-cinnabar">{note}</p> : null}
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {pool.map((item) => <PressWord key={item.index} hanzi={item.token} className="rounded-full bg-white px-4 py-2 text-lg font-extrabold" disabled={correct || reveal} onTap={() => setPlaced((current) => [...current, item.index])}>{item.token}</PressWord>)}
        </div>
        {correct ? (
          <div className="mt-4 rounded-2xl bg-white px-3 py-3">
            <DictSentence text={spoken} className="hanzi text-2xl" />
            <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-1 font-bold text-jade">{pinyin}</p>
            <p className="text-base">{vi}</p>
            <button type="button" className="mx-auto mt-2 inline-flex items-center gap-2 rounded-full bg-[#fff1e4] px-4 py-2 font-extrabold" onClick={onSpeak}><Volume2 className="h-5 w-5" />{text("Nghe")}</button>
          </div>
        ) : null}
        {correct ? <button type="button" className="mt-4 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white" onClick={onContinue}>{text("Tiếp tục")}</button> : (
          <button type="button" className="mt-4 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white" disabled={placed.length === 0} onClick={() => {
            const got = placed.map((index) => tokens[index]).join("");
            if (got === answer) {
              points.award(true);
              setCorrect(true);
              setNote("");
              playCue("ting", progress.muted);
              return;
            }
            points.award(false);
            const nextMiss = misses + 1;
            setMisses(nextMiss);
            setPlaced([]);
            playCue("soft", progress.muted);
            if (nextMiss >= 2) {
              setReveal(true);
              setNote("");
            } else setNote(text("Sai"));
          }}>{text("Kiểm tra")}</button>
        )}
      </div>
      {reveal ? (
        <div className="fixed inset-x-0 bottom-0 z-40 bg-cinnabar px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 text-white">
          <p className="text-lg font-extrabold">{text("Đáp án đúng là:")}</p>
          <DictSentence text={spoken} className="hanzi mt-1 text-2xl text-white" />
          <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-1 font-bold">{pinyin}</p>
          <p>{vi}</p>
          <button type="button" className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 font-extrabold" onClick={onSpeak}><Volume2 className="h-5 w-5" />{text("Nghe")}</button>
          <button type="button" className="mt-3 h-12 w-full rounded-full bg-white font-extrabold text-ink" onClick={onContinue}>{text("Tiếp tục")}</button>
        </div>
      ) : null}
    </>
  );
}

function PairMeanings({ pairs, drillId, onContinue }: { pairs: { id: string; hanzi: string; pinyin: string; vi: string; th: string }[]; drillId: string; onContinue: () => void }) {
  const text = useText();
  const points = useLessonScore();
  const { progress } = useLearning();
  const left = pairs;
  const right = shuffle(pairs, "vi-right");
  const [pick, setPick] = useIntroDrill<{ side: "l" | "r"; id: string } | null>(`${drillId}:pick`, null);
  const [locked, setLocked] = useIntroDrill<string[]>(`${drillId}:locked`, []);
  const [flash, setFlash] = useState<string[]>([]);
  const boardWrong = useRef(false);
  const boardPaid = useRef(false);
  function choose(side: "l" | "r", id: string) {
    if (locked.includes(id)) return;
    if (!pick) {
      setPick({ side, id });
      return;
    }
    if (pick.side === side) {
      setPick({ side, id });
      return;
    }
    if (pick.id === id) {
      const nextCount = locked.length + 1;
      if (!points.v2) points.award(true);
      setLocked((current) => [...current, id]);
      setPick(null);
      hideChipGloss();
      playCue("ting", progress.muted);
      if (points.v2 && nextCount === pairs.length && !boardWrong.current && !boardPaid.current) {
        boardPaid.current = true;
        points.award(true);
      }
      return;
    }
    if (points.v2) {
      if (!boardWrong.current) {
        boardWrong.current = true;
        points.award(false);
      }
    } else points.award(false);
    const wrong = [pick.id, id];
    setFlash(wrong);
    setPick(null);
    playCue("soft", progress.muted);
    window.setTimeout(() => setFlash([]), 380);
  }
  const done = locked.length === pairs.length;
  return (
    <div className="card px-4 py-6">
      <p className="text-center text-sm font-extrabold text-[#c98412]">{text("Chọn cặp tương ứng")}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="grid gap-3">
          {left.map((item) => <MatchHanCard key={`l-${item.id}`} hanzi={item.hanzi} pinyin={item.pinyin} meaning={text({ vi: item.vi, th: item.th })} selected={pick?.side === "l" && pick.id === item.id} locked={locked.includes(item.id)} flash={flash.includes(item.id)} onClick={() => choose("l", item.id)} />)}
        </div>
        <div className="grid gap-3">
          {right.map((item) => <PairCard key={`r-${item.id}`} label={text({ vi: item.vi, th: item.th })} selected={pick?.side === "r" && pick.id === item.id} locked={locked.includes(item.id)} flash={flash.includes(item.id)} onClick={() => choose("r", item.id)} />)}
        </div>
      </div>
      {done ? <SuccessBar onContinue={onContinue} /> : null}
    </div>
  );
}

function PictureMatch({ pairs, drillId, onContinue }: { pairs: CourseWord[]; drillId: string; onContinue: () => void }) {
  const text = useText();
  const points = useLessonScore();
  const { progress } = useLearning();
  const right = shuffle(pairs, "pic-right");
  const [pick, setPick] = useIntroDrill<{ side: "l" | "r"; id: string } | null>(`${drillId}:pick`, null);
  const [locked, setLocked] = useIntroDrill<string[]>(`${drillId}:locked`, []);
  const [flash, setFlash] = useState<string[]>([]);
  function choose(side: "l" | "r", id: string) {
    if (locked.includes(id)) return;
    if (!pick || pick.side === side) {
      setPick({ side, id });
      return;
    }
    if (pick.id === id) {
      points.award(true);
      setLocked((current) => [...current, id]);
      setPick(null);
      hideChipGloss();
      playCue("ting", progress.muted);
      return;
    }
    points.award(false);
    setFlash([pick.id, id]);
    setPick(null);
    playCue("soft", progress.muted);
    window.setTimeout(() => setFlash([]), 380);
  }
  const done = locked.length === pairs.length;
  return (
    <div className="card px-3 py-2">
      <p className="text-center text-xs font-extrabold text-[#c98412]">{text("Ghép từ với hình")}</p>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <div className="grid gap-1.5">
          {pairs.map((word) => <MatchHanCard key={`l-${word.id}`} hanzi={word.hanzi} pinyin={word.pinyin} meaning={text(word.meaning)} selected={pick?.side === "l" && pick.id === word.id} locked={locked.includes(word.id)} flash={flash.includes(word.id)} onClick={() => choose("l", word.id)} />)}
        </div>
        <div className="grid gap-1.5">
          {right.map((word) => (
            <PairCard key={`r-${word.id}`} selected={pick?.side === "r" && pick.id === word.id} locked={locked.includes(word.id)} flash={flash.includes(word.id)} onClick={() => choose("r", word.id)}>
              {word.image ? <Twemoji code={word.image} className="mx-auto h-8 w-8" /> : <span lang="zh-Hans" translate="no" data-no-translate >{word.hanzi}</span>}
            </PairCard>
          ))}
        </div>
      </div>
      {done ? <SuccessBar onContinue={onContinue} /> : null}
    </div>
  );
}

function IntroChoice({ drillId, title, prompt, options, correctId, question, answer, onContinue }: { drillId: string; title: string; prompt: ReactNode; options: { id: string; label: ReactNode; hanzi?: string; vi?: string; th?: string }[]; correctId: string; question?: { hanzi: string; pinyin: string; vi: string; th?: string }; answer: { hanzi: string; pinyin: string; vi: string; th?: string }; onContinue: () => void }) {
  const text = useText();
  const points = useLessonScore();
  const { progress } = useLearning();
  const [wrong, setWrong] = useIntroDrill<string[]>(`${drillId}:wrong`, []);
  const [notice, setNotice] = useIntroDrill(`${drillId}:notice`, "");
  const [correct, setCorrect] = useIntroDrill(`${drillId}:correct`, false);
  const [reveal, setReveal] = useIntroDrill(`${drillId}:reveal`, false);
  return (
    <>
      <div className="card px-4 py-6 text-center">
        <p className="text-xs font-extrabold text-[#c98412]">{title}</p>
        {prompt}
        {notice ? <p className="mt-2 text-base font-extrabold text-cinnabar">{notice}</p> : null}
        <div className={`mt-4 grid gap-2 ${options.some((option) => option.hanzi && lookupIntro(option.hanzi) && typeof option.label !== "string") ? "grid-cols-2" : ""}`}>
          {options.map((option) => {
            const missed = wrong.includes(option.id);
            const className = `w-full rounded-2xl py-3 font-extrabold ${missed ? "bg-[#ffd5d0] text-cinnabar" : "bg-white"}`;
            const known = option.hanzi ? lookupIntro(option.hanzi) : null;
            const gloss = (correct || reveal) && option.vi ? <span className="mt-1 block text-xs font-semibold leading-snug">{text({ vi: option.vi, th: option.th || option.vi })}</span> : null;
            const body = known ? <PressWord hanzi={option.hanzi!} className={className} disabled={missed || correct || reveal} onTap={() => choose(option.id)}>{option.label}{gloss}</PressWord> : (
              <button type="button" className={className} disabled={missed || correct || reveal} onClick={() => choose(option.id)}><span lang="zh-Hans" translate="no" data-no-translate className="hanzi block text-lg leading-snug">{option.label}</span>{gloss}</button>
            );
            return <div key={option.id}>{body}</div>;
          })}
        </div>
      </div>
      {correct ? <SuccessBar onContinue={onContinue} answer={answer} /> : null}
      {reveal ? <AnswerSheet title={text("Đáp án đúng là:")} question={question} answer={answer} onContinue={onContinue} tone="bg-cinnabar" /> : null}
    </>
  );
  function choose(id: string) {
    if (correct || reveal || wrong.includes(id)) return;
    if (id === correctId) {
      points.award(true);
      setCorrect(true);
      setNotice("");
      hideChipGloss();
      playCue("ting", progress.muted);
      return;
    }
    points.award(false);
    const next = [...wrong, id];
    setWrong(next);
    playCue("soft", progress.muted);
    if (next.length >= 2) {
      setReveal(true);
      setNotice("");
    } else setNotice(text("Sai, thử lại"));
  }
}

function SheetLine({ line, showGloss }: { line: { hanzi: string; pinyin: string; vi: string; th?: string }; showGloss: boolean }) {
  const text = useText();
  const { progress } = useLearning();
  return (
    <div className="mt-2">
      <DictSentence text={line.hanzi} className="hanzi text-2xl text-white" />
      {showGloss && line.pinyin ? <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-1 font-bold">{line.pinyin}</p> : null}
      {showGloss && line.vi ? <p className="text-sm leading-snug">{line.th ? text({ vi: line.vi, th: line.th }) : line.vi}</p> : null}
      <button type="button" aria-label={text("Nghe")} className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 font-extrabold" onClick={() => speakClip(line.hanzi, progress.muted)}>
        <Volume2 className="h-5 w-5" />{text("Nghe")}
      </button>
    </div>
  );
}

function AnswerSheet({ title, question, answer, onContinue, tone, showGloss = true }: { title: string; question?: { hanzi: string; pinyin: string; vi: string; th?: string }; answer?: { hanzi: string; pinyin: string; vi: string; th?: string }; onContinue: () => void; tone: string; showGloss?: boolean }) {
  const text = useText();
  return (
    <div className={`fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 text-white ${tone}`}>
      <p className="text-lg font-extrabold">{title}</p>
      {question?.hanzi ? <SheetLine line={question} showGloss={showGloss} /> : null}
      {answer ? <SheetLine line={answer} showGloss={showGloss} /> : null}
      <button type="button" className="mt-3 h-12 w-full rounded-full bg-white font-extrabold text-ink" onClick={onContinue}>{text("Tiếp tục")}</button>
    </div>
  );
}

function SuccessBar({ onContinue, answer }: { onContinue: () => void; answer?: { hanzi: string; pinyin: string; vi: string; th?: string } }) {
  const text = useText();
  return <AnswerSheet title={text("Trả lời đúng")} answer={answer} onContinue={onContinue} tone="bg-jade" />;
}

function IntroBlank({ drillId, sentence, answer, chips, image, full, pinyin, vi, th, promptVi, promptTh, onContinue }: { drillId: string; sentence: string; answer: string; chips: string[]; image?: string; full: string; pinyin: string; vi: string; th?: string; promptVi?: string; promptTh?: string; onContinue: () => void }) {
  const text = useText();
  const points = useLessonScore();
  const { progress } = useLearning();
  const [wrong, setWrong] = useIntroDrill<string[]>(`${drillId}:wrong`, []);
  const [notice, setNotice] = useIntroDrill(`${drillId}:notice`, "");
  const [correct, setCorrect] = useIntroDrill(`${drillId}:correct`, false);
  const [reveal, setReveal] = useIntroDrill(`${drillId}:reveal`, false);
  const filled = sentence.replace("____", answer);
  const result = { hanzi: full || filled, pinyin, vi, th };
  function choose(chip: string) {
    if (correct || reveal || wrong.includes(chip)) return;
    if (chip === answer) {
      points.award(true);
      setCorrect(true);
      setNotice("");
      hideChipGloss();
      playCue("ting", progress.muted);
      return;
    }
    points.award(false);
    const next = [...wrong, chip];
    setWrong(next);
    playCue("soft", progress.muted);
    if (next.length >= 2) {
      setReveal(true);
      setNotice("");
    } else setNotice(text("Sai, thử lại"));
  }
  return (
    <>
      <div className="card px-4 py-6 text-center">
        <p className="text-xs font-extrabold text-[#c98412]">{text("Điền từ")}</p>
        {image ? <Twemoji code={image} className="mx-auto mt-2 h-16 w-16" /> : null}
        <DictSentence text={correct || reveal ? filled : sentence} className="hanzi mt-3 text-2xl" />
        {vi ? <p className="mt-2 text-sm leading-snug text-soft">{text({ vi: correct || reveal ? vi : (promptVi || vi), th: correct || reveal ? (th || vi) : (promptTh || th || promptVi || vi) })}</p> : null}
        {notice ? <p className="mt-2 text-base font-extrabold text-cinnabar">{notice}</p> : null}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {chips.map((chip) => {
            const missed = wrong.includes(chip);
            const gloss = lookupGloss(chip);
            return (
              <div key={chip}>
                <PressWord hanzi={chip} className={`rounded-2xl py-3 font-extrabold ${missed ? "bg-[#ffd5d0] text-cinnabar" : correct && chip === answer ? "bg-jade text-white" : "bg-white"}`} disabled={missed || correct || reveal} onTap={() => choose(chip)}>{chip}</PressWord>
                {(correct || reveal) && gloss ? <p className={`mt-1 text-xs font-semibold leading-snug ${missed ? "text-cinnabar" : "text-soft"}`}>{text({ vi: gloss.vi, th: gloss.th })}</p> : null}
              </div>
            );
          })}
        </div>
      </div>
      {correct ? <SuccessBar onContinue={onContinue} answer={result} /> : null}
      {reveal ? <AnswerSheet title={text("Đáp án đúng là:")} answer={result} onContinue={onContinue} tone="bg-cinnabar" /> : null}
    </>
  );
}

function MatchHanCard({ hanzi, pinyin, meaning, selected, locked, flash, onClick }: { hanzi: string; pinyin: string; meaning: string; selected: boolean; locked: boolean; flash: boolean; onClick: () => void }) {
  const text = useText();
  const { progress } = useLearning();
  const shown = useChipGloss() === hanzi;
  const tone = locked ? "bg-jade text-white" : flash ? "bg-[#ffd5d0]" : selected ? "bg-[#ffd7a8]" : "bg-white";
  return (
    <div className={`relative rounded-2xl px-1 pb-7 pt-1 text-center ${tone} ${flash ? "pair-shake" : ""}`}>
      <button type="button" className="block w-full" onClick={onClick}><span lang="zh-Hans" translate="no" data-no-translate className="hanzi text-2xl font-extrabold leading-tight">{hanzi}</span></button>
      {shown || locked ? (
        <>
          <p translate="no" data-no-translate lang="zh-Latn-pinyin" className={`pinyin mt-1 text-sm font-bold ${locked ? "text-white" : "text-jade"}`}>{pinyin}</p>
          <p className={`text-xs font-semibold leading-snug ${locked ? "text-white" : ""}`}>{meaning}</p>
        </>
      ) : null}
      <div className="absolute inset-x-0 bottom-1.5 flex items-center justify-center gap-1">
        <button type="button" aria-label={`${text("Nghe")} ${hanzi}`} className={`grid h-6 w-6 place-items-center rounded-full ${locked ? "bg-white/25 text-white" : "bg-[#fff1e4]"}`} onClick={() => speakClip(hanzi, progress.muted)}>
          <Volume2 className="h-3 w-3" />
        </button>
        <button type="button" data-chip-gloss={hanzi} aria-pressed={shown} aria-label={text("dịch")} className={`h-6 rounded-full px-1.5 text-[10px] font-extrabold ${locked ? "bg-white/25 text-white" : "bg-[#fff1e4]"}`} onClick={() => toggleChipGloss(hanzi)}>{text("dịch")}</button>
      </div>
    </div>
  );
}

function PairCard({ label, han, pressHanzi, selected, locked, flash, onClick, children }: { label?: string; han?: boolean; pressHanzi?: string; selected: boolean; locked: boolean; flash: boolean; onClick: () => void; children?: ReactNode }) {
  const tone = locked ? "bg-jade text-white" : flash ? "bg-[#ffd5d0]" : selected ? "bg-[#ffd7a8]" : "bg-white";
  return (
    <PressWord hanzi={pressHanzi ?? ""} className={`rounded-2xl px-2 py-1.5 text-base font-extrabold ${han ? "hanzi" : ""} ${tone} ${flash ? "pair-shake" : ""}`} onTap={onClick}>
      {children ?? label}
    </PressWord>
  );
}

function wordOf(step: Step) {
  if (step.type === "word" || step.type === "example") return step.word;
  if (step.type === "exercise" && (step.exercise.kind === "meaning" || step.exercise.kind === "picture" || step.exercise.kind === "listen-picture")) return step.exercise.word;
  return undefined;
}

export function ReviewDeck({ cards, onDone }: { cards: MemoryCard[]; onDone: (id: string, ok: boolean) => void }) {
  const text = useText();
  const [index, setIndex] = useState(0);
  const card = cards[index];
  if (!card) {
    return (
      <div>
        <ScreenHeader title={text("Ôn tập")} back="/" />
        <p className="px-4 pt-8 text-center font-bold">{text("Xong bài")}</p>
        <div className="px-4"><Link href="/" className="mt-4 grid h-12 w-full place-items-center rounded-full bg-cinnabar font-extrabold text-white">{text("Vào bản đồ")}</Link></div>
      </div>
    );
  }
  const options = shuffle([card, ...cards.filter((item) => item.id !== card.id).slice(0, 2)], card.id);
  return (
    <div>
    <ScreenHeader title={text("Ôn tập")} back="/" />
    <div className="px-4 pt-2">
      <p className="text-sm font-extrabold text-[#c98412]">{text("Ôn các từ đến hạn")} · {index + 1}/{cards.length}</p>
      <div className="card mt-3 px-4 py-6 text-center">
        {card.image ? <Twemoji code={card.image} className="mx-auto h-16 w-16" /> : null}
        <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-2 text-5xl">{card.hanzi}</p>
        <div className="mt-4 grid gap-2">
          {options.map((option) => (
            <button key={option.id} type="button" className="rounded-2xl bg-white py-3 font-extrabold" onClick={() => { onDone(card.id, option.id === card.id); setIndex((value) => value + 1); }}>{text({ vi: option.vi, th: option.th })}</button>
          ))}
        </div>
      </div>
    </div>
    </div>
  );
}

export function Twemoji({ code, className }: { code: string; className?: string }) {
  const href = `/icons/twemoji.svg#e-${code}`;
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <use href={href} xlinkHref={href} />
    </svg>
  );
}

/** Translate button label: [target]/[learner language], e.g. ZH/VI. */
function PairLabel() {
  return <>{translatePairLabel(useLocale())}</>;
}
