"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, Play, Square, Volume2 } from "lucide-react";
import { useLocale, useText } from "@/i18n/locale";
import { format } from "@/i18n";
import { BEGINNER_INTRO_TEXT } from "@/lib/beginner-intro-text";
import { translateNameToChinese } from "@/lib/chinese-name";
import {
  INTRO_FINALS,
  INTRO_INITIALS,
  STEP1_SEQUENCE,
  STEP2_SEQUENCE,
  finalClipName,
  playIntroSequence,
  preloadIntroAudio,
  preloadNameAudio,
  step3Sequence,
  stopIntroAudio,
  unlockIntroAudio,
  type KaraokeItem,
} from "@/lib/intro-audio";
import { useLearning } from "./providers";
import { Mascot } from "./mascot";
import { Button } from "./ui/button";

/**
 * v30: 3-step Beginner Foundation Intro, shown right after ProfileSetup for new learners and
 * reopenable from Profile.
 * v31: every step auto-reads with pre-recorded native Mandarin MP3s (/audio/intro/) and lights up each
 * card / pill / tile karaoke-style while it plays. Every pill and tile is also tappable to hear it alone.
 *
 * Template for other language apps: the target-language content lives in the DATA block below
 * (formula cards, tone cards, sentence blocks). The screen only renders that data, so another
 * language app swaps the data (e.g. the alphabet, stress, "My name is …") and keeps the flow.
 *
 * Every hanzi / pinyin span and the learner's own name carries data-no-translate + lang="zh-Hans"
 * (names: data-no-translate) so the DOM translation fallback never rewrites them.
 */

// ---------------------------------------------------------------- DATA (Chinese)
const FORMULAS = [
  { initial: "n", final: "ǐ", pinyin: "nǐ", hanzi: "你", meaning: "bạn", clip: "ni" },
  { initial: "h", final: "ǎo", pinyin: "hǎo", hanzi: "好", meaning: "tốt, khỏe", clip: "hao" },
  { initial: "m", final: "ā", pinyin: "mā", hanzi: "妈", meaning: "mẹ", clip: "ma1" },
];

const INITIALS = INTRO_INITIALS;
const FINALS = INTRO_FINALS;

const TONES = [
  { tone: 1, pinyin: "mā", hanzi: "妈", meaning: "mẹ", label: "Thanh 1 · ngang", mark: "ˉ", path: "M6 12 H58", clip: "ma1" },
  { tone: 2, pinyin: "má", hanzi: "麻", meaning: "cây gai", label: "Thanh 2 · đi lên", mark: "ˊ", path: "M6 30 L58 8", clip: "ma2" },
  { tone: 3, pinyin: "mǎ", hanzi: "马", meaning: "ngựa", label: "Thanh 3 · xuống rồi lên", mark: "ˇ", path: "M6 10 Q20 40 34 32 Q46 26 58 8", clip: "ma3" },
  { tone: 4, pinyin: "mà", hanzi: "骂", meaning: "mắng", label: "Thanh 4 · đi xuống", mark: "ˋ", path: "M6 6 L58 32", clip: "ma4" },
];

const BLOCK_WO = { hanzi: "我", pinyin: "wǒ", meaning: "Tôi" };
const BLOCK_JIAO = { hanzi: "叫", pinyin: "jiào", meaning: "tên là" };
const GREETING = { hanzi: "你好", pinyin: "nǐ hǎo", meaning: "Xin chào" };
// ---------------------------------------------------------------------------------

const STEP_TITLES = ["Chữ cái & cách đọc", "4 thanh điệu", "Ghép câu đầu tiên: “Tôi tên là …”"];

function Zh({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span lang="zh-Hans" translate="no" data-no-translate className={className}>
      {children}
    </span>
  );
}

function Speaker({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={"grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#fff1e4] text-cinnabar " + className}>
      <Volume2 className="h-4 w-4" />
    </span>
  );
}

