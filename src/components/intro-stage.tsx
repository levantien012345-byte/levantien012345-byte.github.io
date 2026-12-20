"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Mic, Pause, Play, ScanText, Volume2 } from "lucide-react";
import { useLocale, useText } from "@/i18n/locale";
import { createStoryPause, videoTimeFor } from "@/lib/story-pause";
import { onSheet } from "@/lib/sheet-bus";
import { translatePairLabel } from "@/lib/target-language";
import { isV2Lesson, v2Lesson } from "@/lib/v2-lessons";
import { openSentenceSheet } from "./sheets";
import { lookupGloss, lookupIntro, segmentIntro } from "@/lib/intro-lexicon";
import { splitPinyin } from "@/lib/pinyin-score";
import type { CourseWord } from "@/lib/level-store";
import { addPractice, removePractice } from "@/lib/intro-practice";
import { CLIP_READY } from "@/lib/clip-ready";
import { clipOrigin } from "@/lib/clip-id";
import { studioPack } from "@/lib/studio-pack";
import { playCue, primeAudio, speakLine, stopSpeaking, takeLessonAudio, unlockLessonAudio } from "@/lib/speech";
import { scoreLevel1Reading } from "@/lib/l1-mic";
import { bindMicWarmup, finishActiveListen, scoreV2Enabled } from "@/lib/mic-v2";
import { HeardLine } from "./heard-line";
import { karaokeLesson, overlaps, pinyinPieces, preloadWordTimings, useClipKaraoke, type CharRange } from "@/lib/word-timing";
import { pictureReady, pictureSrc, playVocabModel, playWordAudio, preloadPicture, preloadPictures, preloadVocabClips, waitForPreloaded, speakClip } from "@/lib/vocab-clip";
import { dictPress, dictTone, DictInline, PointHint, SoundToggle, Twemoji, usePointHint } from "./lesson-flow";
import { fillLines } from "@/lib/fill-line";
import { ScoreHud, ScoreSummary, useLessonScore } from "./lesson-score";
import { ScreenHeader, useLearning } from "./providers";
import { grammarChipInfo, hanziOrdinals, toneChipInfo, type GrammarChipInfo } from "@/lib/grammar-chip";
import { useGrammarKaraoke } from "./grammar-karaoke";

type Speaker = string;

type DialogueLine = {
  speaker: Speaker;
  hanzi: string;
  pinyin: string;
  vi: string;
  th: string;
};

const DIALOGUE: DialogueLine[] = [
  { speaker: "child", hanzi: "妈，早饭好了。", pinyin: "Mā, zǎofàn hǎo le.", vi: "Mẹ ơi, cơm sáng xong rồi.", th: "แม่ ข้าวเช้าพร้อมแล้ว" },
  { speaker: "mom", hanzi: "我今天很忙。", pinyin: "Wǒ jīntiān hěn máng.", vi: "Hôm nay tôi rất bận.", th: "วันนี้ฉันยุ่งมาก" },
  { speaker: "child", hanzi: "妈，你忙吗？", pinyin: "Mā, nǐ máng ma?", vi: "Mẹ ơi, mẹ có bận không?", th: "แม่ คุณยุ่งไหม?" },
  { speaker: "mom", hanzi: "不忙，休息一下。", pinyin: "Bù máng, xiūxi yíxià.", vi: "Không bận, nghỉ một chút.", th: "ไม่ยุ่ง พักสักครู่" },
  { speaker: "child", hanzi: "去看马吧。", pinyin: "Qù kàn mǎ ba.", vi: "Đi xem ngựa đi.", th: "ไปดูม้ากันเถอะ" },
  { speaker: "mom", hanzi: "这匹马很忙。", pinyin: "Zhè pǐ mǎ hěn máng.", vi: "Con ngựa này bận lắm.", th: "ม้าตัวนี้ยุ่งมาก" },
  { speaker: "child", hanzi: "妈很少骂我。", pinyin: "Mā hěn shǎo mà wǒ.", vi: "Mẹ hiếm khi mắng tôi.", th: "แม่ไม่ค่อยด่าฉัน" },
  { speaker: "mom", hanzi: "不要骂马。", pinyin: "Búyào mà mǎ.", vi: "Đừng mắng ngựa.", th: "อย่าด่าม้า" },
];

const SELF_LINES: DialogueLine[] = [
  { speaker: "小兰", hanzi: "你好！我叫小兰。", pinyin: "Nǐ hǎo! Wǒ jiào Xiǎo Lán.", vi: "Xin chào! Tôi tên là Tiểu Lan.", th: "สวัสดี! ฉันชื่อเสี่ยวหลาน" },
  { speaker: "安", hanzi: "你叫什么名字？", pinyin: "Nǐ jiào shénme míngzi?", vi: "Bạn tên là gì?", th: "คุณชื่ออะไร" },
  { speaker: "小兰", hanzi: "我叫小兰。你呢？", pinyin: "Wǒ jiào Xiǎo Lán. Nǐ ne?", vi: "Tôi tên là Tiểu Lan. Còn bạn?", th: "ฉันชื่อเสี่ยวหลาน แล้วคุณล่ะ" },
  { speaker: "安", hanzi: "我叫安。", pinyin: "Wǒ jiào Ān.", vi: "Tôi tên là An.", th: "ฉันชื่ออัน" },
  { speaker: "小兰", hanzi: "你是学生吗？", pinyin: "Nǐ shì xuésheng ma?", vi: "Bạn là học sinh phải không?", th: "คุณเป็นนักเรียนไหม" },
  { speaker: "安", hanzi: "我是学生。他也是学生。", pinyin: "Wǒ shì xuésheng. Tā yě shì xuésheng.", vi: "Tôi là học sinh. Anh ấy cũng là học sinh.", th: "ฉันเป็นนักเรียน เขาก็เป็นนักเรียน" },
  { speaker: "小兰", hanzi: "她叫明。", pinyin: "Tā jiào Míng.", vi: "Cô ấy tên là Minh.", th: "เธอชื่อหมิง" },
  { speaker: "安", hanzi: "认识你很高兴。", pinyin: "Rènshi nǐ hěn gāoxìng.", vi: "Rất vui được làm quen với bạn.", th: "ดีใจที่ได้รู้จักคุณ" },
];

function scriptFor(lessonId: string): DialogueLine[] {
  const v2 = v2Lesson(lessonId);
  if (v2) return v2.lines.map(({ speaker, hanzi, pinyin, vi, th }) => ({ speaker, hanzi, pinyin, vi, th }));
  if (lessonId === "l1-01") return SELF_LINES;
  return studioPack(lessonId)?.lines ?? DIALOGUE;
}

function speakerLabel(speaker: string) {
  if (speaker === "mom") return "妈";
  if (speaker === "child") return "小孩";
  return speaker;
}

const RATES = [0.75, 1, 1.25];

/** Pause between one bài khóa line ending and the next one starting. */
const LINE_GAP_MS = 160;

/** Animated + still picture URLs for every line of a lesson, in reading order. */
function lessonPictureUrls(lessonId: string, count: number) {
  if (!CLIP_READY.has(lessonId)) return [];
  // v2: MP4 clips are never fetched up front; only the current and next line load (see VideoScene).
  if (isV2Lesson(lessonId)) return Array.from({ length: Math.min(2, count) }, (_, index) => clipStill(lessonId, index));
  return Array.from({ length: count }, (_, index) => [clipMotion(lessonId, index), clipStill(lessonId, index)]).flat();
}

// Bài khóa art for every lesson: public/bai-khoa/<lessonId>/line-01.webp … line-08.webp
// (looping animated WebP, 480px, 12fps) and line-01-still.webp … (first frame).
// On enter, fetch every file into a blob URL and decode it (preloadPictures). Idle shows the still.
// Playback remounts <img src={blob}> so the loop restarts at frame 1 without a
// cache-busting query. l1-00 keeps its files at public/bai-khoa/.
function recordedReading(lessonId: string) {
  return lessonId.startsWith("l1-") || lessonId.startsWith("l2-") || lessonId.startsWith("l3-") || lessonId.startsWith("l4-");
}

function clipDir(lessonId: string) {
  const path = lessonId === "l1-00" ? "/bai-khoa" : `/bai-khoa/${lessonId}`;
  return `${clipOrigin(lessonId)}${path}`;
}

function clipFile(lessonId: string, index: number) {
  return `${clipDir(lessonId)}/line-${String(index + 1).padStart(2, "0")}`;
}

function clipStill(lessonId: string, index: number) {
  return `${clipFile(lessonId, index)}-still.webp`;
}

function clipMotion(lessonId: string, index: number) {
  return `${clipFile(lessonId, index)}.${isV2Lesson(lessonId) ? "mp4" : "webp"}`;
}

function hanCount(value: string) {
  return [...value].filter((char) => /[\u3400-\u9fff]/.test(char)).length;
}

