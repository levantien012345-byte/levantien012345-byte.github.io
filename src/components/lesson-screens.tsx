"use client";

import { BookOpen, Check, ChevronLeft, CircleHelp, Clapperboard, Lock, Mic, PenLine, Sparkles } from "lucide-react";
import Link from "next/link";
import { levelOfId, useLesson, type CourseLesson } from "@/lib/level-store";
import { useQueryParam } from "@/lib/query";
import { lessonBest, readPointStore } from "@/lib/lesson-points";
import { XU_UNLOCK } from "@/lib/unlock";
import { courseTopicOpen, lessonUnlocked, sectionXuKey, type SectionXuKind } from "@/lib/unlock-xu";
import { nodeIconForTopic, themeForLevel } from "@/lib/home-themes";
import { UnlockCard } from "./unlock-card";
import { topicProgress } from "@/lib/course";
import { Paywall } from "./paywall";
import { useSpeakingLocked } from "./speaking-gate";
import { EmptyState, ScreenHeader, useLearning } from "./providers";
import { useText } from "@/i18n/locale";
import { Button } from "./ui/button";
import { unlockLessonAudio } from "@/lib/speech";
import { VOCAB_CLIP_LESSONS } from "@/lib/clip-id";
import { isStudioLesson } from "@/lib/studio-pack";
import { ChipBreakdown, ColoredSentence, IntroDialogue, IntroGrammar, KaraokeBar } from "./intro-stage";
import { useGrammarKaraoke } from "./grammar-karaoke";
import { patternChipInfo, patternPieces, type GrammarChipInfo } from "@/lib/grammar-chip";
import { speakClip } from "@/lib/vocab-clip";
import { useLocale } from "@/i18n/locale";
import { Volume2 } from "lucide-react";
import { useState } from "react";
import { LessonScoreProvider } from "./lesson-score";
import { PendingSectionXuNotice, SectionXuPill, rememberSectionXu, useSectionXu } from "./section-xu";

function useGate(id: string | null) {
  const text = useText();
  const view = useLesson(id);
  const { progress } = useLearning();
  if (id === null || view.status === "loading") return { lesson: null, node: <p className="px-4 pt-16 text-center font-bold">{text("Đang mở bài...")}</p> };
  if (view.status === "unready") return { lesson: null, node: <EmptyState title="Bài này chưa có nội dung" body="Chủ đề đã được duyệt. Bản này chưa viết từ vựng cho bài này." /> };
  if (view.status !== "ready") return { lesson: null, node: <EmptyState title="Không thấy bài" body="Quay lại bản đồ và chọn bài khác." /> };
  if (XU_UNLOCK && !courseTopicOpen(progress, view.lesson.id)) {
    return {
      lesson: null,
      node: (
        <div>
          <ScreenHeader title={view.lesson.title} back="/" />
          <UnlockCard topic={view.lesson.id} />
        </div>
      ),
    };
  }
  return { lesson: view.lesson, node: null };
}

function speakEntry(lesson: CourseLesson, href: string) {
  unlockLessonAudio();
  const url = new URL(href, "http://local");
  const han = (value: string) => [...value].find((char) => /\p{Script=Han}/u.test(char));
  if (url.pathname.startsWith("/viet")) {
    const char = han(lesson.parts.flatMap((part) => part.words).map((word) => word.hanzi).join(""));
    if (char) speakClip(char);
    return;
  }
  if (!url.pathname.startsWith("/doc")) return;
  if (url.searchParams.get("phan") === "cau") {
    const line = lesson.parts.flatMap((part) => part.sentences)[0]?.hanzi;
    if (line) speakClip(line);
    return;
  }
  if (VOCAB_CLIP_LESSONS.has(lesson.id)) return;
  const index = Math.max(0, (Number(url.searchParams.get("phan")) || 1) - 1);
  const word = lesson.parts[index]?.words[0]?.hanzi;
  if (word) speakClip(word);
}

function flat(lesson: CourseLesson) {
  return {
    words: lesson.parts.flatMap((part) => part.words),
    sentences: lesson.parts.flatMap((part) => part.sentences),
  };
}

/** v39: remembers which standalone level screen (L1–L7) the learner was on, so Back from a topic returns there. */
export const HOME_LEVEL_KEY = "sayhi.homeLevel";
export function rememberHomeLevel(level: number) {
  try {
    if (level >= 1 && level <= 7) sessionStorage.setItem(HOME_LEVEL_KEY, String(level));
  } catch {
    // Storage can be unavailable in private mode.
  }
}

