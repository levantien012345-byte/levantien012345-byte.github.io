"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Mic, Pause, Play, Volume2 } from "lucide-react";
import { useText } from "@/i18n/locale";
import { lookupIntro, segmentIntro } from "@/lib/intro-lexicon";
import { scoreReading, splitPinyin } from "@/lib/pinyin-score";
import type { CourseLesson, CourseWord } from "@/lib/level-store";
import { listenChinese, playCue, primeAudio, speakChinese, speakLine, stopSpeaking } from "@/lib/speech";
import { openWordPopup, SoundToggle } from "./lesson-flow";
import { ScreenHeader, useLearning } from "./providers";

type Speaker = "mom" | "child";

type DialogueLine = {
  speaker: Speaker;
  hanzi: string;
  pinyin: string;
  vi: string;
  th: string;
};

const DIALOGUE: DialogueLine[] = [
  { speaker: "child", hanzi: "妈，早饭好了。", pinyin: "Mā, zǎofàn hǎo le.", vi: "Mẹ ơi, cơm sáng xong rồi.", th: "แม่ ข้าวเช้าพร้อมแล้ว" },
  { speaker: "mom", hanzi: "我不吃太麻的菜。", pinyin: "Wǒ bù chī tài má de cài.", vi: "Tôi không ăn món quá cay tê.", th: "ฉันไม่กินกับข้าวที่เผ็ดชาเกินไป" },
  { speaker: "child", hanzi: "妈，手麻吗？", pinyin: "Mā, shǒu má ma?", vi: "Mẹ ơi, tay tê không?", th: "แม่ มือชาไหม?" },
  { speaker: "mom", hanzi: "手麻，休息一下。", pinyin: "Shǒu má, xiūxi yíxià.", vi: "Tay tê, nghỉ một chút.", th: "มือชา พักสักครู่" },
  { speaker: "child", hanzi: "去看马吧。", pinyin: "Qù kàn mǎ ba.", vi: "Đi xem ngựa đi.", th: "ไปดูม้ากันเถอะ" },
  { speaker: "mom", hanzi: "这匹马的腿麻了。", pinyin: "Zhè pǐ mǎ de tuǐ má le.", vi: "Chân con ngựa này tê rồi.", th: "ขาม้าตัวนี้ชาแล้ว" },
  { speaker: "child", hanzi: "妈很少骂我。", pinyin: "Mā hěn shǎo mà wǒ.", vi: "Mẹ hiếm khi mắng tôi.", th: "แม่ไม่ค่อยด่าฉัน" },
  { speaker: "mom", hanzi: "不要骂马。", pinyin: "Búyào mà mǎ.", vi: "Đừng mắng ngựa.", th: "อย่าด่าม้า" },
];

const RATES = [0.75, 1, 1.25];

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