function revealClock(value: string, rate: number, onReveal: (count: number) => void, offsetMs = 0) {
  const total = hanCount(value);
  const per = Math.max(170, Math.round(280 / rate));
  let revealed = 0;
  const started = performance.now() - offsetMs;
  let frameId = 0;
  const frame = (now: number) => {
    const count = Math.min(total, Math.floor((now - started) / per));
    if (count !== revealed) {
      revealed = count;
      onReveal(count);
    }
    if (revealed < total) frameId = requestAnimationFrame(frame);
  };
  frameId = requestAnimationFrame(frame);
  const cap = window.setTimeout(() => onReveal(total), Math.max(0, per * total + 900 - offsetMs));
  const stop = () => {
    cancelAnimationFrame(frameId);
    window.clearTimeout(cap);
  };
  /** Milliseconds of karaoke already shown, so a held line can continue from the same character. */
  stop.elapsed = () => performance.now() - started;
  return stop;
}

function toneOf(hanzi: string) {
  const entry = lookupIntro(hanzi);
  if (!entry) return 0;
  return splitPinyin(entry.pinyin)[0]?.tone ?? 0;
}

const TONE_COLOR: Record<number, string> = {
  1: "#E23D2B",
  2: "#C98412",
  3: "#0F8F72",
  4: "#7C5CBF",
};