export function LessonIntro() {
  // v39: tapping MỞ / a topic on the 3D Home opens the redesigned topic detail directly (one screen, like the reference).
  return <LessonDetail />;
}

type TopicRow = {
  key: string;
  title: string;
  icon: React.ReactNode;
  subtitle: string;
  hanziSubtitle: boolean;
  href: string;
  percent: number;
  done: boolean;
  locked: boolean;
  plus: boolean;
  trial: boolean;
  xuKind?: SectionXuKind;
};

export function LessonDetail() {
  const text = useText();
  const slug = useQueryParam("id");
  const { lesson, node } = useGate(slug);
  const { progress, premium } = useLearning();
  if (!lesson || !slug) return node;
  const topic = lesson;
  const pack = flat(lesson);
  const level = Math.min(7, Math.max(1, lesson.level || levelOfId(slug) || 1));
  const theme = themeForLevel(level);
  const heroSrc = nodeIconForTopic(lesson.title, slug);
  const unlocked = lessonUnlocked(progress, premium, lesson.level, slug);
  const vocab = Math.round(topicProgress(progress, pack) * 100);
  const grammarDone = Boolean(progress.lessons[`grammar:${slug}`]);
  const readingDone = Boolean(progress.lessons[`reading:${slug}`]) || progress.dialogues.includes(slug);
  const quizScore = progress.lessons[slug]?.score ?? 0;
  const spoken = pack.words.filter((word) => (progress.speakingBest[word.id] ?? 0) >= 60).length;
  const speakPct = Math.round((spoken / Math.max(1, pack.words.length)) * 100);
  const studio = isStudioLesson(slug);
  const writeChars = studio ? [...new Set(pack.words.flatMap((word) => [...word.hanzi].filter((char) => /\p{Script=Han}/u.test(char))))] : [];
  const written = writeChars.filter((char) => (progress.chars[char]?.clears ?? 0) > 0).length;
  const iconClass = "h-[22px] w-[22px] text-white/90";
  const rows: TopicRow[] = [
    ...lesson.parts.map((part, index): TopicRow => ({
      key: `vocab-${index}`,
      title: lesson.parts.length > 1 ? text("Từ vựng {n}", { n: index + 1 }) : text("Từ vựng"),
      icon: <BookOpen className={iconClass} strokeWidth={2.2} aria-hidden />,
      subtitle: part.words.slice(0, 6).map((word) => word.hanzi).join(", "),
      hanziSubtitle: true,
      href: `/doc/?id=${slug}&phan=${index + 1}`,
      percent: vocab,
      done: vocab >= 80,
      locked: false,
      plus: false,
      trial: false,
    })),
    {
      key: "video",
      title: text("Video bài học"),
      icon: <Clapperboard className={iconClass} strokeWidth={2.2} aria-hidden />,
      subtitle: text(topic.reading.title),
      hanziSubtitle: false,
      href: `/bai-khoa/?id=${slug}`,
      percent: readingDone ? 100 : 0,
      done: readingDone,
      locked: !unlocked,
      plus: lesson.level > 1,
      trial: false,
      xuKind: "video",
    },
    ...(studio ? [{
      key: "writing",
      title: text("Tập viết"),
      icon: <PenLine className={iconClass} strokeWidth={2.2} aria-hidden />,
      subtitle: writeChars.join(" "),
      hanziSubtitle: true,
      href: `/viet/?bai=${slug}&phan=bai`,
      percent: writeChars.length ? Math.round((written / writeChars.length) * 100) : 0,
      done: writeChars.length > 0 && written >= writeChars.length,
      locked: false,
      plus: false,
      trial: false,
      xuKind: "writing" as SectionXuKind,
    }] : []),
    {
      key: "grammar",
      title: text("Ngữ pháp"),
      icon: <Sparkles className={iconClass} strokeWidth={2.2} aria-hidden />,
      subtitle: text(topic.grammar.title),
      hanziSubtitle: false,
      href: `/ngu-phap/?id=${slug}`,
      percent: grammarDone ? 100 : 0,
      done: grammarDone,
      locked: false,
      plus: false,
      trial: !unlocked,
      xuKind: "grammar",
    },
    {
      key: "quiz",
      title: text("Bài kiểm tra"),
      icon: <CircleHelp className={iconClass} strokeWidth={2.2} aria-hidden />,
      subtitle: text("Củng cố từ vừa học"),
      hanziSubtitle: false,
      href: `/quiz/?bai=${slug}`,
      percent: quizScore,
      done: quizScore >= 60,
      locked: !unlocked,
      plus: lesson.level > 1,
      trial: false,
    },
    {
      key: "speak",
      title: text("Luyện nói"),
      icon: <Mic className={iconClass} strokeWidth={2.2} aria-hidden />,
      subtitle: text("Nghe mẫu và nói lại"),
      hanziSubtitle: false,
      href: `/doc/?id=${slug}&phan=cau`,
      percent: speakPct,
      done: speakPct >= 60,
      locked: !unlocked,
      plus: lesson.level > 1,
      trial: false,
    },
  ];
  const overall = Math.round(rows.reduce((sum, row) => sum + Math.min(100, Math.max(0, row.percent)), 0) / Math.max(1, rows.length));
  const firstVocab = rows[0];
  const xuClaimed = (kind: SectionXuKind | undefined) => Boolean(kind && progress.sectionXuClaimed?.[sectionXuKey(slug, kind)]);
  const backHref = "/";

  return (
    <div
      data-topic-detail={slug}
      data-topic-level={level}
      className="relative -mb-[calc(1.25rem+env(safe-area-inset-bottom))] min-h-dvh overflow-hidden text-white"
      style={{ background: theme.solid }}
    >
      {/* Level-synced atmospheric backdrop (same palette as the 3D Home of this level) */}
      <div className="pointer-events-none absolute inset-0" style={{ background: theme.bg }} aria-hidden>
        {theme.orbs.map((orb, index) => (
          <span
            key={index}
            className="absolute rounded-full"
            style={{ left: orb.x, top: orb.y, width: orb.size, height: orb.size, transform: "translate(-50%, -50%)", background: `radial-gradient(circle, ${orb.color} 0%, rgba(255,255,255,0) 68%)` }}
          />
        ))}
        <span
          className="absolute inset-0"
          style={{ background: `linear-gradient(118deg, rgba(255,255,255,0) 30%, ${theme.ray} 48%, rgba(255,255,255,0) 64%)` }}
        />
      </div>

      <div className="relative mx-auto w-full max-w-[480px] px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-[max(0.9rem,env(safe-area-inset-top))]">
        <Link
          href={backHref}
          data-topic-back
          aria-label={text("Quay lại")}
          onClick={() => rememberHomeLevel(level)}
          className="grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-white/18 text-white shadow-[0_6px_16px_rgba(0,0,0,0.22)] backdrop-blur-md active:scale-95"
          style={{ background: "rgba(255,255,255,0.18)" }}
        >
          <ChevronLeft className="h-7 w-7" strokeWidth={2.6} aria-hidden />
        </Link>

        {/* 3D hero: the topic's own crisp 3D illustration on a glossy floating disc */}
        <div className="relative mx-auto -mt-6 h-[196px] w-[280px]" data-topic-hero aria-hidden>
          <span
            className="absolute left-1/2 top-[150px] h-[34px] w-[250px] -translate-x-1/2 rounded-[50%]"
            style={{ background: `radial-gradient(ellipse, ${theme.discShadow} 0%, rgba(0,0,0,0) 70%)`, filter: "blur(3px)" }}
          />
          <span
            className="absolute left-1/2 top-[128px] h-[52px] w-[236px] -translate-x-1/2 rounded-[50%]"
            style={{ background: `linear-gradient(180deg, ${theme.discSide} 0%, ${theme.discSide2} 100%)`, boxShadow: `0 14px 26px ${theme.discShadow}` }}
          />
          <span
            className="absolute left-1/2 top-[116px] h-[54px] w-[236px] -translate-x-1/2 rounded-[50%]"
            style={{
              background: `radial-gradient(75% 65% at 38% 28%, ${theme.discTop} 0%, ${theme.discMid} 54%, ${theme.discBottom} 100%)`,
              boxShadow: `inset 0 2px 3px ${theme.discRim}, inset 0 -3px 6px rgba(0,0,0,0.22), 0 0 26px ${theme.discGlow}`,
            }}
          />
          <img
            src={heroSrc}
            alt=""
            width={168}
            height={168}
            decoding="async"
            className="absolute left-1/2 top-0 h-[168px] w-[168px] -translate-x-1/2 object-contain"
            style={{ filter: "drop-shadow(0 14px 16px rgba(0,0,0,0.34))" }}
          />
        </div>

        <PendingSectionXuNotice />

        {/* Main frosted card */}
        <section
          data-topic-main-card
          className="mt-4 rounded-[28px] border border-white/25 px-5 pb-5 pt-5 backdrop-blur-md"
          style={{
            background: `linear-gradient(160deg, rgba(255,255,255,0.30) 0%, rgba(255,255,255,0.16) 100%)`,
            boxShadow: "0 18px 40px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.35)",
          }}
        >
          <p className="text-[12px] font-black uppercase tracking-[0.12em] text-white/75">{lesson.index === 0 ? text("Mở đầu") : `L${lesson.level}-${lesson.index}`}</p>
          <h1 className="mt-1 text-[30px] font-black leading-[1.15] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.25)]">{text(topic.titles)}</h1>
          <p className="mt-2 text-[15px] font-extrabold text-white/90">{text("{n} từ", { n: pack.words.length })}</p>
          {lessonBest(slug) > 0 ? (
            <p className="mt-1 text-[12px] font-extrabold text-[#ffe08a]">{text("Kỷ lục {n}", { n: lessonBest(slug) })} · {text("Tổng điểm {n}", { n: readPointStore().overall })}</p>
          ) : null}
          <div className="mt-3 flex items-center gap-3">
            <div className="h-[10px] flex-1 overflow-hidden rounded-full bg-black/25 shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={overall}>
              <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${overall}%`, background: `linear-gradient(90deg, ${theme.barFill}, #ffffff)` }} />
            </div>
            <span className="shrink-0 text-[13px] font-black tabular-nums text-white/90" data-topic-overall>{overall}%</span>
          </div>
          <Link
            href={firstVocab.href}
            data-topic-start
            onClick={() => { if (studio) speakEntry(lesson, firstVocab.href); }}
            className="mt-5 flex h-[58px] w-full items-center justify-center rounded-full text-[19px] font-black text-white active:translate-y-0.5"
            style={{
              background: "linear-gradient(180deg, #f060c8 0%, #d6339f 55%, #c026a0 100%)",
              boxShadow: "0 5px 0 #8d1673, 0 14px 26px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.45)",
            }}
          >
            {text("Bắt đầu học")}
          </Link>
        </section>

        {/* Stacked dark-glass section cards */}
        <ul className="mt-4 space-y-3" data-topic-sections>
          {rows.map((row) => {
            const showXu = row.xuKind && !xuClaimed(row.xuKind);
            const inner = (
              <>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-white/10 bg-white/10">{row.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5 text-[17px] font-black leading-tight text-white">
                    {row.title}{showXu ? " +1 xu" : ""}
                    {row.trial ? <em className="rounded-md bg-[#ffe08a]/25 px-1.5 py-0.5 text-[10px] font-extrabold not-italic text-[#ffe08a]">{text("Học thử")}</em> : null}
                    {row.plus && row.locked && !XU_UNLOCK ? <em className="rounded-md bg-[#ffe08a]/25 px-1.5 py-0.5 text-[10px] font-extrabold not-italic text-[#ffe08a]">{text("Gói học")}</em> : null}
                  </span>
                  {row.hanziSubtitle ? (
                    <span lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-1 block truncate text-[14px] font-semibold text-white/65">{row.subtitle}</span>
                  ) : (
                    <span className="mt-1 block truncate text-[14px] font-semibold text-white/65">{row.subtitle}</span>
                  )}
                </span>
                {row.locked ? (
                  <Lock className="h-5 w-5 shrink-0 text-white/70" aria-hidden />
                ) : (
                  <span className={`flex shrink-0 items-center gap-1 text-[15px] font-black tabular-nums ${row.done ? "text-[#8ff0bd]" : "text-white/85"}`}>
                    {row.percent}% {row.done ? <Check className="h-4 w-4" aria-hidden /> : null}
                  </span>
                )}
              </>
            );
            const cls = "flex items-center gap-3 rounded-2xl border border-white/12 px-4 py-3.5 backdrop-blur-md active:scale-[0.99]";
            const style = { background: "rgba(8,4,40,0.30)", borderColor: "rgba(255,255,255,0.12)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08)" };
            return (
              <li key={row.key} data-topic-section={row.key}>
                {row.locked ? (
                  <Link href="/mua-goi/" className={cls} style={style}>{inner}</Link>
                ) : (
                  <Link href={row.href} className={cls} style={style} onClick={() => { if (studio) speakEntry(lesson, row.href); }}>{inner}</Link>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-center text-[12px] font-semibold text-white/70">{text(XU_UNLOCK ? "Bấm một mục để học. Mục có khóa sẽ mở khi bạn tích đủ xu." : "Bấm một mục để học. Mục có khóa nằm trong gói học.")}</p>
      </div>
    </div>
  );
}

export function GrammarScreen() {
  const slug = useQueryParam("id");
  const { lesson, node } = useGate(slug);
  const extra = lesson;
  const { finishQuiz, finishSection, progress, premium } = useLearning();
  if (!lesson || !extra || !slug) return node;
  if (isStudioLesson(slug)) {
    return <IntroGrammar lessonId={slug} onDone={() => { finishQuiz(`grammar:${slug}`, 100); rememberSectionXu(finishSection(slug, "grammar")); window.location.assign(`/bai/hoc/?id=${slug}`); }} />;
  }
  const done = Boolean(progress.lessons[`grammar:${slug}`]);
  const trial = !lessonUnlocked(progress, premium, lesson.level, slug);
  return <LevelGrammar key={slug} slug={slug} lesson={lesson} extra={extra} done={done} trial={trial} onDone={() => finishQuiz(`grammar:${slug}`, 100)} />;
}

const PATTERN_COLORS = ["#E23D2B", "#C98412", "#0F8F72", "#7C5CBF"];

/** v36: higher-level (L5–L7) grammar gets the same tappable structure chips and karaoke examples as the studio lessons. */
function LevelGrammar({ slug, lesson, extra, done, trial, onDone }: { slug: string; lesson: CourseLesson; extra: CourseLesson; done: boolean; trial: boolean; onDone: () => void }) {
  const text = useText();
  const locale = useLocale();
  const { progress } = useLearning();
  const [picked, setPicked] = useState<number | null>(null);
  const sectionXu = useSectionXu(slug, "grammar", done);
  const chips = patternPieces(extra.grammar.pattern, extra.grammar.title.vi).map((piece, k) => ({
    key: piece.label + "#" + k,
    label: piece.label,
    hint: piece.hint,
    color: PATTERN_COLORS[k % PATTERN_COLORS.length],
    info: patternChipInfo(piece, { id: slug, explain: extra.grammar.explain, examples: extra.grammar.examples }) as GrammarChipInfo,
  }));
  const open = picked !== null ? chips[picked] : undefined;
  return (
    <div className="min-h-dvh bg-[#fff6ea] pb-16">
      <ScreenHeader title={text("Ngữ pháp")} back={`/bai/hoc/?id=${slug}`} />
      <div className="px-4">
        <p className="text-sm font-bold text-[#c98412]">L{lesson.level}-{lesson.index}{trial ? ` · ${text("Học thử")}` : ""}</p>
        <h2 className="mt-1 text-2xl font-extrabold">{text(extra.grammar.title)}</h2>
        <p className="mt-4 text-sm font-extrabold text-[#c98412]">{text("Cấu trúc")} <span className="font-bold">· {text("Chạm từng thẻ để xem phân tích")}</span></p>
        <div className="mt-2 flex flex-wrap gap-2" data-grammar-pattern={extra.grammar.pattern}>
          {chips.map((chip, k) => (
            <button
              key={chip.key}
              type="button"
              aria-expanded={picked === k}
              data-grammar-chip={chip.label}
              className={`rounded-full px-3 py-2 text-sm font-extrabold text-white transition ${picked === k ? "ring-[3px] ring-[#f5a623] ring-offset-2 ring-offset-[#fff6ea]" : ""}`}
              style={{ background: chip.color }}
              onClick={() => setPicked((current) => (current === k ? null : k))}
            >
              <span lang="zh-Hans" translate="no" data-no-translate>{chip.label}</span>{chip.hint ? <> · {text(chip.hint)}</> : null}
            </button>
          ))}
        </div>
        {open ? <ChipBreakdown info={open.info} locale={locale} muted={progress.muted} onSpeak={() => undefined} /> : null}
        <p className="mt-4 text-sm leading-6">{text(extra.grammar.explain)}</p>
        <p className="mt-5 text-sm font-extrabold text-[#c98412]">{text("Ví dụ")}{extra.grammar.examples.length > 1 ? ` · ${extra.grammar.examples.length}` : ""}</p>
        <div className="mt-2 space-y-3">
          {extra.grammar.examples.map((example) => (
            <GrammarExampleCard key={example.hanzi} hanzi={example.hanzi} meaning={example.meaning} muted={progress.muted} />
          ))}
        </div>
        <Button className="mt-4 w-full" variant="jade" disabled={done} onClick={onDone}>
          {done ? text("Đã học điểm này") : text("Học xong")}
        </Button>
        <SectionXuPill xu={sectionXu} />
      </div>
    </div>
  );
}

function GrammarExampleCard({ hanzi, meaning, muted }: { hanzi: string; meaning: { vi: string; th: string }; muted: boolean }) {
  const text = useText();
  const karaoke = useGrammarKaraoke(hanzi);
  return (
    <div className="card px-4 py-5 text-center" data-grammar-example={hanzi}>
      <ColoredSentence hanzi={hanzi} karaoke={karaoke.state} />
      <KaraokeBar progress={karaoke.state.progress} active={karaoke.state.playing} />
      <p className="mt-3 text-base">{text(meaning)}</p>
      <button type="button" aria-label={text("Nghe")} data-grammar-example-speak className={`mx-auto mt-3 grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm ${karaoke.state.playing ? "ring-2 ring-[#f59e0b]" : ""}`} onClick={() => {
        speakClip(hanzi, muted);
        if (!muted) karaoke.start();
      }}>
        <Volume2 className="h-6 w-6" />
      </button>
    </div>
  );
}

function VideoXu({ slug, done }: { slug: string; done: boolean }) {
  const xu = useSectionXu(slug, "video", done);
  return <SectionXuPill xu={xu} />;
}

export function ReadingScreen() {
  const text = useText();
  const slug = useQueryParam("id");
  const { lesson, node } = useGate(slug);
  const extra = lesson;
  const { premium, finishQuiz, finishSection, progress } = useLearning();
  const speakLocked = useSpeakingLocked();
  if (!lesson || !extra || !slug) return node;
  const open = lessonUnlocked(progress, premium, lesson.level, slug);
  if (!open) {
    return (
      <div>
        <ScreenHeader title={text("Video bài học")} back={`/bai/hoc/?id=${slug}`} />
        <Paywall topicTitle={text(lesson.titles)} blurb={text(lesson.reading.title)} slug={slug} />
      </div>
    );
  }
  if (isStudioLesson(slug)) {
    return <LessonScoreProvider lessonId={slug}><IntroDialogue lessonId={slug} onDone={() => { finishQuiz(`reading:${slug}`, 100); rememberSectionXu(finishSection(slug, "video")); window.location.assign(`/bai/hoc/?id=${slug}`); }} /></LessonScoreProvider>;
  }
  const done = Boolean(progress.lessons[`reading:${slug}`]);
  return (
    <div>
      <ScreenHeader title={text("Video bài học")} back={`/bai/hoc/?id=${slug}`} />
      <div className="px-4">
        <h2 className="text-xl font-extrabold">{text(extra.reading.title)}</h2>
        <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-3 text-lg leading-8">{extra.reading.hanzi}</p>
        <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-2 text-sm font-bold leading-6 text-jade">{extra.reading.pinyin}</p>
        <p className="mt-2 text-sm leading-6 text-soft">{text(extra.reading.meaning)}</p>
        <Button asChild className="mt-4 w-full" variant="outline"><Link href={`/noi/hoi-thoai/?bai=${slug}&tu=bai`}>{speakLocked ? <Lock className="h-4 w-4" aria-hidden /> : null}{text("Đóng vai hội thoại")}</Link></Button>
        <Button className="mt-2 w-full" variant="jade" disabled={done} onClick={() => finishQuiz(`reading:${slug}`, 100)}>
          {done ? text("Đã đọc xong") : text("Đọc xong")}
        </Button>
        <VideoXu slug={slug} done={done} />
      </div>
    </div>
  );
}