export function IntroDialogue({ onDone }: { onDone: () => void }) {
  const text = useText();
  const { progress } = useLearning();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(true);
  const [showPinyin, setShowPinyin] = useState(false);
  const [showVi, setShowVi] = useState(true);
  const [rateIndex, setRateIndex] = useState(1);
  const [role, setRole] = useState<Speaker | null>(null);
  const [listening, setListening] = useState(false);
  const [tries, setTries] = useState(0);
  const [score, setScore] = useState<number | null>(null);
  const [praise, setPraise] = useState("");
  const [revealed, setRevealed] = useState(0);
  const [lineDone, setLineDone] = useState(false);
  const [log, setLog] = useState<DialogueLine[]>([]);
  const stop = useRef<(() => void) | null>(null);
  const token = useRef(0);
  const pausedRef = useRef(true);
  const roleRef = useRef<Speaker | null>(null);
  const rateRef = useRef(RATES[1]);
  const mutedRef = useRef(progress.muted);
  mutedRef.current = progress.muted;
  const line = DIALOGUE[index];
  const mine = role != null && line.speaker === role;

  function stopAudio() {
    stop.current?.();
    stop.current = null;
    stopSpeaking();
  }

  function playAt(next: number) {
    const run = ++token.current;
    const spoken = DIALOGUE[next];
    if (!spoken) {
      stopAudio();
      onDone();
      return;
    }
    setIndex(next);
    setRevealed(0);
    setLineDone(false);
    setTries(0);
    setScore(null);
    setPraise("");
    if (next > 0) setLog((current) => current[current.length - 1]?.hanzi === DIALOGUE[next - 1].hanzi ? current : [...current, DIALOGUE[next - 1]]);
    stopAudio();
    if (roleRef.current && spoken.speaker === roleRef.current) return;
    if (pausedRef.current) return;
    stop.current = speakLine(spoken.hanzi, {
      muted: mutedRef.current,
      rate: rateRef.current,
      onReveal: setRevealed,
      onEnd: () => {
        if (token.current !== run) return;
        setLineDone(true);
        window.setTimeout(() => {
          if (token.current === run && !pausedRef.current) playAt(next + 1);
        }, 1100);
      },
    });
  }

  useEffect(() => () => {
    stop.current?.();
    stopSpeaking();
  }, []);

  function resume() {
    primeAudio();
    pausedRef.current = false;
    setPaused(false);
    playAt(index);
  }

  function pause() {
    pausedRef.current = true;
    setPaused(true);
    stopAudio();
  }

  async function gradeRole() {
    if (listening || !mine) return;
    primeAudio();
    stopAudio();
    setListening(true);
    try {
      const heard = await listenChinese();
      if (!heard.ok) {
        setPraise(heard.reason === "denied" ? "Chưa được dùng micro. Bạn có thể bỏ qua thẻ này." : "Máy này không nhận được giọng nói. Bạn có thể bỏ qua thẻ này.");
        playAt(index + 1);
        return;
      }
      const result = scoreReading(line.hanzi, heard.alternatives);
      const nextTries = tries + 1;
      setTries(nextTries);
      setScore(result.score);
      setPraise(result.score >= 90 ? "Tuyệt quá!" : result.score >= 70 ? "Tốt lắm!" : result.score >= 40 ? "Đạt rồi, cố thêm chút nhé" : "Gần được rồi");
      playCue(result.score >= 90 ? "jingle" : result.score >= 40 ? "ting" : "soft", progress.muted);
      if (result.score >= 40 || nextTries >= 3) {
        const run = token.current;
        window.setTimeout(() => {
          if (token.current === run) playAt(index + 1);
        }, 700);
      }
    } finally {
      setListening(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#fff6ea] pb-28">
      <ScreenHeader title={text("Bài khóa")} back="/bai/hoc/?id=l1-00" />
      <div className="flex flex-wrap items-center justify-end gap-2 px-3">
        <button type="button" aria-label={paused ? text("Học tiếp") : text("Tạm dừng")} className="grid h-10 w-10 place-items-center rounded-full bg-white" onClick={() => (paused ? resume() : pause())}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}</button>
        <button type="button" aria-pressed={showPinyin} aria-label={showPinyin ? text("Ẩn phiên âm") : text("Hiện phiên âm")} className={`grid h-10 w-10 place-items-center rounded-full text-xs font-extrabold ${showPinyin ? "bg-ink text-white" : "bg-white"}`} onClick={() => setShowPinyin((value) => !value)}>pī</button>
        <button type="button" aria-pressed={showVi} aria-label={showVi ? text("Ẩn nghĩa") : text("Hiện nghĩa")} className={`grid h-10 w-10 place-items-center rounded-full text-xs font-extrabold ${showVi ? "bg-ink text-white" : "bg-white"}`} onClick={() => setShowVi((value) => !value)}>中A</button>
        <button type="button" aria-label={text("Tốc độ")} className="grid h-10 min-w-10 place-items-center rounded-full bg-white px-2 text-xs font-extrabold" onClick={() => {
          const next = (rateIndex + 1) % RATES.length;
          setRateIndex(next);
          rateRef.current = RATES[next];
          if (!pausedRef.current) playAt(index);
        }}>{RATES[rateIndex]}x</button>
        <button type="button" aria-pressed={role != null} aria-label={text("Đóng vai")} className={`h-10 rounded-full px-3 text-xs font-extrabold ${role ? "bg-cinnabar text-white" : "bg-white"}`} onClick={() => {
          const next = role == null ? "child" : role === "child" ? "mom" : null;
          roleRef.current = next;
          setRole(next);
          if (!pausedRef.current) playAt(index);
        }}>{role == null ? text("Đóng vai") : role === "mom" ? "妈" : "小孩"}</button>
        <SoundToggle />
      </div>
      <Scene talking={paused || mine ? null : line.speaker} />
      <div className="px-4 pt-3 text-center">
        {log.length ? (
          <div className="mb-3 max-h-24 space-y-1 overflow-y-auto text-left">
            {log.map((item) => (
              <p key={item.hanzi} className="text-sm leading-5 text-soft"><span className="hanzi text-ink">{item.hanzi}</span> {showVi ? text({ vi: item.vi, th: item.th }) : ""}</p>
            ))}
          </div>
        ) : null}
        <p className="text-xs font-extrabold text-[#c98412]">{line.speaker === "mom" ? "妈" : "小孩"} · {index + 1}/{DIALOGUE.length}</p>
        <Karaoke text={line.hanzi} revealed={mine ? 99 : revealed} />
        {showPinyin && (lineDone || mine) ? <p className="mt-2 font-bold text-jade">{line.pinyin}</p> : null}
        {showVi && (lineDone || mine) ? <p className="mt-1 text-soft">{text({ vi: line.vi, th: line.th })}</p> : null}
        {mine ? (
          <div className="mt-4">
            <p className="text-sm font-extrabold text-cinnabar">{text("Đến lượt bạn")}</p>
            <button type="button" aria-label={text("Mic")} disabled={listening} className={`mx-auto mt-2 grid h-14 w-14 place-items-center rounded-full text-white ${listening ? "animate-pulse bg-cinnabar" : "bg-jade"}`} onClick={() => void gradeRole()}>
              <Mic className="h-7 w-7" />
            </button>
            {praise ? <p className="mt-2 text-sm font-extrabold">{score != null ? `${text("{score} điểm", { score })} · ` : ""}{text(praise)}</p> : null}
          </div>
        ) : null}
      </div>
      <button type="button" aria-label={text("Tiếp")} className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 grid h-14 w-14 place-items-center rounded-full bg-[#f5a623] text-2xl font-extrabold text-white shadow-md" onClick={() => { pausedRef.current = false; setPaused(false); playAt(index + 1); }}>›</button>
    </div>
  );
}

function Karaoke({ text: value, revealed }: { text: string; revealed: number }) {
  let seen = 0;
  return (
    <p className="hanzi mt-3 min-h-12 text-3xl leading-snug">
      {segmentIntro(value).map((part, index) => {
        const body = [...part.text].map((char) => {
          const han = /[\u3400-\u9fff]/.test(char);
          if (han) seen += 1;
          const gate = seen;
          if (gate === 0 || gate > revealed) return null;
          return <span key={`${index}-${char}-${gate}`} className={han && gate === revealed ? "karaoke-on" : ""}>{char}</span>;
        });
        if (body.every((node) => node == null)) return null;
        if (!part.gloss) return <span key={index}>{body}</span>;
        return (
          <button key={index} type="button" data-dict-word={part.gloss.hanzi} className="rounded px-0.5" onClick={() => openWordPopup(part.gloss!)}>{body}</button>
        );
      })}
    </p>
  );
}

function Scene({ talking }: { talking: Speaker | null }) {
  return (
    <div className="relative mx-4 mt-3 h-64 overflow-hidden rounded-3xl bg-[#d7f3e8]">
      <div className="absolute inset-x-0 bottom-0 h-16 bg-[#f3d7a1]" />
      <div className="absolute top-4 right-6 h-16 w-20 rounded-xl bg-[#fff6ea]">
        <div className="absolute inset-2 rounded-lg bg-[#9fd7ef]" />
      </div>
      <Horse className="absolute right-4 bottom-8 h-16 w-16" />
      <Actor who="mom" talking={talking === "mom"} className="absolute bottom-6 left-8" />
      <Actor who="child" talking={talking === "child"} className="absolute bottom-6 left-36 scale-90" />
    </div>
  );
}

function Actor({ who, talking, className }: { who: Speaker; talking: boolean; className?: string }) {
  const dress = who === "mom" ? "#E23D2B" : "#F5A623";
  return (
    <svg viewBox="0 0 120 170" className={`h-40 w-28 ${className ?? ""}`} aria-hidden>
      <rect x="34" y="78" width="52" height="70" rx="22" fill={dress} />
      <circle cx="60" cy="48" r="28" fill="#f6d2b0" />
      {who === "mom" ? <circle cx="60" cy="18" r="12" fill="#3a2418" /> : <path d="M36 40 Q60 16 84 40" fill="#3a2418" />}
      <g className="actor-blink">
        <ellipse cx="48" cy="48" rx="4" ry="5" fill="#2b2118" />
        <ellipse cx="72" cy="48" rx="4" ry="5" fill="#2b2118" />
      </g>
      <ellipse cx="60" cy="64" rx="8" ry="5" fill="#c9847a" className={talking ? "actor-talk" : ""} />
    </svg>
  );
}

function Horse({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 72" className={className} aria-hidden>
      <path d="M16 34c-8 4-10 14-2 16" fill="none" stroke="#6b3f22" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="42" cy="40" rx="22" ry="13" fill="#8a5a32" />
      <path d="M58 34c6-12 16-18 22-12 1 8-6 14-14 18z" fill="#8a5a32" />
      <ellipse cx="80" cy="22" rx="11" ry="8" fill="#8a5a32" />
      <path d="M72 16l3-10 7 8z" fill="#6b3f22" />
      <circle cx="84" cy="20" r="1.6" fill="#2b2118" />
      <rect x="26" y="48" width="5" height="16" rx="2" fill="#6b3f22" />
      <rect x="36" y="48" width="5" height="16" rx="2" fill="#6b3f22" />
      <rect x="48" y="48" width="5" height="16" rx="2" fill="#6b3f22" />
      <rect x="58" y="46" width="5" height="18" rx="2" fill="#6b3f22" />
    </svg>
  );
}

const GRAMMAR = [
  { hanzi: "妈麻马骂", vi: "mẹ, gai, ngựa, mắng — cùng âm, khác thanh", th: "แม่, ป่าน, ม้า, ด่า — เสียงเดียวกัน คนละวรรณยุกต์", image: "1f4ac" },
  { hanzi: "妈不吃太麻的菜。", vi: "Mẹ không ăn món quá cay tê.", th: "แม่ไม่กินกับข้าวที่เผ็ดชาเกินไป", image: "1f336" },
];

const TONES = [
  { tone: 1, label: "Thanh 1", hint: "cao, bằng" },
  { tone: 2, label: "Thanh 2", hint: "đi lên" },
  { tone: 3, label: "Thanh 3", hint: "hạ rồi nâng" },
  { tone: 4, label: "Thanh 4", hint: "đi xuống" },
];

export function IntroGrammar({ onDone }: { onDone: () => void }) {
  const text = useText();
  const { progress } = useLearning();
  const [index, setIndex] = useState(0);
  const example = GRAMMAR[index];
  return (
    <div className="min-h-dvh bg-[#fff6ea] pb-28">
      <ScreenHeader title={text("Ngữ pháp")} back="/bai/hoc/?id=l1-00" />
      <div className="px-4">
        <p className="text-sm font-extrabold text-[#c98412]">{text("Cấu trúc")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {TONES.map((chip) => (
            <span key={chip.tone} className="rounded-full px-3 py-2 text-sm font-extrabold text-white" style={{ background: TONE_COLOR[chip.tone] }}>
              {text(chip.label)} · {text(chip.hint)}
            </span>
          ))}
        </div>
        <p className="mt-5 text-sm font-extrabold text-[#c98412]">{text("Ví dụ")} · {index + 1}/{GRAMMAR.length}</p>
        <div className="card mt-2 px-4 py-5 text-center">
          <img src={`/icons/twemoji/${example.image}.svg`} alt="" width={72} height={72} className="mx-auto h-16 w-16" />
          <ColoredSentence hanzi={example.hanzi} />
          <p className="mt-3 text-base">{text({ vi: example.vi, th: example.th })}</p>
          <button type="button" aria-label={text("Nghe")} className="mx-auto mt-3 grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm" onClick={() => speakChinese(example.hanzi, progress.muted)}>
            <Volume2 className="h-6 w-6" />
          </button>
        </div>
      </div>
      <button type="button" aria-label={text("Tiếp")} className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 grid h-14 w-14 place-items-center rounded-full bg-[#f5a623] text-2xl font-extrabold text-white shadow-md" onClick={() => {
        if (index + 1 < GRAMMAR.length) setIndex(index + 1);
        else onDone();
      }}>›</button>
    </div>
  );
}

function ColoredSentence({ hanzi }: { hanzi: string }) {
  return (
    <p className="hanzi mt-3 text-3xl leading-snug">
      {segmentIntro(hanzi).map((part, index) => {
        const syllables = part.gloss ? splitPinyin(part.gloss.pinyin) : [];
        let han = 0;
        const body = [...part.text].map((char, charIndex) => {
          if (!/[\u3400-\u9fff]/.test(char)) return <span key={charIndex}>{char}</span>;
          const tone = syllables[han]?.tone || toneOf(char);
          han += 1;
          return <span key={charIndex} style={{ color: TONE_COLOR[tone] ?? "#2b2118" }}>{char}</span>;
        });
        if (!part.gloss) return <span key={index}>{body}</span>;
        return <button key={index} type="button" data-dict-word={part.gloss.hanzi} className="rounded px-0.5" onClick={() => openWordPopup(part.gloss!)}>{body}</button>;
      })}
    </p>
  );
}

type Miss = { hanzi: string; vi: string; th: string };

type QuizItem =
  | { id: string; kind: "pairs"; mode: "picture" | "audio"; title: string; pairs: { id: string; hanzi: string; vi: string; th: string; image?: string }[]; speak: string }
  | { id: string; kind: "choose"; title: string; prompt: { vi: string; th: string }; options: string[]; answer: string; image?: string; vi: string; th: string }
  | { id: string; kind: "blank"; title: string; before: string; after: string; blanks: string[]; bank: string[]; image: string; vi: string; th: string; full: string };

function quizItems(words: CourseWord[]): QuizItem[] {
  const pairs = words.slice(0, 4).map((word) => ({ id: word.id, hanzi: word.hanzi, vi: word.meaning.vi, th: word.meaning.th, image: word.image }));
  const byHan = (hanzi: string) => words.find((word) => word.hanzi === hanzi);
  return [
    { id: "pic", kind: "pairs", mode: "picture", title: "Chọn cặp tương ứng", pairs, speak: pairs.map((item) => item.hanzi).join("") },
    { id: "audio", kind: "pairs", mode: "audio", title: "Chọn cặp tương ứng", pairs, speak: pairs.map((item) => item.hanzi).join("") },
    { id: "choose-ma", kind: "choose", title: "Chọn bản dịch đúng", prompt: { vi: "mẹ (thanh 1)", th: "แม่ (เสียง 1)" }, options: ["妈", "麻", "马", "骂"], answer: "妈", image: byHan("妈")?.image, vi: "mẹ (thanh 1)", th: "แม่ (เสียง 1)" },
    { id: "choose-horse", kind: "choose", title: "Chọn bản dịch đúng", prompt: { vi: "ngựa (thanh 3)", th: "ม้า (เสียง 3)" }, options: ["骂", "马", "麻", "妈"], answer: "马", image: byHan("马")?.image, vi: "ngựa (thanh 3)", th: "ม้า (เสียง 3)" },
    { id: "blank", kind: "blank", title: "Chọn từ điền vào chỗ trống", before: "妈不吃太", after: "的菜。", blanks: ["麻"], bank: ["马", "麻", "骂", "妈"], image: "1f336", vi: "Mẹ không ăn món quá cay tê.", th: "แม่ไม่กินกับข้าวที่เผ็ดชาเกินไป", full: "妈不吃太麻的菜。" },
  ];
}

export function IntroQuiz({ words, onFinish }: { words: CourseWord[]; onFinish: (score: number) => number }) {
  const text = useText();
  const { progress, grantXu } = useLearning();
  const items = quizItems(words);
  const [cursor, setCursor] = useState(0);
  const [misses, setMisses] = useState(0);
  const [notice, setNotice] = useState("");
  const [combo, setCombo] = useState(0);
  const [showCombo, setShowCombo] = useState(0);
  const [solved, setSolved] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrong, setWrong] = useState<Miss[]>([]);
  const [done, setDone] = useState(false);
  const [gained, setGained] = useState(0);
  const [pairsReady, setPairsReady] = useState(false);
  const paid = useRef(false);
  const item = items[cursor];

  function succeed(miss?: Miss) {
    const nextCombo = miss ? 0 : combo + 1;
    setCombo(nextCombo);
    if (!miss) {
      setCorrectCount((count) => count + 1);
      if (item.kind !== "pairs") playCue("ting", progress.muted);
      if (nextCombo >= 2) setShowCombo(nextCombo);
      else setShowCombo(0);
    } else {
      setWrong((list) => [...list, miss]);
      playCue("soft", progress.muted);
      setShowCombo(0);
    }
    setSolved(true);
  }

  function failOnce(miss: Miss) {
    const next = misses + 1;
    setMisses(next);
    if (next >= 2) succeed(miss);
    else {
      playCue("soft", progress.muted);
      setNotice(text("Sai, thử lại"));
    }
  }

  function next() {
    stopSpeaking();
    if (cursor + 1 >= items.length) {
      const score = Math.round((correctCount / items.length) * 100);
      const xu = correctCount;
      if (!paid.current) {
        paid.current = true;
        onFinish(score);
        if (xu > 0) grantXu(xu);
        setGained(xu);
      }
      setDone(true);
      playCue("celebrate", progress.muted);
      return;
    }
    setCursor((value) => value + 1);
    setMisses(0);
    setNotice("");
    setSolved(false);
    setPairsReady(false);
  }

  if (done) {
    const score = Math.round((correctCount / items.length) * 100);
    return (
      <div>
        <ScreenHeader title={text("Bài kiểm tra")} back="/bai/hoc/?id=l1-00" />
        <div className="px-4 pt-4 text-center">
          <p className="text-5xl font-extrabold text-cinnabar">{score}</p>
          <p className="mt-1 font-extrabold">{text("Nhận {n} xu", { n: gained })}</p>
          <h2 className="mt-5 text-left text-lg font-extrabold">{text("Câu sai cần ôn")}</h2>
          {wrong.length === 0 ? <p className="mt-2 text-left text-soft">{text("Không có câu sai.")}</p> : (
            <ul className="mt-2 space-y-2 text-left">
              {wrong.map((item) => (
                <li key={item.hanzi} className="card px-3 py-3">
                  <p className="hanzi text-xl">{item.hanzi}</p>
                  <p className="text-sm text-soft">{text({ vi: item.vi, th: item.th })}</p>
                </li>
              ))}
            </ul>
          )}
          <Link href="/bai/hoc/?id=l1-00" className="mt-4 inline-flex h-12 items-center rounded-full bg-cinnabar px-5 font-extrabold text-white">{text("Về bài học")}</Link>
        </div>
      </div>
    );
  }

  if (!item) return null;
  const sheet = solved && item.kind !== "pairs" ? (
    <QuizSheet
      hanzi={item.kind === "blank" ? item.full : item.answer}
      vi={item.vi}
      th={item.th}
      image={item.image}
      onNext={next}
    />
  ) : null;

  return (
    <div className="min-h-dvh bg-[#fff6ea] pb-36">
      <ScreenHeader title={text("Bài kiểm tra")} back="/bai/hoc/?id=l1-00" />
      <div className="px-4">
        <p className="text-sm font-bold text-soft">{text("Câu {n}/{total}", { n: cursor + 1, total: items.length })}</p>
        {item.kind === "pairs" ? <PairQuestion key={item.id} item={item} locked={pairsReady} onMismatch={() => playCue("soft", progress.muted)} onDone={() => {
          const nextCombo = combo + 1;
          setCombo(nextCombo);
          setCorrectCount((count) => count + 1);
          if (nextCombo >= 2) setShowCombo(nextCombo);
          setPairsReady(true);
        }} /> : null}
        {item.kind === "pairs" && pairsReady ? <button type="button" className="mt-4 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white" onClick={next}>{text("Tiếp tục")}</button> : null}
        {item.kind === "choose" ? <ChooseQuestion key={item.id} item={item} locked={solved} notice={notice} onPick={(ok) => ok ? succeed() : failOnce({ hanzi: item.answer, vi: item.vi, th: item.th })} /> : null}
        {item.kind === "blank" ? <BlankQuestion key={item.id} item={item} locked={solved} notice={notice} onResult={(ok) => ok ? succeed() : failOnce({ hanzi: item.full, vi: item.vi, th: item.th })} /> : null}
      </div>
      {showCombo >= 2 ? <p key={showCombo} className="combo-pop pointer-events-none fixed top-24 left-1/2 z-50 rounded-full bg-[#f5a623] px-4 py-2 text-lg font-extrabold text-white">{text("Combo x{n}", { n: showCombo })}</p> : null}
      {sheet}
    </div>
  );
}

function PairQuestion({ item, locked, onMismatch, onDone }: { item: Extract<QuizItem, { kind: "pairs" }>; locked: boolean; onMismatch: () => void; onDone: () => void }) {
  const text = useText();
  const { progress } = useLearning();
  const [pick, setPick] = useState<{ side: "l" | "r"; id: string } | null>(null);
  const [gone, setGone] = useState<string[]>([]);
  const [flash, setFlash] = useState<{ side: "l" | "r"; id: string }[]>([]);
  const right = [...item.pairs].reverse();
  function choose(side: "l" | "r", id: string) {
    if (locked || gone.includes(id)) return;
    if (!pick || pick.side === side) {
      setPick({ side, id });
      if (item.mode === "audio" && side === "l") speakChinese(item.pairs.find((pair) => pair.id === id)?.hanzi ?? "", progress.muted);
      return;
    }
    if (pick.id === id) {
      const next = [...gone, id];
      setGone(next);
      setPick(null);
      playCue("ting", progress.muted);
      if (next.length === item.pairs.length) onDone();
      return;
    }
    setFlash([{ side: pick.side, id: pick.id }, { side, id }]);
    setPick(null);
    onMismatch();
    window.setTimeout(() => setFlash([]), 380);
  }
  return (
    <div className="card mt-3 px-3 py-5">
      <p className="text-center text-sm font-extrabold text-[#c98412]">{text(item.title)}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="grid gap-3">
          {item.pairs.filter((pair) => !gone.includes(pair.id)).map((pair) => (
            <button key={pair.id} type="button" className={`min-h-16 rounded-3xl px-3 py-3 font-extrabold ${flash.some((item) => item.side === "l" && item.id === pair.id) ? "pair-shake bg-[#ffd5d0]" : pick?.side === "l" && pick.id === pair.id ? "bg-[#ffd7a8]" : "bg-white"}`} onClick={() => choose("l", pair.id)}>
              {item.mode === "audio" ? <Volume2 className="mx-auto h-7 w-7" /> : <span className="hanzi text-2xl">{pair.hanzi}</span>}
            </button>
          ))}
        </div>
        <div className="grid gap-3">
          {right.filter((pair) => !gone.includes(pair.id)).map((pair) => (
            <button key={pair.id} type="button" className={`min-h-16 rounded-3xl px-3 py-3 font-extrabold ${flash.some((item) => item.side === "r" && item.id === pair.id) ? "pair-shake bg-[#ffd5d0]" : pick?.side === "r" && pick.id === pair.id ? "bg-[#ffd7a8]" : "bg-white"}`} onClick={() => choose("r", pair.id)}>
              {item.mode === "picture" && pair.image ? <img src={`/icons/twemoji/${pair.image}.svg`} alt="" className="mx-auto h-12 w-12" /> : text({ vi: pair.vi, th: pair.th })}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ChooseQuestion({ item, locked, notice, onPick }: { item: Extract<QuizItem, { kind: "choose" }>; locked: boolean; notice: string; onPick: (ok: boolean) => void }) {
  const text = useText();
  return (
    <div className="card mt-3 px-4 py-6 text-center">
      <p className="text-sm font-extrabold text-[#c98412]">{text(item.title)}</p>
      <p className="mt-3 text-xl font-extrabold">{text(item.prompt)}</p>
      {notice ? <p className="mt-2 font-extrabold text-cinnabar">{notice}</p> : null}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {item.options.map((option) => (
          <button key={option} type="button" disabled={locked} className="hanzi rounded-2xl bg-white py-4 text-3xl font-extrabold" onClick={() => onPick(option === item.answer)}>{option}</button>
        ))}
      </div>
    </div>
  );
}

function BlankQuestion({ item, locked, notice, onResult }: { item: Extract<QuizItem, { kind: "blank" }>; locked: boolean; notice: string; onResult: (ok: boolean) => void }) {
  const text = useText();
  const [filled, setFilled] = useState<string[]>([]);
  const [round, setRound] = useState(0);
  const used = new Set(filled);
  function place(word: string) {
    if (locked || used.has(word) || filled.length >= item.blanks.length) return;
    const next = [...filled, word];
    setFilled(next);
    if (next.length === item.blanks.length) {
      const ok = next.every((value, index) => value === item.blanks[index]);
      if (ok) onResult(true);
      else {
        setFilled([]);
        setRound((value) => value + 1);
        onResult(false);
      }
    }
  }
  return (
    <div className="card mt-3 px-4 py-6 text-center">
      <p className="text-sm font-extrabold text-[#c98412]">{text(item.title)}</p>
      <img src={`/icons/twemoji/${item.image}.svg`} alt="" className="mx-auto mt-3 h-16 w-16" />
      <p className="hanzi mt-3 text-2xl leading-snug">
        {item.before}
        {item.blanks.map((_, index) => <span key={`${round}-${index}`} className={`mx-1 inline-block min-w-10 rounded-lg px-2 ${filled[index] ? "fly-in bg-[#e7f6f1]" : "bg-white"}`}>{filled[index] ?? "____"}</span>)}
        {item.after}
      </p>
      <p className="mt-2 text-soft">{text({ vi: item.vi, th: item.th })}</p>
      {notice ? <p className="mt-2 font-extrabold text-cinnabar">{notice}</p> : null}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {item.bank.map((word) => (
          <button key={word} type="button" disabled={locked || used.has(word)} className="hanzi rounded-full bg-white px-4 py-2 text-2xl font-extrabold disabled:opacity-30" onClick={() => place(word)}>{word}</button>
        ))}
      </div>
    </div>
  );
}

function QuizSheet({ hanzi, vi, th, image, onNext }: { hanzi: string; vi: string; th: string; image?: string; onNext: () => void }) {
  const text = useText();
  const { progress } = useLearning();
  useEffect(() => {
    const timer = window.setTimeout(() => speakChinese(hanzi.replace(/\s/g, ""), progress.muted), 200);
    return () => {
      window.clearTimeout(timer);
      stopSpeaking();
    };
  }, [hanzi, progress.muted]);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 bg-jade px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-white">
      <p className="text-lg font-extrabold">{text("Đáp án đúng là:")}</p>
      <div className="mt-2 flex items-center gap-3">
        {image ? <img src={`/icons/twemoji/${image}.svg`} alt="" className="h-14 w-14" /> : null}
        <div>
          <p className="hanzi text-2xl">{hanzi}</p>
          <p>{text({ vi, th })}</p>
        </div>
        <button type="button" aria-label={text("Nghe")} className="ml-auto grid h-12 w-12 place-items-center rounded-full bg-white/20" onClick={() => speakChinese(hanzi.replace(/\s/g, ""), progress.muted)}><Volume2 className="h-6 w-6" /></button>
      </div>
      <button type="button" className="mt-3 h-12 w-full rounded-full bg-white font-extrabold text-ink" onClick={onNext}>{text("Tiếp tục")}</button>
    </div>
  );
}
