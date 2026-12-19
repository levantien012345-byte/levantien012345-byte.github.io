"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, Volume2 } from "lucide-react";
import { useLocale, useText } from "@/i18n/locale";
import { format } from "@/i18n";
import { BEGINNER_INTRO_TEXT } from "@/lib/beginner-intro-text";
import { playWordAudio } from "@/lib/vocab-clip";
import { speakChinese } from "@/lib/speech";
import { useLearning } from "./providers";
import { Mascot } from "./mascot";
import { Button } from "./ui/button";

/**
 * v30: 3-step Beginner Foundation Intro, shown right after ProfileSetup for new learners and
 * reopenable from Profile.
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
  { initial: "n", final: "ǐ", pinyin: "nǐ", hanzi: "你", meaning: "bạn" },
  { initial: "h", final: "ǎo", pinyin: "hǎo", hanzi: "好", meaning: "tốt, khỏe" },
  { initial: "m", final: "ā", pinyin: "mā", hanzi: "妈", meaning: "mẹ" },
];

const INITIALS = ["b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "zh", "ch", "sh", "r", "z", "c", "s", "y", "w"];
const FINALS = ["a", "o", "e", "i", "u", "ü", "ai", "ei", "ao", "ou", "an", "en", "ang", "eng", "ong"];

const TONES = [
  { tone: 1, pinyin: "mā", hanzi: "妈", meaning: "mẹ", label: "Thanh 1 · ngang", mark: "ˉ", path: "M6 12 H58" },
  { tone: 2, pinyin: "má", hanzi: "麻", meaning: "cây gai", label: "Thanh 2 · đi lên", mark: "ˊ", path: "M6 30 L58 8" },
  { tone: 3, pinyin: "mǎ", hanzi: "马", meaning: "ngựa", label: "Thanh 3 · xuống rồi lên", mark: "ˇ", path: "M6 10 Q20 40 34 32 Q46 26 58 8" },
  { tone: 4, pinyin: "mà", hanzi: "骂", meaning: "mắng", label: "Thanh 4 · đi xuống", mark: "ˋ", path: "M6 6 L58 32" },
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
    <span aria-hidden className={`grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#fff1e4] text-cinnabar ${className}`}>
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
  const [activeFormula, setActiveFormula] = useState<number | null>(null);
  const [activeTone, setActiveTone] = useState<number | null>(null);
  const name = userName.trim() || "An";

  // Step 3 builder state
  const [placed, setPlaced] = useState<boolean[]>([false, false, false]);
  const [withGreeting, setWithGreeting] = useState(false);
  const allPlaced = placed.every(Boolean);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const playWord = (hanzi: string) => playWordAudio(hanzi, muted);
  const playSentence = (greeting: boolean) => speakChinese((greeting ? "你好，我叫" : "我叫") + name, muted, 0.8);

  function place(index: number) {
    setPlaced((current) => current.map((value, i) => (i === index ? true : value)));
  }

  function finish() {
    onClose();
  }

  const listen = text("Chạm để nghe");

  return (
    <div
      className="fixed inset-0 z-[70] overflow-y-auto bg-[linear-gradient(180deg,#c9eef2,#fff6ea)]"
      role="dialog"
      aria-modal="true"
      aria-label={text("Hướng dẫn nền tảng")}
      data-beginner-intro
      data-step={step + 1}
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {/* Top bar: progress + Skip */}
        <div className="flex items-center gap-3">
          <div className="flex flex-1 items-center gap-2" aria-label={text("Bước {n}/3", { n: step + 1 })}>
            {[0, 1, 2].map((i) => (
              <span key={i} className={`h-2 flex-1 rounded-full transition-colors ${i <= step ? "bg-cinnabar" : "bg-white/80"}`} />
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
          <div>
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
            <p className="mt-2 text-xs font-bold text-soft">{text("Chạm vào thẻ để nghe cách đọc.")}</p>
            <div className="mt-2 grid gap-2">
              {FORMULAS.map((item, index) => (
                <button
                  key={item.pinyin}
                  type="button"
                  aria-label={`${item.pinyin} · ${listen}`}
                  onClick={() => {
                    setActiveFormula(index);
                    playWord(item.hanzi);
                  }}
                  className={`flex items-center gap-2 rounded-3xl border-2 bg-white px-3 py-2.5 text-left shadow-sm transition ${activeFormula === index ? "border-cinnabar" : "border-transparent"}`}
                  data-formula-card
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
            <div className="mt-3 rounded-3xl bg-white/80 p-3 shadow-sm">
              <p className="text-xs font-extrabold">{text("23 phụ âm đầu")}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {INITIALS.map((item) => (
                  <Zh key={item} className="rounded-full bg-[#e6f6f7] px-2 py-0.5 text-xs font-bold">{item}</Zh>
                ))}
              </div>
              <p className="mt-2 text-xs font-extrabold">{text("Vần cơ bản")}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {FINALS.map((item) => (
                  <Zh key={item} className="rounded-full bg-[#fff1e4] px-2 py-0.5 text-xs font-bold">{item}</Zh>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {step === 1 ? (
          <section className="mt-3" data-intro-panel="tones">
            <p className="text-[15px] leading-6">
              {text("Giống dấu sắc, huyền, hỏi, ngã trong tiếng Việt, đổi thanh điệu là đổi hẳn nghĩa.")}
            </p>
            <p className="mt-1 text-xs font-bold text-soft">{text("Chạm vào thẻ để nghe cách đọc.")}</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {TONES.map((item, index) => (
                <button
                  key={item.pinyin}
                  type="button"
                  aria-pressed={activeTone === index}
                  aria-label={`${item.pinyin} · ${listen}`}
                  onClick={() => {
                    setActiveTone(index);
                    playWord(item.hanzi);
                  }}
                  className={`rounded-3xl border-2 bg-white p-3 text-left shadow-sm transition ${activeTone === index ? "border-cinnabar bg-[#fff8f2]" : "border-transparent"}`}
                  data-tone-card
                >
                  <div className="flex items-start justify-between">
                    <svg viewBox="0 0 64 40" className="h-9 w-16" aria-hidden>
                      <path d="M4 36 H60" stroke="#f0d8c4" strokeWidth="1.5" />
                      <path d={item.path} fill="none" stroke="#e23d2b" strokeWidth="4" strokeLinecap="round" />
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
            <p className="text-[15px] leading-6">{text("Dùng chính tên của bạn để ghép câu tiếng Trung đầu tiên.")}</p>

            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                { ...BLOCK_WO },
                { ...BLOCK_JIAO },
                { hanzi: name, pinyin: "", meaning: "Tên của bạn" },
              ].map((block, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    place(index);
                    if (index < 2) playWord(block.hanzi);
                  }}
                  aria-pressed={placed[index]}
                  className={`min-w-0 rounded-3xl border-2 px-2 py-2.5 text-center shadow-sm transition ${placed[index] ? "border-jade bg-[#eefaf6]" : "border-transparent bg-white"}`}
                  data-sentence-tile
                >
                  {index < 2 ? (
                    <Zh className="block text-3xl font-extrabold leading-tight">{block.hanzi}</Zh>
                  ) : (
                    <span translate="no" data-no-translate className="block truncate text-xl font-extrabold leading-tight text-cinnabar" data-user-name>
                      {name}
                    </span>
                  )}
                  {index < 2 ? <Zh className="block text-sm font-bold text-cinnabar"><span data-no-translate>{block.pinyin}</span></Zh> : <span className="block text-sm">&nbsp;</span>}
                  <span className="block truncate text-xs font-bold text-soft">{text(block.meaning)}</span>
                </button>
              ))}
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
                  setWithGreeting((value) => !value);
                  if (!withGreeting) playWord(GREETING.hanzi);
                }}
                data-greeting-toggle
              >
                <Zh>{GREETING.hanzi}</Zh> {text(withGreeting ? "Bỏ lời chào" : "Thêm lời chào")}
              </Button>
            </div>

            <div className={`mt-3 rounded-3xl bg-white p-4 text-center shadow-sm ${allPlaced ? "" : "opacity-90"}`} data-sentence-result aria-live="polite">
              {allPlaced ? (
                <>
                  <p className="text-3xl font-extrabold leading-snug" data-sentence-hanzi>
                    {withGreeting ? (
                      <>
                        <Zh>{GREETING.hanzi}</Zh>
                        <Zh>，</Zh>
                      </>
                    ) : null}
                    <Zh>{BLOCK_WO.hanzi}</Zh>
                    <Zh>{BLOCK_JIAO.hanzi}</Zh>{" "}
                    <span translate="no" data-no-translate>{name}</span>
                  </p>
                  <p className="mt-1 text-base font-bold text-cinnabar" data-sentence-pinyin>
                    <Zh>
                      {withGreeting ? `${GREETING.pinyin}, ` : ""}
                      {BLOCK_WO.pinyin} {BLOCK_JIAO.pinyin}
                    </Zh>{" "}
                    <span translate="no" data-no-translate>{name}</span>
                  </p>
                  <p className="mt-1 text-sm font-bold text-soft" data-sentence-meaning>
                    {withGreeting ? `${text(GREETING.meaning)}, ` : ""}
                    {(() => {
                      const mine = text("Tôi tên là");
                      // Mid-sentence after the greeting, lower-case the first letter where the script has case ("Hello, my name is …").
                      return withGreeting && locale !== "de" ? mine.charAt(0).toLocaleLowerCase(locale) + mine.slice(1) : mine;
                    })()} <span translate="no" data-no-translate>{name}</span>
                  </p>
                </>
              ) : (
                <p className="py-3 text-sm font-bold text-soft">{text("Chạm vào từng ô hoặc bấm “Ghép câu”.")}</p>
              )}
              <button
                type="button"
                className="mx-auto mt-3 flex items-center gap-2 rounded-full bg-[#fff1e4] px-4 py-2 text-sm font-extrabold text-cinnabar"
                onClick={() => {
                  setPlaced([true, true, true]);
                  playSentence(withGreeting);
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
            <Button variant="outline" className="px-4" onClick={() => setStep(step - 1)} aria-label={text("Quay lại")} data-intro-back>
              <ChevronLeft className="h-5 w-5" aria-hidden />
              {text("Quay lại")}
            </Button>
          ) : null}
          {step < 2 ? (
            <Button className="flex-1" onClick={() => setStep(step + 1)} data-intro-next>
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