export function BeginnerIntro({ userName, onClose }: { userName: string; onClose: () => void }) {
  const shared = useText();
  const locale = useLocale();
  // Intro strings come from the hand-checked intro table; anything else falls back to the shared translator.
  const text = (value: string, vars?: Record<string, string | number>) => {
    if (locale === "vi") return format(value, vars);
    const hit = BEGINNER_INTRO_TEXT[value]?.[locale];
    return hit ? format(hit, vars) : shared(value, vars);
  };
  const { progress } = useLearning();
  const muted = progress.muted;
  const [step, setStep] = useState(0);
  const name = userName.trim() || "An";
  const cnName = useMemo(() => translateNameToChinese(name, locale), [name, locale]);
  const spokenName = cnName.hanzi || name;
  const spokenLocale = cnName.hanzi ? "zh-CN" : locale;

  // Step 3 builder state
  const [placed, setPlaced] = useState<boolean[]>([false, false, false]);
  const [withGreeting, setWithGreeting] = useState(false);
  const allPlaced = placed.every(Boolean);

  // v31 karaoke state: which item is lit right now, and whether a sequence is running.
  const [active, setActive] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const greetingRef = useRef(withGreeting);
  // v46: where the guided (auto) reading of the current step got to. Tapping a single letter/tile to hear it
  // does not change it, so "Nghe lại" continues from the last auto-read item. Back to 0 when the step changes
  // or when the guided reading reaches the end of the step.
  const resumeIndexRef = useRef(0);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  function sequenceFor(which: number, greeting = greetingRef.current): KaraokeItem[] {
    if (which === 0) return STEP1_SEQUENCE;
    if (which === 1) return STEP2_SEQUENCE;
    return step3Sequence(greeting, spokenName, spokenLocale);
  }

  /** Guided reading of the step from startIndex (v46: "Nghe lại" resumes at the saved auto-read item). */
  function playSequence(items: KaraokeItem[], startIndex = 0) {
    const from = startIndex > 0 && startIndex < items.length ? startIndex : 0;
    resumeIndexRef.current = from;
    // Deferred so the step effect can start the karaoke without a synchronous setState.
    queueMicrotask(() => setRunning(true));
    let localIndex = -1;
    playIntroSequence(
      items.slice(from),
      {
        onItem: (key) => {
          setActive(key);
          if (key === null) return;
          localIndex += 1;
          resumeIndexRef.current = from + localIndex;
        },
        // onDone only fires when the sequence reaches its end naturally (not when stopped or replaced).
        onDone: () => {
          resumeIndexRef.current = 0;
          setRunning(false);
        },
      },
      muted,
    );
  }

  /** Stop reading but remember the auto-read position, so "Nghe lại" continues from there. */
  function stopSequence() {
    stopIntroAudio();
    setRunning(false);
    setActive(null);
  }

  /**
   * Play one item right away (tap on a card, pill or tile); stops any running guided sequence.
   * v46: does not touch the saved auto-read position, and the button stays "Nghe lại".
   */
  function playOne(item: KaraokeItem) {
    setRunning(false);
    playIntroSequence(
      [item],
      {
        onItem: (key) => setActive(key),
        onDone: () => setRunning(false),
      },
      muted,
    );
  }

  useEffect(() => {
    greetingRef.current = withGreeting;
  }, [withGreeting]);

  // Auto-read the current step karaoke-style whenever the step changes (and on first open).
  useEffect(() => {
    preloadIntroAudio();
    resumeIndexRef.current = 0;
    playSequence(sequenceFor(step));
    return () => {
      stopIntroAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Fetch the learner's Chinese name MP3 right away so Step 3 plays it instantly from memory.
  useEffect(() => {
    void preloadNameAudio(spokenName, spokenLocale);
  }, [spokenName, spokenLocale]);

  // Stop sound when the intro unmounts.
  useEffect(() => () => stopIntroAudio(), []);

  function place(index: number) {
    setPlaced((current) => current.map((value, i) => (i === index ? true : value)));
  }

  function finish() {
    stopIntroAudio();
    onClose();
  }

  function goTo(next: number) {
    unlockIntroAudio();
    stopIntroAudio();
    setActive(null);
    setStep(next);
  }

  const listen = text("Chạm để nghe");
  const lit = (key: string) => active === key;

  const replayButton = (
    <button
      type="button"
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-cinnabar shadow-sm"
      aria-label={text(running ? "Dừng đọc" : "Nghe lại")}
      aria-pressed={running}
      onClick={() => {
        unlockIntroAudio();
        if (running) stopSequence();
        else playSequence(sequenceFor(step), resumeIndexRef.current);
      }}
      data-karaoke-toggle
      data-karaoke-running={running ? "1" : "0"}
      data-karaoke-resume={resumeIndexRef.current}
    >
      {running ? <Square className="h-3.5 w-3.5 fill-current" aria-hidden /> : <Play className="h-3.5 w-3.5 fill-current" aria-hidden />}
      {text(running ? "Dừng đọc" : "Nghe lại")}
    </button>
  );

  return (
    <div
      className="fixed inset-0 z-[70] overflow-y-auto bg-[linear-gradient(180deg,#c9eef2,#fff6ea)]"
      role="dialog"
      aria-modal="true"
      aria-label={text("Hướng dẫn nền tảng")}
      data-beginner-intro
      data-step={step + 1}
      data-karaoke-active={active ?? ""}
      onPointerDownCapture={() => unlockIntroAudio()}
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {/* Top bar: progress + Skip */}
        <div className="flex items-center gap-3">
          <div className="flex flex-1 items-center gap-2" aria-label={text("Bước {n}/3", { n: step + 1 })}>
            {[0, 1, 2].map((i) => (
              <span key={i} className={"h-2 flex-1 rounded-full transition-colors " + (i <= step ? "bg-cinnabar" : "bg-white/80")} />
            ))}
            <span className="ml-1 text-xs font-extrabold text-soft" data-step-label>
              {text("Bước {n}/3", { n: step + 1 })}
            </span>
          </div>
          <button type="button" className="rounded-full bg-white/90 px-3.5 py-1.5 text-sm font-extrabold text-soft shadow-sm" onClick={finish} data-intro-skip>
            {text("Bỏ qua")}
          </button>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <Mascot className="h-14 w-14 shrink-0" mood={step === 2 ? "cheer" : "happy"} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold uppercase tracking-wide text-cinnabar">{text("Hướng dẫn nền tảng")}</p>
            <h1 className="text-2xl font-extrabold leading-tight">{text(STEP_TITLES[step])}</h1>
          </div>
        </div>

        {step === 0 ? (
          <section className="mt-3" data-intro-panel="pinyin">
            <p className="text-[15px] leading-6">
              {text("Giống như học bảng chữ cái A, B, C để đánh vần, tiếng Trung đọc chữ Hán bằng Pinyin.")}
            </p>
            <p className="mt-2 rounded-2xl bg-white/90 px-3 py-2 text-center text-sm font-extrabold shadow-sm">
              {text("Pinyin = phụ âm đầu + vần + thanh điệu")}
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-soft">{text("Chạm vào thẻ để nghe cách đọc.")}</p>
              {replayButton}
            </div>
            <div className="mt-2 rounded-3xl bg-white/80 p-3 shadow-sm" data-letters-card>
              <p className="text-xs font-extrabold">{text("23 phụ âm đầu")}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {INITIALS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-label={item + " · " + listen}
                    onClick={() => playOne({ key: "init-" + item, clip: "init-" + item })}
                    className={"rounded-full px-2.5 py-1 text-xs font-bold transition " + (lit("init-" + item) ? "scale-125 bg-cinnabar text-white shadow-md" : "bg-[#e6f6f7]")}
                    data-initial-pill
                    data-lit={lit("init-" + item) ? "1" : undefined}
                  >
                    <Zh>{item}</Zh>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs font-extrabold">{text("Vần cơ bản")}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {FINALS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-label={item + " · " + listen}
                    onClick={() => playOne({ key: finalClipName(item), clip: finalClipName(item) })}
                    className={"rounded-full px-2.5 py-1 text-xs font-bold transition " + (lit(finalClipName(item)) ? "scale-125 bg-cinnabar text-white shadow-md" : "bg-[#fff1e4]")}
                    data-final-pill
                    data-lit={lit(finalClipName(item)) ? "1" : undefined}
                  >
                    <Zh>{item}</Zh>
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3 grid gap-2">
              {FORMULAS.map((item, index) => (
                <button
                  key={item.pinyin}
                  type="button"
                  aria-label={item.pinyin + " · " + listen}
                  onClick={() => playOne({ key: "formula-" + index, clip: item.clip })}
                  className={"flex items-center gap-2 rounded-3xl border-2 px-3 py-2.5 text-left shadow-sm transition " + (lit("formula-" + index) ? "scale-[1.02] border-cinnabar bg-[#fff4ea] ring-4 ring-cinnabar/20" : "border-transparent bg-white")}
                  data-formula-card
                  data-lit={lit("formula-" + index) ? "1" : undefined}
                >
                  <span className="flex items-center gap-1.5 text-lg font-extrabold">
                    <Zh className="rounded-xl bg-[#e6f6f7] px-2.5 py-1">{item.initial}</Zh>
                    <span aria-hidden className="text-soft">+</span>
                    <Zh className="rounded-xl bg-[#fff1e4] px-2.5 py-1">{item.final}</Zh>
                    <span aria-hidden className="text-soft">→</span>
                  </span>
                  <span className="ml-auto flex items-center gap-2">
                    <span className="text-right leading-tight">
                      <Zh className="block text-xl font-extrabold text-cinnabar">{item.pinyin}</Zh>
                      <span className="block text-xs font-bold text-soft">
                        <Zh className="text-base text-ink">{item.hanzi}</Zh> · {text(item.meaning)}
                      </span>
                    </span>
                    <Speaker />
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {step === 1 ? (
          <section className="mt-3" data-intro-panel="tones">
            <p className="text-[15px] leading-6">
              {text("Giống dấu sắc, huyền, hỏi, ngã trong tiếng Việt, đổi thanh điệu là đổi hẳn nghĩa.")}
            </p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-soft">{text("Chạm vào thẻ để nghe cách đọc.")}</p>
              {replayButton}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {TONES.map((item, index) => (
                <button
                  key={item.pinyin}
                  type="button"
                  aria-pressed={lit("tone-" + index)}
                  aria-label={item.pinyin + " · " + listen}
                  onClick={() => playOne({ key: "tone-" + index, clip: item.clip })}
                  className={"rounded-3xl border-2 p-3 text-left shadow-sm transition " + (lit("tone-" + index) ? "scale-[1.03] border-cinnabar bg-[#fff4ea] ring-4 ring-cinnabar/20" : "border-transparent bg-white")}
                  data-tone-card
                  data-lit={lit("tone-" + index) ? "1" : undefined}
                >
                  <div className="flex items-start justify-between">
                    <svg viewBox="0 0 64 40" className="h-9 w-16" aria-hidden>
                      <path d="M4 36 H60" stroke="#f0d8c4" strokeWidth="1.5" />
                      <path d={item.path} fill="none" stroke="#e23d2b" strokeWidth={lit("tone-" + index) ? 6 : 4} strokeLinecap="round" />
                    </svg>
                    <Speaker />
                  </div>
                  <p className="mt-1 leading-none">
                    <Zh className="text-2xl font-extrabold text-cinnabar">{item.pinyin}</Zh>
                    <Zh className="ml-1.5 text-xl font-bold">{item.hanzi}</Zh>
                  </p>
                  <p className="mt-1 text-sm font-bold">{text(item.meaning)}</p>
                  <p className="text-xs font-bold text-soft">
                    {text(item.label)} <span aria-hidden>{item.mark}</span>
                  </p>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {step === 2 ? (
          <section className="mt-3" data-intro-panel="sentence">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[15px] leading-6">{text("Dùng chính tên của bạn để ghép câu tiếng Trung đầu tiên.")}</p>
              {replayButton}
            </div>

            {withGreeting ? (
              <div className="mt-3 flex justify-center">
                <button
                  type="button"
                  onClick={() => playOne({ key: "greet", clip: "nihao" })}
                  aria-label={GREETING.pinyin + " · " + listen}
                  className={"rounded-3xl border-2 px-4 py-1.5 text-center shadow-sm transition " + (lit("greet") ? "scale-105 border-cinnabar bg-[#fff4ea] ring-4 ring-cinnabar/20" : "border-jade bg-[#eefaf6]")}
                  data-greeting-tile
                  data-lit={lit("greet") ? "1" : undefined}
                >
                  <Zh className="block text-2xl font-extrabold leading-tight">{GREETING.hanzi}</Zh>
                  <Zh className="block text-sm font-bold text-cinnabar">{GREETING.pinyin}</Zh>
                </button>
              </div>
            ) : null}

            {cnName.hanzi ? (
              <div
                className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-[#f5d6be] bg-[#fff7ee] px-3.5 py-2 shadow-xs"
                data-chinese-name-banner
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold uppercase tracking-wide text-soft">{text("Tên tiếng Trung của bạn")}</p>
                  <p className="truncate text-sm font-extrabold text-ink">
                    <span translate="no" data-no-translate>{name}</span>
                    <span className="mx-1.5 text-soft" aria-hidden>→</span>
                    <Zh className="text-lg font-extrabold text-cinnabar">{cnName.hanzi}</Zh>
                    {cnName.pinyin ? <Zh className="ml-1.5 text-xs font-bold text-soft">({cnName.pinyin})</Zh> : null}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    unlockIntroAudio();
                    playOne({ key: "name", speak: spokenName, locale: spokenLocale });
                  }}
                  aria-label={cnName.hanzi + " · " + listen}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-cinnabar shadow-xs transition active:scale-95"
                  data-chinese-name-speak
                >
                  <Volume2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
            ) : null}

            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                { ...BLOCK_WO },
                { ...BLOCK_JIAO },
                { hanzi: spokenName, pinyin: cnName.pinyin, meaning: "Tên của bạn" },
              ].map((block, index) => {
                const key = ["wo", "jiao", "name"][index];
                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => {
                      unlockIntroAudio();
                      place(index);
                      playOne(index < 2 ? { key, clip: key } : { key, speak: spokenName, locale: spokenLocale });
                    }}
                    aria-pressed={placed[index]}
                    className={"min-w-0 rounded-3xl border-2 px-2 py-2.5 text-center shadow-sm transition " + (lit(key) ? "scale-105 border-cinnabar bg-[#fff4ea] ring-4 ring-cinnabar/20" : placed[index] ? "border-jade bg-[#eefaf6]" : "border-transparent bg-white")}
                    data-sentence-tile
                    data-lit={lit(key) ? "1" : undefined}
                  >
                    {index < 2 ? (
                      <Zh className="block text-3xl font-extrabold leading-tight">{block.hanzi}</Zh>
                    ) : (
                      <Zh className="block truncate text-2xl font-extrabold leading-tight text-cinnabar"><span data-user-name>{block.hanzi}</span></Zh>
                    )}
                    {block.pinyin ? (
                      <Zh className="block truncate text-sm font-bold text-cinnabar"><span data-no-translate>{block.pinyin}</span></Zh>
                    ) : (
                      <span className="block text-sm">&nbsp;</span>
                    )}
                    {index < 2 ? (
                      <span className="block truncate text-xs font-bold text-soft">{text(block.meaning)}</span>
                    ) : (
                      <span translate="no" data-no-translate className="block truncate text-xs font-bold text-soft">{name}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={() => setPlaced([true, true, true])} data-build-sentence>
                {text("Ghép câu")}
              </Button>
              <Button
                variant={withGreeting ? "gold" : "outline"}
                size="sm"
                aria-pressed={withGreeting}
                onClick={() => {
                  unlockIntroAudio();
                  const next = !withGreeting;
                  setWithGreeting(next);
                  setPlaced([true, true, true]);
                  playSequence(step3Sequence(next, spokenName, spokenLocale));
                }}
                data-greeting-toggle
              >
                <Zh>{GREETING.hanzi}</Zh> {text(withGreeting ? "Bỏ lời chào" : "Thêm lời chào")}
              </Button>
            </div>

            <div className={"mt-3 rounded-3xl bg-white p-4 text-center shadow-sm " + (allPlaced ? "" : "opacity-90")} data-sentence-result aria-live="polite">
              {allPlaced ? (
                <>
                  <p className="text-3xl font-extrabold leading-snug" data-sentence-hanzi>
                    {withGreeting ? (
                      <>
                        <Zh className={lit("greet") ? "rounded-lg bg-[#ffe1c7] px-1 text-cinnabar" : ""}>{GREETING.hanzi}</Zh>
                        <Zh>，</Zh>
                      </>
                    ) : null}
                    <Zh className={lit("wo") ? "rounded-lg bg-[#ffe1c7] px-1 text-cinnabar" : ""}>{BLOCK_WO.hanzi}</Zh>
                    <Zh className={lit("jiao") ? "rounded-lg bg-[#ffe1c7] px-1 text-cinnabar" : ""}>{BLOCK_JIAO.hanzi}</Zh>
                    <Zh className={"text-cinnabar " + (lit("name") ? "rounded-lg bg-[#ffe1c7] px-1" : "")}>{spokenName}</Zh>
                  </p>
                  <p className="mt-1 text-base font-bold text-cinnabar" data-sentence-pinyin>
                    <Zh>
                      {withGreeting ? GREETING.pinyin + ", " : ""}
                      {BLOCK_WO.pinyin} {BLOCK_JIAO.pinyin} {cnName.pinyin || name}
                    </Zh>
                  </p>
                  <p className="mt-1 text-sm font-bold text-soft" data-sentence-meaning>
                    {withGreeting ? text(GREETING.meaning) + ", " : ""}
                    {(() => {
                      const mine = text("Tôi tên là");
                      // Mid-sentence after the greeting, lower-case the first letter where the script has case ("Hello, my name is …").
                      return withGreeting && locale !== "de" ? mine.charAt(0).toLocaleLowerCase(locale) + mine.slice(1) : mine;
                    })()} <span translate="no" data-no-translate>{name}</span>
                    {cnName.hanzi && cnName.hanzi !== name ? (
                      <> (<Zh>{cnName.hanzi}</Zh>)</>
                    ) : null}
                  </p>
                </>
              ) : (
                <p className="py-3 text-sm font-bold text-soft">{text("Chạm vào từng ô hoặc bấm “Ghép câu”.")}</p>
              )}
              <button
                type="button"
                className="mx-auto mt-3 flex items-center gap-2 rounded-full bg-[#fff1e4] px-4 py-2 text-sm font-extrabold text-cinnabar"
                onClick={() => {
                  unlockIntroAudio();
                  setPlaced([true, true, true]);
                  playSequence(step3Sequence(withGreeting, spokenName, spokenLocale));
                }}
                data-listen-sentence
              >
                <Volume2 className="h-4 w-4" aria-hidden /> {text("Nghe câu")}
              </button>
            </div>
          </section>
        ) : null}

        <div className="mt-auto flex items-center gap-2 pt-4">
          {step > 0 ? (
            <Button variant="outline" className="px-4" onClick={() => goTo(step - 1)} aria-label={text("Quay lại")} data-intro-back>
              <ChevronLeft className="h-5 w-5" aria-hidden />
              {text("Quay lại")}
            </Button>
          ) : null}
          {step < 2 ? (
            <Button className="flex-1" onClick={() => goTo(step + 1)} data-intro-next>
              {text("Tiếp theo")}
            </Button>
          ) : (
            <Button className="flex-1" variant="jade" onClick={finish} data-intro-start>
              {text("Bắt đầu học ngay")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