export function IntroDialogue({ onDone, lessonId = "l1-00" }: { onDone: () => void; lessonId?: string }) {
  const text = useText();
  const { progress } = useLearning();
  const script = scriptFor(lessonId);
  const speakers = [...new Set(script.map((item) => item.speaker))];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showPinyin, setShowPinyin] = useState(false);
  const [showVi, setShowVi] = useState(true);
  const [rateIndex, setRateIndex] = useState(1);
  const [role, setRole] = useState<Speaker | null>(null);
  const [listening, setListening] = useState(false);
  const [tries, setTries] = useState(0);
  const [score, setScore] = useState<number | null>(null);
  const [praise, setPraise] = useState("");
  const [heardLine, setHeardLine] = useState<{ transcript: string; marks: Array<"good" | "bad"> } | null>(null);
  const points = useLessonScore();
  const pointHint = usePointHint();
  const [highlight, setHighlight] = useState(0);
  const [talking, setTalking] = useState<Speaker | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const [clipRun, setClipRun] = useState<number | null>(null);
  const [cueing, setCueing] = useState(false);
  const clipToken = useRef(0);
  const stickyRef = useRef<HTMLDivElement>(null);
  const token = useRef(0);
  const pausedRef = useRef(false);
  const locale = useLocale();
  const v2 = isV2Lesson(lessonId);
  // v2 section 1: where the story is, so a sheet can freeze it and continue from the same spot.
  const phaseRef = useRef<"idle" | "cue" | "line" | "gap">("idle");
  const holdRef = useRef(false);
  const [holding, setHolding] = useState(false);
  const lineCtl = useRef<{ hold: () => void; release: () => void } | null>(null);
  const pendingNext = useRef<number | null>(null);
  useEffect(() => bindMicWarmup(lessonId), [lessonId]);
  const roleRef = useRef<Speaker | null>(null);
  const rateRef = useRef(RATES[1]);
  const mutedRef = useRef(progress.muted);
  useEffect(() => {
    mutedRef.current = progress.muted;
  }, [progress.muted]);
  const line = script[index];
  const mine = role != null && line.speaker === role && !paused;
  // Karaoke from real word timings (one lesson for review): follows the line's recording on the lesson audio.
  const karaoke = karaokeLesson(lessonId);
  const karaokeRange = useClipKaraoke(line.hanzi, karaoke);
  useEffect(() => {
    if (karaoke) preloadWordTimings(script.map((item) => item.hanzi));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [karaoke, lessonId]);

  function stopAudio() {
    phaseRef.current = "idle";
    lineCtl.current = null;
    pendingNext.current = null;
    stop.current?.();
    stop.current = null;
    stopSpeaking();
    setClipRun(null);
    setTalking(null);
    setHighlight(0);
  }

  function playLine(next: number, advance: boolean, fromTap = false) {
    if (next !== index && scoreV2Enabled(lessonId)) {
      const current = script[index];
      if (current && roleRef.current && current.speaker === roleRef.current) points.leaveUnscored(`role:${lessonId}:${index}`);
    }
    const run = ++token.current;
    const spoken = script[next];
    pendingNext.current = null;
    lineCtl.current = null;
    if (!spoken) {
      stopAudio();
      onDone();
      return;
    }
    setIndex(next);
    setHighlight(0);
    setTries(0);
    setScore(null);
    setPraise("");
    stop.current?.();
    stop.current = null;
    stopSpeaking();
    phaseRef.current = "idle";
    if (roleRef.current && spoken.speaker === roleRef.current && advance) {
      setCueing(false);
      setClipRun(null);
      setTalking(null);
      return;
    }
    if (pausedRef.current && advance) {
      setCueing(false);
      setClipRun(null);
      setTalking(null);
      return;
    }
    const finish = () => {
      if (token.current !== run) return;
      lineCtl.current = null;
      setCueing(false);
      setClipRun(null);
      setHighlight(0);
      setTalking(null);
      if (!advance || pausedRef.current || next + 1 >= script.length) {
        phaseRef.current = "idle";
        return;
      }
      phaseRef.current = "gap";
      window.setTimeout(() => {
        if (token.current !== run || pausedRef.current) return;
        // A sheet is open: the next line starts when the last sheet closes.
        if (holdRef.current) {
          pendingNext.current = next + 1;
          return;
        }
        playLine(next + 1, true);
      }, LINE_GAP_MS);
    };
    if (!recordedReading(lessonId) || mutedRef.current) {
      setCueing(false);
      clipToken.current += 1;
      setClipRun(CLIP_READY.has(lessonId) ? clipToken.current : null);
      setTalking(spoken.speaker);
      phaseRef.current = "line";
      stop.current = speakLine(spoken.hanzi, {
        muted: mutedRef.current,
        notice: !advance,
        rate: rateRef.current,
        onReveal: setHighlight,
        onEnd: finish,
      });
      // Device speech cannot pause reliably on iPhone: a held line is said again from its start.
      lineCtl.current = {
        hold: () => {
          stop.current?.();
          stop.current = null;
        },
        release: () => {
          if (token.current === run) playLine(next, advance);
        },
      };
      return;
    }
    // Unlock inside the tap, then hold the real play() until the picture is ready.
    if (fromTap) unlockLessonAudio();
    preloadVocabClips([spoken.hanzi, script[next + 1]?.hanzi ?? "", script[next + 2]?.hanzi ?? ""].filter(Boolean));
    if (CLIP_READY.has(lessonId)) {
      // v2: stills of this line and the next only; the MP4 of this line and the next load in VideoScene.
      for (const ahead of v2 ? [next, next + 1] : [next, next + 1, next + 2]) {
        if (ahead >= script.length) continue;
        if (!v2) void preloadPicture(clipMotion(lessonId, ahead));
        void preloadPicture(clipStill(lessonId, ahead));
      }
    }
    phaseRef.current = "cue";
    setCueing(true);
    setClipRun(null);
    setTalking(null);
    const still = CLIP_READY.has(lessonId) ? clipStill(lessonId, next) : "";
    const motion = CLIP_READY.has(lessonId) ? clipMotion(lessonId, next) : "";
    let clock: ReturnType<typeof revealClock> | null = null;
    let inner: (() => void) | null = null;
    let started = false;
    let speechMode = false;
    let heldAt = 0;
    let restart = false;
    // Held while the pictures load: start this line again on release.
    lineCtl.current = {
      hold: () => {
        stop.current?.();
        stop.current = null;
      },
      release: () => {
        if (token.current === run) playLine(next, advance);
      },
    };
    const begin = () => {
      if (started || token.current !== run) return;
      started = true;
      phaseRef.current = "line";
      setCueing(false);
      clipToken.current += 1;
      setClipRun(CLIP_READY.has(lessonId) ? clipToken.current : null);
      setTalking(spoken.speaker);
      clock = revealClock(spoken.hanzi, rateRef.current, setHighlight);
      inner = playVocabModel(spoken.hanzi, {
        rate: rateRef.current * 0.86,
        onEnd: () => {
          clock?.();
          finish();
        },
        onBlocked: () => {
          clock?.();
          clock = null;
          if (token.current !== run) return;
          speechMode = true;
          inner = speakLine(spoken.hanzi, { rate: rateRef.current, onReveal: setHighlight, onEnd: finish });
        },
      });
      lineCtl.current = {
        hold: () => {
          const audio = takeLessonAudio();
          if (!speechMode && audio && !audio.paused && !audio.ended) {
            // Recorded line: freeze the audio element where it is; video and karaoke follow it on release.
            audio.pause();
            heldAt = clock?.elapsed() ?? 0;
            restart = false;
          } else {
            restart = true;
            inner?.();
            inner = null;
          }
          clock?.();
          clock = null;
        },
        release: () => {
          if (token.current !== run) return;
          if (restart) {
            playLine(next, advance);
            return;
          }
          clock = revealClock(spoken.hanzi, rateRef.current, setHighlight, heldAt);
          const audio = takeLessonAudio();
          const pending = audio?.play();
          if (pending) pending.catch(() => {
            clock?.();
            if (token.current === run) playLine(next, advance);
          });
        },
      };
    };
    const cancelPictures = waitForPreloaded(v2 ? [still] : [motion, still], 3000, begin);
    stop.current = () => {
      cancelPictures();
      clock?.();
      inner?.();
      setCueing(false);
    };
  }

  // v2 section 1: the tapped word speaks on its own player; the word sheet that opens pauses the story
  // (and it continues from the same spot when the sheet closes), so the story position never moves.
  function playTappedWord(hanzi: string) {
    if (!recordedReading(lessonId) || mutedRef.current) return;
    playWordAudio(hanzi);
  }

  function holdStory() {
    holdRef.current = true;
    setHolding(true);
    lineCtl.current?.hold();
  }

  function releaseStory() {
    holdRef.current = false;
    setHolding(false);
    const waiting = pendingNext.current;
    pendingNext.current = null;
    if (waiting != null) {
      playLine(waiting, true);
      return;
    }
    lineCtl.current?.release();
  }

  function abandonStory() {
    holdRef.current = false;
    setHolding(false);
    pausedRef.current = true;
    setPaused(true);
    stopAudio();
  }

  const storyApi = useRef({ hold: holdStory, release: releaseStory, abandon: abandonStory });
  useLayoutEffect(() => {
    storyApi.current = { hold: holdStory, release: releaseStory, abandon: abandonStory };
  });
  const [storyPause] = useState(() => createStoryPause({
    isPlaying: () => !pausedRef.current && phaseRef.current !== "idle",
    hold: () => storyApi.current.hold(),
    release: () => storyApi.current.release(),
    abandon: () => storyApi.current.abandon(),
  }));
  useEffect(() => {
    const off = onSheet((open) => (open ? storyPause.sheetOpened() : storyPause.sheetClosed()));
    const onHidden = () => {
      if (document.visibilityState === "hidden") storyPause.backgrounded();
    };
    const onPageHide = () => storyPause.backgrounded();
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      off();
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", onPageHide);
      storyPause.reset();
    };
  }, [storyPause]);

  function playAt(next: number, fromTap = false) {
    playLine(next, true, fromTap);
  }

  const [lessonSeen, setLessonSeen] = useState(lessonId);
  if (lessonSeen !== lessonId) {
    setLessonSeen(lessonId);
    setPaused(false);
  }
  useEffect(() => {
    // Warm the whole lesson: audio for every line, pictures for lines 1–3 first, then the rest.
    preloadVocabClips(script.map((item) => item.hanzi));
    preloadPictures(lessonPictureUrls(lessonId, script.length), 6);
    // scriptFor is keyed by lessonId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  useEffect(() => {
    pausedRef.current = false;
    playAt(0);
    return () => {
      stop.current?.();
      stopSpeaking();
    };
    // The first line tries to start on entry. A tap on play retries inside the gesture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  useEffect(() => {
    if (paused && talking == null) return;
    const lineNode = document.getElementById(`dialogue-${index}`);
    const sticky = stickyRef.current;
    if (!lineNode || !sticky) return;
    const top = sticky.getBoundingClientRect().bottom + 8;
    const y = lineNode.getBoundingClientRect().top + window.scrollY - top;
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  }, [index, paused, talking]);

  function resume() {
    primeAudio();
    storyPause.userPaused();
    holdRef.current = false;
    setHolding(false);
    pausedRef.current = false;
    setPaused(false);
    playAt(index, true);
  }

  function pause() {
    storyPause.userPaused();
    holdRef.current = false;
    setHolding(false);
    pausedRef.current = true;
    setPaused(true);
    stopAudio();
  }

  async function gradeRole() {
    // v33: tapping the mic again while listening scores what was heard right away.
    if (listening && finishActiveListen()) return;
    if (listening || !mine) return;
    primeAudio();
    stopAudio();
    setListening(true);
    try {
      const heard = await scoreLevel1Reading(line.hanzi, lessonId);
      if (!heard.ok) {
        setHeardLine(null);
        setPraise(heard.reason === "denied" ? "Bật micro trong Cài đặt rồi thử lại." : "Chưa nghe rõ. Bạn nói lại nhé.");
        return;
      }
      const nextTries = tries + 1;
      const roleItem = { id: `role:${lessonId}:${index}`, hanzi: line.hanzi, pinyin: line.pinyin, vi: line.vi };
      if (heard.score >= 40) removePractice(roleItem.id);
      else if (nextTries >= 3 && addPractice(roleItem)) pointHint.flash();
      setTries(nextTries);
      setScore(heard.score);
      setHeardLine(heard.transcript ? { transcript: heard.transcript, marks: heard.marks } : null);
      points.markSpoken(`role:${lessonId}:${index}`);
      setPraise(heard.approximate ? "Điểm ước lượng: {score}" : heard.score >= 90 ? "Tuyệt quá!" : heard.score >= 70 ? "Tốt lắm!" : heard.score >= 40 ? "Đạt rồi, cố thêm chút nhé" : "Gần được rồi");
      points.awardReading(heard.score);
      playCue(heard.score >= 90 ? "jingle" : heard.score >= 40 ? "ting" : "soft", progress.muted);
      if ((heard.score >= 40 || nextTries >= 3) && index + 1 < script.length) {
        const run = token.current;
        window.setTimeout(() => {
          if (token.current === run) playAt(index + 1);
        }, LINE_GAP_MS);
      }
    } finally {
      setListening(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#fff6ea] pb-28">
      <div ref={stickyRef} className="sticky top-0 z-30 bg-[#fff6ea] pb-2">
      <ScreenHeader title={text("Video bài học")} back={`/bai/hoc/?id=${lessonId}`} sticky={false} />
      <div className="flex flex-wrap items-center justify-end gap-2 px-3">
        <button type="button" aria-label={paused ? text("Học tiếp") : text("Tạm dừng")} className="grid h-10 w-10 place-items-center rounded-full bg-white" onClick={() => (paused ? resume() : pause())}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}</button>
        <button type="button" aria-pressed={showPinyin} aria-label={showPinyin ? text("Ẩn phiên âm") : text("Hiện phiên âm")} className={`grid h-10 w-10 place-items-center rounded-full text-xs font-extrabold ${showPinyin ? "bg-ink text-white" : "bg-white"}`} onClick={() => setShowPinyin((value) => !value)}>pī</button>
        <button type="button" aria-pressed={showVi} aria-label={showVi ? text("Ẩn nghĩa") : text("Hiện nghĩa")} className={`grid h-10 min-w-10 place-items-center rounded-full px-2 text-xs font-extrabold ${showVi ? "bg-ink text-white" : "bg-white"}`} onClick={() => setShowVi((value) => !value)}>{translatePairLabel(locale)}</button>
        <button type="button" aria-label={text("Tốc độ")} className="grid h-10 min-w-10 place-items-center rounded-full bg-white px-2 text-xs font-extrabold" onClick={() => {
          const next = (rateIndex + 1) % RATES.length;
          setRateIndex(next);
          rateRef.current = RATES[next];
          if (!pausedRef.current) playAt(index, true);
        }}>{RATES[rateIndex]}x</button>
        <button type="button" aria-pressed={role != null} aria-label={text("Đóng vai")} className={`h-10 rounded-full px-3 text-xs font-extrabold ${role ? "bg-cinnabar text-white" : "bg-white"}`} onClick={() => {
          const next = role == null ? speakers[0] : role === speakers[0] ? speakers[1] ?? null : null;
          roleRef.current = next;
          setRole(next);
          if (!pausedRef.current) playAt(index, true);
        }}>{role == null ? text("Đóng vai") : <span lang="zh-Hans" translate="no" data-no-translate>{speakerLabel(role)}</span>}</button>
        <SoundToggle />
      </div>
      {v2 ? (
        <VideoScene
          still={clipStill(lessonId, index)}
          motion={clipMotion(lessonId, index)}
          nextMotion={index + 1 < script.length ? clipMotion(lessonId, index + 1) : ""}
          run={clipRun}
          holding={holding}
        />
      ) : (
        <Scene lessonId={lessonId} still={CLIP_READY.has(lessonId) ? clipStill(lessonId, index) : ""} motion={CLIP_READY.has(lessonId) ? clipMotion(lessonId, index) : ""} run={clipRun} cueing={cueing} />
      )}
      </div>
      <div className="space-y-2 px-4 pt-3">
        {script.map((item, itemIndex) => {
          const current = itemIndex === index && (!paused || talking != null);
          return (
            <article id={`dialogue-${itemIndex}`} key={item.hanzi} className={`rounded-2xl px-3 py-2 ${current ? "bg-white shadow-sm ring-2 ring-[#f5a623]" : ""}`}>
              <div className="flex items-center justify-between">
                <p lang="zh-Hans" translate="no" data-no-translate className="text-xs font-extrabold text-[#c98412]">{speakerLabel(item.speaker)}</p>
                <span className="flex items-center gap-1.5">
                <button type="button" aria-label={text("Phân tích câu")} data-analyze-line={itemIndex} className="grid h-7 w-7 place-items-center rounded-full bg-[#fff1e4]" onClick={() => openSentenceSheet({ hanzi: item.hanzi, pinyin: item.pinyin, vi: item.vi, th: item.th })}>
                  <ScanText className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label={text("Nghe")} className="grid h-7 w-7 place-items-center rounded-full bg-[#fff1e4]" onClick={() => { primeAudio(); pausedRef.current = true; setPaused(true); playLine(itemIndex, false, true); }}>
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
                </span>
              </div>
              <LineHanzi text={item.hanzi} active={itemIndex === index ? highlight : 0} range={karaoke && itemIndex === index ? karaokeRange : undefined} onWord={recordedReading(lessonId) ? playTappedWord : undefined} />
              {current && heardLine ? <HeardLine transcript={heardLine.transcript} marks={heardLine.marks} /> : null}
              {showPinyin ? <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin text-sm font-bold text-jade">{karaoke ? <KaraokePinyin hanzi={item.hanzi} pinyin={item.pinyin} range={itemIndex === index ? karaokeRange : undefined} /> : item.pinyin}</p> : null}
              {showVi ? <p className="text-sm text-soft">{text({ vi: item.vi, th: item.th })}</p> : null}
              {current && mine ? (
                <div className="mt-2 text-center">
                  <p className="text-sm font-extrabold text-cinnabar">{text("Đến lượt bạn")}</p>
                  <button type="button" data-mic-button="true" aria-label={text("Mic")} className={`mx-auto mt-2 grid h-14 w-14 place-items-center rounded-full text-white ${listening ? "animate-pulse bg-cinnabar" : "bg-jade"}`} onClick={() => void gradeRole()}>
                    <Mic className="h-7 w-7" />
                  </button>
                  <button type="button" className="mt-3 h-11 w-full rounded-full bg-white font-extrabold text-ink" onClick={() => {
                    const roleItem = { id: `role:${lessonId}:${index}`, hanzi: line.hanzi, pinyin: line.pinyin, vi: line.vi };
                    if (addPractice(roleItem)) pointHint.flash();
                    if (index + 1 < script.length) playAt(index + 1);
                  }}>{text("Bỏ qua")}</button>
                  {praise ? <p data-mic-note className={`mt-2 text-sm leading-5 ${praise === "Chưa nghe rõ. Bạn nói lại nhé." || praise === "Bật micro trong Cài đặt rồi thử lại." ? "font-medium text-soft" : "font-extrabold"}`}>{score != null ? `${text("{score} điểm", { score })} · ` : ""}{text(praise, praise === "Điểm ước lượng: {score}" && score != null ? { score } : undefined)}</p> : null}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
      <button type="button" aria-label={text("Tiếp")} className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 grid h-14 w-14 place-items-center rounded-full bg-[#f5a623] text-2xl font-extrabold text-white shadow-md" onClick={() => { pausedRef.current = false; setPaused(false); playAt(index + 1, true); }}>›</button>
      <PointHint show={pointHint.show} />
    </div>
  );
}

/** Pinyin with the syllables of the word being spoken lit. */
function KaraokePinyin({ hanzi, pinyin, range }: { hanzi: string; pinyin: string; range?: CharRange | null }) {
  const pieces = pinyinPieces(hanzi, pinyin);
  if (!pieces) return <>{pinyin}</>;
  return <>{pieces.map((piece, index) => <span key={index} className={piece.chars && overlaps(piece.chars, range ?? null) ? "karaoke-on" : ""}>{piece.text}</span>)}</>;
}

/** range: karaoke word (code points) from real timings; undefined keeps the older one-character reveal. */
function LineHanzi({ text: value, active, range, onWord }: { text: string; active: number; range?: CharRange | null; onWord?: (hanzi: string) => void }) {
  let seen = 0;
  let point = 0;
  return (
    <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-2xl leading-snug">
      {segmentIntro(value).map((part, index) => {
        const body = [...part.text].map((char) => {
          const han = /[\u3400-\u9fff]/.test(char);
          if (han) seen += 1;
          const gate = seen;
          const at = point;
          point += 1;
          const on = range !== undefined ? Boolean(han && range && at >= range[0] && at < range[1]) : han && gate === active;
          return <span key={`${index}-${gate}-${char}`} className={on ? "karaoke-on" : ""}>{char}</span>;
        });
        if (!part.gloss) return <span key={index}>{body}</span>;
        const press = dictPress(part.gloss);
        return <button key={index} type="button" className={dictTone(part.text)} {...press} onClick={(event) => { event.stopPropagation(); onWord?.(part.text); press.onClick(event); }}>{body}</button>;
      })}
    </p>
  );
}

type SceneLayer = { key: string; src: string; fallback: string; shown: boolean };

/** Crossfade length between two bài khóa scenes. */
const SCENE_FADE_MS = 170;

/**
 * Bài khóa picture. The previous scene stays visible underneath while the next one mounts on top and
 * fades in, so moving to the next line never flashes a blank, still, or loading frame.
 * A new `run` remounts the animated WebP (from its blob URL when preloaded) so it restarts at frame 1
 * together with the voice. While the next line is being prepared (cueing) or a line has ended,
 * the current picture simply stays on screen.
 */
function Scene({ lessonId, still, motion, run, cueing }: { lessonId: string; still: string; motion: string; run: number | null; cueing: boolean }) {
  const [layers, setLayers] = useState<SceneLayer[]>([]);
  const layersRef = useRef<SceneLayer[]>([]);
  const seq = useRef(0);
  const timers = useRef<number[]>([]);
  const scheduled = useRef(new Set<string>());
  const commit = (next: SceneLayer[]) => {
    layersRef.current = next;
    setLayers(next);
  };

  const [sceneLesson, setSceneLesson] = useState(lessonId);
  if (sceneLesson !== lessonId) {
    // A new lesson starts from an empty frame.
    setSceneLesson(lessonId);
    layersRef.current = [];
    setLayers([]);
  }

  useEffect(() => () => {
    for (const timer of timers.current) window.clearTimeout(timer);
  }, []);

  useLayoutEffect(() => {
    const current = layersRef.current;
    const top = current[current.length - 1];
    let wanted: { src: string; fallback: string } | null = null;
    if (run != null && motion) {
      wanted = { src: pictureSrc(motion), fallback: motion };
    } else if (!top && !cueing && still) {
      wanted = { src: pictureSrc(still), fallback: still };
    }
    if (!wanted) return;
    const key = `${run ?? "idle"}|${wanted.fallback}|${seq.current}`;
    if (top && top.key === key) return;
    // Same idle still already showing.
    if (top && run == null && top.fallback === wanted.fallback) return;
    const layer: SceneLayer = { key, src: wanted.src, fallback: wanted.fallback, shown: current.length === 0 };
    commit([...current.slice(-1), layer]);
    // If the new picture never reports back, show it anyway.
    const guard = window.setTimeout(() => reveal(key), 1200);
    timers.current.push(guard);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, motion, still, cueing, lessonId]);

  function reveal(key: string) {
    const current = layersRef.current;
    const index = current.findIndex((layer) => layer.key === key);
    if (index < 0 || current[index].shown || scheduled.current.has(key)) return;
    if (index > 0) {
      // Let the new picture paint once at opacity 0, then fade it in over the previous scene.
      scheduled.current.add(key);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        scheduled.current.delete(key);
        show(key);
      }));
      return;
    }
    show(key);
  }

  function show(key: string) {
    const current = layersRef.current;
    const index = current.findIndex((layer) => layer.key === key);
    if (index < 0 || current[index].shown) return;
    commit(current.map((layer, i) => (i === index ? { ...layer, shown: true } : layer)));
    const drop = window.setTimeout(() => {
      const latest = layersRef.current;
      const at = latest.findIndex((layer) => layer.key === key);
      if (at > 0) commit(latest.slice(at));
    }, SCENE_FADE_MS + 40);
    timers.current.push(drop);
  }

  const waiting = layers.length === 0 && (cueing || Boolean(still || motion));
  return (
    <div className="relative mx-4 mt-2 aspect-video overflow-hidden rounded-3xl bg-[#d7f3e8]" data-scene-layers={layers.length}>
      {layers.map((layer, index) => (
        <img
          key={layer.key}
          src={layer.src}
          alt=""
          data-scene-top={index === layers.length - 1 ? "1" : "0"}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ opacity: layer.shown ? 1 : 0, transition: `opacity ${SCENE_FADE_MS}ms ease-out` }}
          ref={(node) => {
            // A blob picture that is already decoded can be shown before the first paint.
            if (node && !layer.shown && node.complete && node.naturalWidth > 0) reveal(layer.key);
          }}
          onLoad={() => reveal(layer.key)}
          onError={(event) => {
            const image = event.currentTarget;
            if (layer.src !== layer.fallback && !image.src.endsWith(layer.fallback)) {
              image.src = layer.fallback;
              return;
            }
            reveal(layer.key);
          }}
        />
      ))}
      {waiting && !pictureReady(motion) ? <ClipSpinner /> : null}
    </div>
  );
}

/** True when the device asks for less motion or less data: v2 lessons then show only the still. */
function useStillOnly() {
  const [still, setStill] = useState(false);
  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const update = () => setStill(Boolean(query?.matches) || Boolean(connection?.saveData));
    update();
    query?.addEventListener?.("change", update);
    return () => query?.removeEventListener?.("change", update);
  }, []);
  return still;
}

/**
 * v2 talking picture: a looping, muted MP4 (H.264) per line with its WebP still as the poster.
 * Only this line's clip and the next one are loaded. While a sheet holds the story the clip pauses;
 * when the story continues, the clip time is set from the voice's time so mouth and voice stay together.
 * Reduced motion / data saver: the still only.
 */
function VideoScene({ still, motion, nextMotion, run, holding }: { still: string; motion: string; nextMotion: string; run: number | null; holding: boolean }) {
  const stillOnly = useStillOnly();
  const video = useRef<HTMLVideoElement>(null);
  const [showing, setShowing] = useState(false);
  const [shownRun, setShownRun] = useState<number | null>(run);
  if (shownRun !== run) {
    setShownRun(run);
    setShowing(false);
  }
  useEffect(() => {
    const node = video.current;
    if (!node || stillOnly) return;
    if (run == null) {
      node.pause();
      return;
    }
    if (holding) {
      node.pause();
      return;
    }
    const audio = takeLessonAudio();
    const sync = () => {
      const target = videoTimeFor(audio?.currentTime ?? 0, node.duration);
      if (Math.abs(node.currentTime - target) > 0.08) node.currentTime = target;
      const pending = node.play();
      if (pending) pending.catch(() => undefined);
    };
    if (node.readyState >= 1) sync();
    else node.addEventListener("loadedmetadata", sync, { once: true });
    return () => node.removeEventListener("loadedmetadata", sync);
  }, [run, holding, motion, stillOnly]);
  return (
    <div className="relative mx-4 mt-2 aspect-video overflow-hidden rounded-3xl bg-[#d7f3e8]" data-scene="video" data-holding={holding ? "1" : "0"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={still} alt="" className="absolute inset-0 h-full w-full object-cover" />
      {stillOnly ? null : (
        <video
          key={motion}
          ref={video}
          src={motion}
          poster={still}
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden
          data-line-video
          className="absolute inset-0 h-full w-full object-cover"
          style={{ opacity: run != null && showing ? 1 : 0, transition: "opacity 140ms ease-out" }}
          onPlaying={() => setShowing(true)}
        />
      )}
      {stillOnly || !nextMotion ? null : <video key={`next-${nextMotion}`} src={nextMotion} muted playsInline preload="auto" aria-hidden className="hidden" data-next-video />}
    </div>
  );
}

function ClipSpinner() {
  const text = useText();
  return <span data-clip-wait className="absolute top-3 right-3 h-8 w-8 animate-spin rounded-full border-2 border-white/50 border-t-white" role="status" aria-label={text("Đang tải hình…")} />;
}

const GRAMMAR = [
  { hanzi: "妈忙马骂", vi: "mẹ, bận, ngựa, mắng — thanh 1, 2, 3, 4", th: "แม่, ยุ่ง, ม้า, ด่า — เสียง 1, 2, 3, 4", image: "1f4ac" },
  { hanzi: "妈今天很忙。", vi: "Hôm nay mẹ rất bận.", th: "วันนี้แม่ยุ่งมาก", image: "1f4bc" },
];

const TONES = [
  { tone: 1, label: "Thanh 1", hint: "cao, bằng" },
  { tone: 2, label: "Thanh 2", hint: "đi lên" },
  { tone: 3, label: "Thanh 3", hint: "hạ rồi nâng" },
  { tone: 4, label: "Thanh 4", hint: "đi xuống" },
];

const SELF_GRAMMAR = [
  { hanzi: "我叫小兰。", vi: "Tôi tên là Tiểu Lan.", th: "ฉันชื่อเสี่ยวหลาน", image: "1f9d1" },
  { hanzi: "我的名字是兰。", vi: "Tên tôi là Lan.", th: "ชื่อของฉันคือหลาน", image: "1f4dd" },
  { hanzi: "你是学生吗？", vi: "Bạn là học sinh phải không?", th: "คุณเป็นนักเรียนไหม", image: "1f393" },
];

const SELF_CHIPS = [
  { label: "我叫", hint: "tôi tên là", color: "#E23D2B" },
  { label: "是", hint: "là", color: "#C98412" },
  { label: "的", hint: "của", color: "#0F8F72" },
  { label: "吗", hint: "phải không", color: "#7C5CBF" },
];

export function IntroGrammar({ onDone, lessonId = "l1-00" }: { onDone: () => void; lessonId?: string }) {
  const text = useText();
  const locale = useLocale();
  const { progress } = useLearning();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const pack = studioPack(lessonId);
  const examples = pack?.grammar ?? (lessonId === "l1-01" ? SELF_GRAMMAR : GRAMMAR);
  const example = examples[index];
  const karaoke = useGrammarKaraoke(example.hanzi);
  const chipList = pack?.chips ?? (lessonId === "l1-01" ? SELF_CHIPS : null);
  const chips: { key: string; label: string; hint: string; color: string; info: GrammarChipInfo }[] = chipList
    ? chipList.map((chip, k) => ({
        key: chip.label + "#" + k,
        label: chip.label,
        hint: chip.hint,
        color: chip.color,
        info: grammarChipInfo(chip, { lessonId, lines: pack?.lines ?? [], examples }),
      }))
    : TONES.map((chip) => ({
        key: "tone" + chip.tone,
        label: chip.label,
        hint: chip.hint,
        color: TONE_COLOR[chip.tone],
        info: toneChipInfo(chip),
      }));
  const tones = !chipList;
  const open = picked !== null ? chips[picked] : undefined;
  return (
    <div className="min-h-dvh bg-[#fff6ea] pb-28">
      <ScreenHeader title={text("Ngữ pháp")} back={`/bai/hoc/?id=${lessonId}`} />
      <div className="px-4">
        <p className="text-sm font-extrabold text-[#c98412]">{text("Cấu trúc")} <span className="font-bold">· {text("Chạm từng thẻ để xem phân tích")}</span></p>
        <div className="mt-2 flex flex-wrap gap-2">
          {chips.map((chip, k) => (
            <button
              key={chip.key}
              type="button"
              aria-expanded={picked === k}
              data-grammar-chip={chip.info.hanzi}
              className={`rounded-full px-3 py-2 text-sm font-extrabold text-white transition ${picked === k ? "ring-[3px] ring-[#f5a623] ring-offset-2 ring-offset-[#fff6ea]" : ""}`}
              style={{ background: chip.color }}
              onClick={() => setPicked((current) => (current === k ? null : k))}
            >
              {tones ? text(chip.label) : <span lang="zh-Hans" translate="no" data-no-translate>{chip.label}</span>} · {text(chip.hint)}
            </button>
          ))}
        </div>
        {open ? <ChipBreakdown info={open.info} locale={locale} muted={progress.muted} onSpeak={() => karaoke.stop()} /> : null}
        <p className="mt-5 text-sm font-extrabold text-[#c98412]">{text("Ví dụ")} · {index + 1}/{examples.length}</p>
        <div className="card mt-2 px-4 py-5 text-center">
          <Twemoji code={example.image} className="mx-auto h-16 w-16" />
          <ColoredSentence hanzi={example.hanzi} karaoke={karaoke.state} />
          <KaraokeBar progress={karaoke.state.progress} active={karaoke.state.playing} />
          <p className="mt-3 text-base">{text({ vi: example.vi, th: example.th })}</p>
          <button type="button" aria-label={text("Nghe")} data-grammar-example-speak className={`mx-auto mt-3 grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm ${karaoke.state.playing ? "ring-2 ring-[#f59e0b]" : ""}`} onClick={() => {
            speakClip(example.hanzi, progress.muted);
            if (!progress.muted) karaoke.start();
          }}>
            <Volume2 className="h-6 w-6" />
          </button>
        </div>
      </div>
      <button type="button" aria-label={text("Tiếp")} className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 grid h-14 w-14 place-items-center rounded-full bg-[#f5a623] text-2xl font-extrabold text-white shadow-md" onClick={() => {
        karaoke.stop();
        if (index + 1 < examples.length) setIndex(index + 1);
        else onDone();
      }}>›</button>
    </div>
  );
}

export function ChipBreakdown({ info, locale, muted, onSpeak }: { info: GrammarChipInfo; locale: string; muted: boolean; onSpeak: () => void }) {
  const text = useText();
  const usage = locale === "th" && info.usageTh ? info.usageTh : info.usage ? text(info.usage) : "";
  return (
    <div className="mt-3 rounded-2xl border-2 border-[#f5c77a] bg-white px-4 py-3" data-grammar-breakdown>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span lang="zh-Hans" translate="no" data-no-translate className="hanzi text-3xl font-extrabold leading-none text-[#d9482b]">{info.hanzi}</span>
            {info.pinyin ? <span translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin text-lg font-extrabold text-jade">{info.pinyin}</span> : null}
            {info.pos ? <span className="rounded-full bg-[#fff1d6] px-2 py-0.5 text-xs font-extrabold text-[#b8740c]">{text(info.pos)}</span> : null}
          </div>
          <p className="mt-2 text-sm leading-6"><b>{text("Nghĩa")}:</b> {info.meaningParts.map((part) => text(part)).join(", ")}</p>
          {usage ? <p className="mt-1 text-sm leading-6 text-soft"><b className="text-ink">{text("Cách dùng")}:</b> {usage}</p> : null}
          {!usage && info.example ? (
            <p className="mt-1 text-sm leading-6 text-soft">
              <b className="text-ink">{text("Ví dụ")}:</b> <span lang="zh-Hans" translate="no" data-no-translate className="hanzi">{info.example.hanzi}</span> — {text({ vi: info.example.vi, th: info.example.th ?? "" })}
            </p>
          ) : null}
        </div>
        <button type="button" aria-label={text("Nghe")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#fff6ea] shadow-sm" onClick={() => { onSpeak(); speakClip(info.speak, muted); }}>
          <Volume2 className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export function KaraokeBar({ progress, active }: { progress: number; active: boolean }) {
  return (
    <div className="mx-auto mt-4 h-2 w-3/5 overflow-hidden rounded-full bg-[#f3e7d3]" data-karaoke-bar aria-hidden>
      <div className="h-full rounded-full bg-gradient-to-r from-[#0f8f72] via-[#7cc36a] to-[#f5a623] transition-[width] duration-100 ease-linear" style={{ width: `${active ? Math.round(progress * 100) : 0}%` }} />
    </div>
  );
}

const TONE_MARK: Record<string, string[]> = {
  a: ["a", "ā", "á", "ǎ", "à"],
  e: ["e", "ē", "é", "ě", "è"],
  i: ["i", "ī", "í", "ǐ", "ì"],
  o: ["o", "ō", "ó", "ǒ", "ò"],
  u: ["u", "ū", "ú", "ǔ", "ù"],
  v: ["ü", "ǖ", "ǘ", "ǚ", "ǜ"],
};

function markedSyllable(bare: string, tone: number) {
  const text = bare.replace(/v/g, "ü");
  if (!tone) return text;
  const chars = [...text];
  const vowels = chars.map((char, index) => ({ char: char === "ü" ? "v" : char, index })).filter((item) => "aeiouv".includes(item.char));
  if (!vowels.length) return text;
  const target = vowels.find((item) => item.char === "a") ?? vowels.find((item) => item.char === "e") ?? (text.includes("ou") ? vowels.find((item) => item.char === "o") : undefined) ?? vowels[vowels.length - 1];
  chars[target.index] = TONE_MARK[target.char]?.[tone] ?? chars[target.index];
  return chars.join("");
}

export function ColoredSentence({ hanzi, karaoke }: { hanzi: string; karaoke?: { active: number; playing: boolean } }) {
  const cells: { char: string; py: string; tone: number; glossHan: string | null }[] = [];
  for (const part of segmentIntro(hanzi)) {
    const syllables = part.gloss ? splitPinyin(part.gloss.pinyin) : [];
    let han = 0;
    for (const char of part.text) {
      if (!/[\u3400-\u9fff]/.test(char)) {
        cells.push({ char, py: "", tone: 0, glossHan: null });
        continue;
      }
      const syllable = syllables[han];
      const tone = syllable?.tone || toneOf(char);
      cells.push({ char, py: syllable ? markedSyllable(syllable.bare, syllable.tone) : "", tone, glossHan: part.gloss?.hanzi ?? char });
      han += 1;
    }
  }
  const { ordinal } = hanziOrdinals(hanzi);
  const live = Boolean(karaoke?.playing) && (karaoke?.active ?? -1) >= 0;
  return (
    <div className="mt-3 flex flex-wrap items-end justify-center gap-x-1 gap-y-2">
      {cells.map((cell, index) => {
        const color = TONE_COLOR[cell.tone] ?? "#2b2118";
        const k = ordinal.get(index);
        const isActive = live && k !== undefined && k === karaoke!.active;
        const isDone = Boolean(karaoke?.playing) && k !== undefined && (karaoke!.active >= ordinal.size || k < karaoke!.active);
        const body = (
          <>
            <span lang="zh-Hans" translate="no" data-no-translate className="hanzi text-3xl leading-none" style={{ color }}>{cell.char}</span>
            <span translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-1 text-[11px] font-bold leading-none" style={{ color }}>{cell.py}</span>
          </>
        );
        const state = isActive
          ? "bg-[#fef3c7] ring-2 ring-[#f59e0b] -translate-y-0.5 scale-105 shadow-sm"
          : isDone
            ? "bg-[#ecfdf5]"
            : "";
        const motion = "rounded-lg px-1 py-1 transition-all duration-150";
        const entry = cell.glossHan ? lookupGloss(cell.glossHan) : null;
        if (!entry) return <span key={index} data-karaoke={isActive ? "active" : isDone ? "done" : undefined} className={`inline-flex min-w-4 flex-col items-center ${motion} ${state}`}>{body}</span>;
        return <button key={index} type="button" data-karaoke={isActive ? "active" : isDone ? "done" : undefined} className={`dict-lg inline-flex min-w-4 flex-col items-center ${motion} ${state} ${dictTone(entry.hanzi)}`} {...dictPress(entry)}>{body}</button>;
      })}
    </div>
  );
}

type Miss = { id: string; hanzi: string; vi: string; th: string };

type QuizItem =
  | { id: string; kind: "pairs"; mode: "picture" | "audio"; title: string; pairs: { id: string; hanzi: string; vi: string; th: string; image?: string }[]; speak: string }
  | { id: string; kind: "choose"; title: string; prompt: { vi: string; th: string }; options: string[]; answer: string; image?: string; vi: string; th: string }
  | { id: string; kind: "blank"; title: string; before: string; after: string; blanks: string[]; bank: string[]; image?: string; vi: string; th: string; promptVi: string; promptTh: string; full: string };

function reviewPairs(words: CourseWord[]) {
  const pictured = words.filter((word) => word.image);
  const source = (pictured.length >= 2 ? pictured : words).slice(0, 4);
  const showPictures = pictured.length >= 2;
  return source.map((word) => ({
    id: word.id,
    hanzi: word.hanzi,
    vi: word.meaning.vi,
    th: word.meaning.th,
    ...(showPictures && word.image ? { image: word.image } : {}),
  }));
}

function quizItems(words: CourseWord[], lessonId = "l1-00"): QuizItem[] {
  if (studioPack(lessonId)) {
    const pairs = reviewPairs(words);
    const choice = (word: CourseWord, shift: number) => {
      const all = words.map((item) => item.hanzi);
      const start = Math.max(0, all.indexOf(word.hanzi));
      const options = [0, 1, 2, 3].map((step) => all[(start + shift + step) % all.length]);
      return { id: `choose-${word.id}`, kind: "choose" as const, title: "Chọn bản dịch đúng", prompt: { vi: word.meaning.vi, th: word.meaning.th }, options, answer: word.hanzi, image: word.image, vi: word.meaning.vi, th: word.meaning.th };
    };
    const host = words.find((word) => word.examples?.[0]?.hanzi.includes(word.hanzi)) ?? words[0];
    const sample = host?.examples?.[0];
    const at = sample ? sample.hanzi.indexOf(host.hanzi) : -1;
    const bank = words.slice(0, 4).map((word) => word.hanzi);
    const spoken = sample && host ? fillLines(sample.hanzi, host.hanzi, sample.meaning, host.meaning) : null;
    const blank = sample && at >= 0 && host && spoken ? {
      id: "blank",
      kind: "blank" as const,
      title: "Chọn từ điền vào chỗ trống",
      before: sample.hanzi.slice(0, at),
      after: sample.hanzi.slice(at + host.hanzi.length),
      blanks: [host.hanzi],
      bank: bank.includes(host.hanzi) ? bank : [host.hanzi, ...bank].slice(0, 4),
      ...(host.image ? { image: host.image } : {}),
      vi: spoken.full.vi,
      th: spoken.full.th,
      promptVi: spoken.prompt.vi,
      promptTh: spoken.prompt.th,
      full: sample.hanzi,
    } : null;
    return [
      { id: "pic", kind: "pairs", mode: "picture", title: "Chọn cặp tương ứng", pairs, speak: pairs.map((item) => item.hanzi).join("") },
      { id: "audio", kind: "pairs", mode: "audio", title: "Chọn cặp tương ứng", pairs, speak: pairs.map((item) => item.hanzi).join("") },
      ...(words[0] ? [choice(words[0], 0)] : []),
      ...(words[1] ? [choice(words[1], 1)] : []),
      ...(blank ? [blank] : []),
    ];
  }
  if (lessonId === "l1-01") {
    const pairs = reviewPairs(words);
    return [
      { id: "pic", kind: "pairs", mode: "picture", title: "Chọn cặp tương ứng", pairs, speak: pairs.map((item) => item.hanzi).join("") },
      { id: "audio", kind: "pairs", mode: "audio", title: "Chọn cặp tương ứng", pairs, speak: pairs.map((item) => item.hanzi).join("") },
      { id: "choose-wo", kind: "choose", title: "Chọn bản dịch đúng", prompt: { vi: "tôi", th: "ฉัน" }, options: ["我", "你", "他", "她"], answer: "我", image: words.find((word) => word.hanzi === "我")?.image, vi: "tôi", th: "ฉัน" },
      { id: "choose-name", kind: "choose", title: "Chọn bản dịch đúng", prompt: { vi: "tên", th: "ชื่อ" }, options: ["名字", "叫", "是", "你"], answer: "名字", vi: "tên", th: "ชื่อ" },
      { id: "blank", kind: "blank", title: "Chọn từ điền vào chỗ trống", before: "我", after: "小兰。", blanks: ["叫"], bank: ["叫", "是", "你", "名字"], vi: "Tôi tên là Tiểu Lan.", th: "ฉันชื่อเสี่ยวหลาน", promptVi: "Tôi ____ Tiểu Lan.", promptTh: "ฉัน____เสี่ยวหลาน", full: "我叫小兰。" },
    ];
  }
  const pairs = reviewPairs(words);
  const byHan = (hanzi: string) => words.find((word) => word.hanzi === hanzi);
  return [
    { id: "pic", kind: "pairs", mode: "picture", title: "Chọn cặp tương ứng", pairs, speak: pairs.map((item) => item.hanzi).join("") },
    { id: "audio", kind: "pairs", mode: "audio", title: "Chọn cặp tương ứng", pairs, speak: pairs.map((item) => item.hanzi).join("") },
    { id: "choose-ma", kind: "choose", title: "Chọn bản dịch đúng", prompt: { vi: "mẹ (thanh 1)", th: "แม่ (เสียง 1)" }, options: ["妈", "忙", "马", "骂"], answer: "妈", image: byHan("妈")?.image, vi: "mẹ (thanh 1)", th: "แม่ (เสียง 1)" },
    { id: "choose-horse", kind: "choose", title: "Chọn bản dịch đúng", prompt: { vi: "ngựa (thanh 3)", th: "ม้า (เสียง 3)" }, options: ["骂", "马", "忙", "妈"], answer: "马", image: byHan("马")?.image, vi: "ngựa (thanh 3)", th: "ม้า (เสียง 3)" },
    { id: "blank", kind: "blank", title: "Chọn từ điền vào chỗ trống", before: "妈今天很", after: "。", blanks: ["忙"], bank: ["马", "忙", "骂", "妈"], vi: "Hôm nay mẹ rất bận.", th: "วันนี้แม่ยุ่งมาก", promptVi: "Hôm nay mẹ rất ____.", promptTh: "วันนี้แม่____มาก", full: "妈今天很忙。" },
  ];
}

export function IntroQuiz({ words, onFinish, lessonId = "l1-00" }: { words: CourseWord[]; onFinish: (score: number) => number; lessonId?: string }) {
  const text = useText();
  const { progress } = useLearning();
  const points = useLessonScore();
  const items = quizItems(words, lessonId);
  rememberQuizWords(words);
  const [cursor, setCursor] = useState(0);
  const [combo, setCombo] = useState(0);
  const [showCombo, setShowCombo] = useState(0);
  const [solved, setSolved] = useState(false);
  const [barMistakes, setBarMistakes] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrong, setWrong] = useState<Miss[]>([]);
  const [done, setDone] = useState(false);
  const paid = useRef(false);
  const item = items[cursor];

  function complete(mistakes: number, review?: Miss) {
    points.award(mistakes === 0);
    const clean = mistakes === 0;
    const nextCombo = clean ? combo + 1 : 0;
    setCombo(nextCombo);
    if (clean) {
      setCorrectCount((count) => count + 1);
      if (nextCombo >= 2) setShowCombo(nextCombo);
      else setShowCombo(0);
    } else {
      if (review) setWrong((list) => list.some((entry) => entry.id === review.id) ? list : [...list, review]);
      setShowCombo(0);
    }
    setBarMistakes(mistakes);
    playCue("ting", progress.muted);
    setSolved(true);
  }

  function next() {
    stopSpeaking();
    if (cursor + 1 >= items.length) {
      const score = Math.round((correctCount / items.length) * 100);
      if (!paid.current) {
        paid.current = true;
        onFinish(score);
      }
      setDone(true);
      playCue("celebrate", progress.muted);
      return;
    }
    setCursor((value) => value + 1);
    setSolved(false);
    setBarMistakes(0);
  }

  if (done) {
    const score = Math.round((correctCount / items.length) * 100);
    return (
      <div>
        <ScreenHeader title={text("Bài kiểm tra")} back={`/bai/hoc/?id=${lessonId}`} />
        <div className="px-4 pt-4 text-center">
          <p className="text-5xl font-extrabold text-cinnabar">{score}</p>
          <ScoreSummary />
          <h2 className="mt-5 text-left text-lg font-extrabold">{text("Câu sai cần ôn")}</h2>
          {wrong.length === 0 ? <p className="mt-2 text-left text-soft">{text("Không có câu sai.")}</p> : (
            <ul className="mt-2 space-y-2 text-left">
              {wrong.map((item) => (
                <li key={item.id} className="card px-3 py-3">
                  <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-xl">{item.hanzi}</p>
                  <p className="text-sm text-soft">{text({ vi: item.vi, th: item.th })}</p>
                </li>
              ))}
            </ul>
          )}
          <Link href={`/bai/hoc/?id=${lessonId}`} className="mt-4 inline-flex h-12 items-center rounded-full bg-cinnabar px-5 font-extrabold text-white">{text("Về bài học")}</Link>
        </div>
      </div>
    );
  }

  if (!item) return null;
  const review = item.kind === "pairs"
    ? { id: item.id, hanzi: item.pairs.map((pair) => pair.hanzi).join(" "), vi: item.pairs.map((pair) => pair.vi).join(" · "), th: item.pairs.map((pair) => pair.th).join(" · ") }
    : item.kind === "blank"
      ? { id: item.id, hanzi: item.full, vi: item.vi, th: item.th }
      : { id: item.id, hanzi: item.answer, vi: item.vi, th: item.th };

  return (
    <div className="min-h-dvh bg-[#fff6ea] pb-36">
      <ScreenHeader title={text("Bài kiểm tra")} back={`/bai/hoc/?id=${lessonId}`} />
      <div className="flex justify-end px-4"><ScoreHud /></div>
      <div className="px-4">
        <p className="text-sm font-bold text-soft">{text("Câu {n}/{total}", { n: cursor + 1, total: items.length })}</p>
        {item.kind === "pairs" ? <PairQuestion key={item.id} item={item} locked={solved} onMismatch={() => playCue("soft", progress.muted)} onDone={(mistakes) => complete(mistakes, mistakes ? review : undefined)} /> : null}
        {item.kind === "choose" ? <ChooseQuestion key={item.id} item={item} locked={solved} onMiss={() => playCue("soft", progress.muted)} onCorrect={(mistakes) => complete(mistakes, mistakes ? review : undefined)} /> : null}
        {item.kind === "blank" ? <BlankQuestion key={item.id} item={item} locked={solved} onMiss={() => playCue("soft", progress.muted)} onCorrect={(mistakes) => complete(mistakes, mistakes ? review : undefined)} /> : null}
      </div>
      {showCombo >= 2 ? <p key={showCombo} className="combo-pop pointer-events-none fixed top-24 left-1/2 z-50 rounded-full bg-[#f5a623] px-4 py-2 text-lg font-extrabold text-white">{text("Combo x{n}", { n: showCombo })}</p> : null}
      {solved ? <CorrectBar mistakes={barMistakes} replay={item.kind === "blank" ? item.full : item.kind === "choose" ? item.answer : item.pairs.map((pair) => pair.hanzi).join("，")} line={item.kind === "blank" ? { hanzi: item.full, vi: item.vi, th: item.th } : item.kind === "choose" ? { hanzi: item.answer, vi: item.vi, th: item.th } : undefined} onNext={next} /> : null}
    </div>
  );
}

function PairQuestion({ item, locked, onMismatch, onDone }: { item: Extract<QuizItem, { kind: "pairs" }>; locked: boolean; onMismatch: () => void; onDone: (mistakes: number) => void }) {
  const text = useText();
  const { progress } = useLearning();
  const [pick, setPick] = useState<{ side: "l" | "r"; id: string } | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [flash, setFlash] = useState<{ side: "l" | "r"; id: string }[]>([]);
  const mistakes = useRef(0);
  const right = [...item.pairs].reverse();
  const done = matched.length === item.pairs.length;
  function tone(side: "l" | "r", id: string) {
    if (matched.includes(id)) return "bg-jade text-white";
    if (flash.some((entry) => entry.side === side && entry.id === id)) return "pair-shake bg-[#ffd5d0]";
    if (pick?.side === side && pick.id === id) return "bg-[#ffd7a8]";
    return "bg-white";
  }
  function choose(side: "l" | "r", id: string) {
    if (locked || matched.includes(id)) return;
    if (!pick || pick.side === side) {
      setPick({ side, id });
      if (side === "l") speakClip(item.pairs.find((pair) => pair.id === id)?.hanzi ?? "", progress.muted);
      return;
    }
    if (pick.id === id) {
      const next = [...matched, id];
      const word = item.pairs.find((pair) => pair.id === id)?.hanzi ?? "";
      setPick(null);
      const show = () => {
        setMatched(next);
        if (next.length === item.pairs.length) onDone(mistakes.current);
      };
      if (progress.muted || !word) show();
      else speakLine(word, { muted: progress.muted, onEnd: show });
      return;
    }
    mistakes.current += 1;
    setFlash([{ side: pick.side, id: pick.id }, { side, id }]);
    setPick(null);
    onMismatch();
    window.setTimeout(() => setFlash([]), 420);
  }
  return (
    <div className="card mt-3 px-3 py-5">
      <p className="text-center text-sm font-extrabold text-[#c98412]">{text(item.title)}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="grid gap-3">
          {item.pairs.map((pair) => (
            <button key={pair.id} type="button" className={`relative min-h-16 rounded-3xl px-3 py-3 font-extrabold ${tone("l", pair.id)}`} onClick={() => choose("l", pair.id)}>
              {item.mode === "audio" ? <Volume2 className="mx-auto h-7 w-7" /> : <span lang="zh-Hans" translate="no" data-no-translate className="hanzi text-2xl">{pair.hanzi}</span>}
              {done ? <OptionGloss hanzi={pair.hanzi} light={matched.includes(pair.id)} /> : null}
              {matched.includes(pair.id) ? <span className="absolute top-1 right-2 text-sm">✓</span> : null}
            </button>
          ))}
        </div>
        <div className="grid gap-3">
          {right.map((pair) => (
            <button key={pair.id} type="button" className={`relative min-h-16 rounded-3xl px-3 py-3 font-extrabold ${tone("r", pair.id)}`} onClick={() => choose("r", pair.id)}>
              {item.mode === "picture" && pair.image ? <Twemoji code={pair.image} className="mx-auto h-12 w-12" /> : text({ vi: pair.vi, th: pair.th })}
              {matched.includes(pair.id) ? <span className="absolute top-1 right-2 text-sm">✓</span> : null}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ChooseQuestion({ item, locked, onMiss, onCorrect }: { item: Extract<QuizItem, { kind: "choose" }>; locked: boolean; onMiss: () => void; onCorrect: (mistakes: number) => void }) {
  const text = useText();
  const { progress } = useLearning();
  const [dead, setDead] = useState<string[]>([]);
  const [shake, setShake] = useState<string | null>(null);
  const [won, setWon] = useState<string | null>(null);
  function pick(option: string) {
    if (locked || dead.includes(option) || won) return;
    if (option === item.answer) {
      setWon(option);
      onCorrect(dead.length);
      return;
    }
    setShake(option);
    onMiss();
    window.setTimeout(() => {
      setShake(null);
      setDead((list) => list.includes(option) ? list : [...list, option]);
    }, 420);
  }
  return (
    <div className="card mt-3 px-4 py-6 text-center">
      <div className="flex items-center justify-center gap-2">
        <p className="text-sm font-extrabold text-[#c98412]">{text(item.title)}</p>
        <button type="button" aria-label={text("Nghe")} className="grid h-8 w-8 place-items-center rounded-full bg-white" onClick={() => speakClip(item.options.join("，"), progress.muted)}><Volume2 className="h-4 w-4" /></button>
      </div>
      <p className="mt-3 text-xl font-extrabold">{text(item.prompt)}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {item.options.map((option) => {
          const faded = dead.includes(option) && !won;
          const className = won === option ? "bg-jade text-white" : shake === option ? "pair-shake bg-[#ffd5d0] text-cinnabar" : faded ? "bg-white opacity-30" : "bg-white";
          return (
            <button key={option} type="button" disabled={locked || faded || won != null} className={`rounded-2xl px-2 py-3 font-extrabold ${className}`} onClick={() => pick(option)}>
              <span lang="zh-Hans" translate="no" data-no-translate className="hanzi block text-3xl">{option}</span>
              {won ? <OptionGloss hanzi={option} light={won === option} /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function BlankQuestion({ item, locked, onMiss, onCorrect }: { item: Extract<QuizItem, { kind: "blank" }>; locked: boolean; onMiss: () => void; onCorrect: (mistakes: number) => void }) {
  const text = useText();
  const { progress } = useLearning();
  const [filled, setFilled] = useState<string[]>([]);
  const [dead, setDead] = useState<string[]>([]);
  const [shake, setShake] = useState<string | null>(null);
  const done = filled.length === item.blanks.length;
  function place(word: string) {
    if (locked || dead.includes(word) || filled.includes(word) || filled.length >= item.blanks.length) return;
    if (word === item.blanks[filled.length]) {
      const next = [...filled, word];
      setFilled(next);
      if (next.length === item.blanks.length) {
        speakClip(item.full, progress.muted);
        onCorrect(dead.length);
      }
      return;
    }
    setShake(word);
    onMiss();
    window.setTimeout(() => {
      setShake(null);
      setDead((list) => list.includes(word) ? list : [...list, word]);
    }, 420);
  }
  return (
    <div className="card mt-3 px-4 py-6 text-center">
      <p className="text-sm font-extrabold text-[#c98412]">{text(item.title)}</p>
      {item.image ? <Twemoji code={item.image} className="mx-auto mt-3 h-16 w-16" /> : null}
      <div className="mt-3 flex items-center justify-center gap-2">
        <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-2xl leading-snug">
          <DictInline text={item.before} />
          {item.blanks.map((answer, index) => <span key={answer} className={`mx-1 inline-block min-w-10 rounded-lg px-2 ${filled[index] ? "fly-in bg-[#e7f6f1]" : "bg-white"}`}>{filled[index] ? <DictInline text={filled[index]} /> : "____"}</span>)}
          <DictInline text={item.after} />
        </p>
        <button type="button" aria-label={text("Nghe")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white" onClick={() => speakClip(`${item.before}${item.after}`, progress.muted)}><Volume2 className="h-5 w-5" /></button>
      </div>
      <p className="mt-2 text-sm leading-snug text-soft">{text(done ? { vi: item.vi, th: item.th } : { vi: item.promptVi, th: item.promptTh })}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {item.bank.map((word) => {
          const used = dead.includes(word) || filled.includes(word);
          const className = shake === word ? "pair-shake bg-[#ffd5d0] text-cinnabar" : used && !done ? "bg-white opacity-30" : "bg-white";
          return (
            <button key={word} type="button" disabled={locked || (used && !done)} className={`rounded-full px-4 py-2 font-extrabold ${className}`} onClick={() => place(word)}>
              <span lang="zh-Hans" translate="no" data-no-translate className="hanzi text-2xl">{word}</span>
              {done ? <OptionGloss hanzi={word} /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const quizGloss = new Map<string, { py: string; vi: string; th: string }>();

function rememberQuizWords(words: CourseWord[]) {
  quizGloss.clear();
  for (const word of words) {
    quizGloss.set(word.hanzi, {
      py: word.pinyin,
      vi: word.meaning.vi.replace(/\s*\([^)]*\)/g, "").trim(),
      th: word.meaning.th.replace(/\s*\([^)]*\)/g, "").trim(),
    });
  }
}

function OptionGloss({ hanzi, light = false }: { hanzi: string; light?: boolean }) {
  const text = useText();
  const entry = lookupIntro(hanzi);
  const lesson = quizGloss.get(hanzi);
  const py = lesson?.py || entry?.pinyin;
  const vi = lesson?.vi || entry?.vi;
  const th = lesson?.th || entry?.th;
  if (!py || !vi) return null;
  return (
    <span className={`mt-1 block text-xs font-bold leading-tight ${light ? "text-white" : "text-jade"}`}>
      <span translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin">{py}</span>
      <span className={`block font-semibold ${light ? "text-white" : "text-ink"}`}>{text({ vi, th: th || vi })}</span>
    </span>
  );
}

function CorrectBar({ mistakes, replay, line, onNext }: { mistakes: number; replay: string; line?: { hanzi: string; vi: string; th: string }; onNext: () => void }) {
  const text = useText();
  const { progress } = useLearning();
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 bg-jade px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-white">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-extrabold">{text("Chính xác! 🎉")}</p>
          {line ? <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-1 text-2xl leading-snug">{line.hanzi}</p> : null}
          {line ? <p className="mt-1 text-sm leading-snug">{text({ vi: line.vi, th: line.th })}</p> : null}
          {mistakes > 0 ? <p className="mt-1 font-bold">{text("Sai {n} lần", { n: mistakes })}</p> : null}
        </div>
        <button type="button" aria-label={text("Nghe")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/20" onClick={() => speakClip(replay, progress.muted)}><Volume2 className="h-6 w-6" /></button>
      </div>
      <button type="button" className="mt-3 h-12 w-full rounded-full bg-white font-extrabold text-ink" onClick={onNext}>{text("Tiếp tục")}</button>
    </div>
  );
}
