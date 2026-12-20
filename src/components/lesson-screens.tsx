"use client";

import { Check, Lock } from "lucide-react";
import Link from "next/link";
import { useLesson, type CourseLesson } from "@/lib/level-store";
import { useQueryParam } from "@/lib/query";
import { lessonBest, readPointStore } from "@/lib/lesson-points";
import { XU_UNLOCK } from "@/lib/unlock";
import { courseTopicOpen, lessonUnlocked } from "@/lib/unlock-xu";
import { UnlockCard } from "./unlock-card";
import { topicProgress } from "@/lib/course";
import { studyMinutesToday, wordsLearned } from "@/lib/learn";
import { Mascot } from "./mascot";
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

export function LessonIntro() {
  const text = useText();
  const id = useQueryParam("id");
  const { lesson, node } = useGate(id);
  if (!lesson) return node;
  const topic = lesson;
  const pack = flat(lesson);
  const code = lesson.index === 0 ? text("Mở đầu") : `L${lesson.level}-${lesson.index}`;
  const estimate = { minutesLabel: text("{a}-{b} phút", { a: 8 + pack.sentences.length, b: 12 + pack.sentences.length }), xp: 12 + pack.sentences.length * 2 };
  const words = pack.words.slice(0, 6).map((word) => word.hanzi).join(", ");
  return (
    <div className="min-h-dvh bg-[linear-gradient(180deg,#ffe1c7,#fff6ea_46%)]">
      <ScreenHeader title={code} back="/" />
      <div className="px-4">
        <div className="flex flex-col items-center py-4">
          <span className="grid h-28 w-28 place-items-center rounded-[32px] bg-white text-5xl shadow-lg">
            {lesson.icon}
          </span>
          <Mascot className="mt-3 h-14 w-14" />
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#ffe8c2] text-2xl">
            {lesson.icon}
          </span>
          <span className="min-w-0">
            <span className="block font-extrabold">{code} {text(topic.titles)}</span>
            <span className="mt-1 flex gap-3 text-xs font-bold text-soft">
              <span>⏱ {estimate.minutesLabel}</span>
              <span>⚡ {estimate.xp} XP</span>
            </span>
          </span>
        </div>
        <h2 className="mt-5 text-sm font-extrabold text-[#c98412]">{text("Từ vựng quan trọng")}</h2>
        <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-2 text-lg leading-8">{words}</p>
      </div>
      <div className="frame-bottom flex items-center gap-3 px-4">
        <Link href="/" className="grid w-16 justify-items-center text-xs font-extrabold text-soft">
          <span className="text-xl">☰</span>
          {text("Bài khác")}
        </Link>
        <Button asChild className="h-12 flex-1 bg-[#f0b429] text-ink shadow-none">
          <Link href={`/bai/hoc/?id=${lesson.id}`} onClick={() => { if (isStudioLesson(lesson.id)) unlockLessonAudio(); }}>{text("Bắt đầu")}</Link>
        </Button>
      </div>
    </div>
  );
}

export function LessonDetail() {
  const text = useText();
  const slug = useQueryParam("id");
  const { lesson, node } = useGate(slug);
  const { progress, premium, today } = useLearning();
  if (!lesson || !slug) return node;
  const topic = lesson;
  const pack = flat(lesson);
  const code = lesson.index === 0 ? text("Mở đầu") : `L${lesson.level}-${lesson.index}`;
  const estimate = { minutesLabel: text("{a}-{b} phút", { a: 8 + pack.sentences.length, b: 12 + pack.sentences.length }), xp: 12 + pack.sentences.length * 2 };
  const unlocked = lessonUnlocked(progress, premium, lesson.level, slug);
  const vocab = Math.round(topicProgress(progress, pack) * 100);
  const grammarDone = Boolean(progress.lessons[`grammar:${slug}`]);
  const readingDone = Boolean(progress.lessons[`reading:${slug}`]) || progress.dialogues.includes(slug);
  const quizScore = progress.lessons[slug]?.score ?? 0;
  const spoken = pack.words.filter((word) => (progress.speakingBest[word.id] ?? 0) >= 60).length;
  const speakPct = Math.round((spoken / Math.max(1, pack.words.length)) * 100);
  const partRows = lesson.parts.map((part, index) => ({
    title: lesson.parts.length > 1 ? text("Từ vựng {n}", { n: index + 1 }) : text("Từ vựng"),
    icon: "文",
    subtitle: part.words.slice(0, 6).map((word) => word.hanzi).join(", "),
    href: `/doc/?id=${slug}&phan=${index + 1}`,
    percent: vocab,
    done: vocab >= 80,
    locked: false,
    plus: false,
    trial: false,
    tone: "bg-[#ffe8c2]",
  }));
  const studio = isStudioLesson(slug);
  const writeChars = studio ? [...new Set(pack.words.flatMap((word) => [...word.hanzi].filter((char) => /\p{Script=Han}/u.test(char))))] : [];
  const written = writeChars.filter((char) => (progress.chars[char]?.clears ?? 0) > 0).length;
  const rows = [
    ...partRows,
    { title: text("Video bài học"), icon: "读", subtitle: text(topic.reading.title), href: `/bai-khoa/?id=${slug}`, percent: readingDone ? 100 : 0, done: readingDone, locked: !unlocked, plus: lesson.level > 1, trial: false, tone: "bg-[#d9f3ea]" },
    ...(studio ? [{
      title: text("Tập viết"),
      icon: "写",
      subtitle: writeChars.join(" "),
      href: `/viet/?bai=${slug}&phan=bai`,
      percent: writeChars.length ? Math.round((written / writeChars.length) * 100) : 0,
      done: writeChars.length > 0 && written >= writeChars.length,
      locked: false,
      plus: false,
      trial: false,
      tone: "bg-[#ffe8d6]",
    }] : []),
    { title: text("Ngữ pháp"), icon: "语", subtitle: text(topic.grammar.title), href: `/ngu-phap/?id=${slug}`, percent: grammarDone ? 100 : 0, done: grammarDone, locked: false, plus: false, trial: !unlocked, tone: "bg-[#efe4ff]" },
    { title: text("Bài kiểm tra"), icon: "试", subtitle: text("Củng cố từ vừa học"), href: `/quiz/?bai=${slug}`, percent: quizScore, done: quizScore >= 60, locked: !unlocked, plus: lesson.level > 1, trial: false, tone: "bg-[#dce8ff]" },
    { title: text("Luyện nói"), icon: "说", subtitle: text("Nghe mẫu và nói lại"), href: `/doc/?id=${slug}&phan=cau`, percent: speakPct, done: speakPct >= 60, locked: !unlocked, plus: lesson.level > 1, trial: false, tone: "bg-[#ffe1d6]" },
  ];
  return (
    <div className="min-h-dvh bg-[#f4f7ff]">
      <ScreenHeader title={code} back={`/bai/?id=${slug}`} />
      <PendingSectionXuNotice />
      <div className="px-4 pb-24">
        <div className="flex items-center gap-3 py-2">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-white text-3xl shadow-sm">{lesson.icon}</span>
          <div>
            <h2 className="text-lg font-extrabold">{code} {text(topic.titles)}</h2>
            <p className="mt-1 text-xs font-bold text-soft">{text("{minutes} · {words} từ · {today} phút hôm nay", { minutes: estimate.minutesLabel, words: pack.words.length, today: studyMinutesToday(progress, today) })}</p>
            {lessonBest(slug) > 0 ? <p className="mt-1 text-xs font-extrabold text-[#c98412]">{text("Kỷ lục {n}", { n: lessonBest(slug) })} · {text("Tổng điểm {n}", { n: readPointStore().overall })}</p> : null}
          </div>
        </div>
        <ul className="mt-2 space-y-2">
          {rows.map((row) => {
            const inner = (
              <>
                <span lang="zh-Hans" translate="no" data-no-translate className={`hanzi grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg ${row.tone}`}>{row.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1 font-extrabold">
                    {row.title}
                    {row.trial ? <em className="rounded bg-[#ffe8c2] px-1.5 py-0.5 text-[10px] font-extrabold text-[#c98412] not-italic">{text("Học thử")}</em> : null}
                    {row.plus && row.locked && !XU_UNLOCK ? <em className="rounded bg-[#fff1cc] px-1.5 py-0.5 text-[10px] font-extrabold text-[#c98412] not-italic">{text("Gói học")}</em> : null}
                  </span>
                  <span className="hanzi mt-0.5 block truncate text-sm font-semibold text-soft">{row.subtitle}</span>
                </span>
                {row.locked ? <Lock className="h-4 w-4 text-soft" /> : row.done ? (
                  <span className="flex items-center gap-1 text-sm font-extrabold text-jade">{row.percent}% <Check className="h-4 w-4" /></span>
                ) : (
                  <span className="text-sm font-extrabold text-[#c98412]">{row.percent}%</span>
                )}
              </>
            );
            return (
              <li key={row.title}>
                {row.locked ? (
                  <Link href="/mua-goi/" className="card flex items-center gap-3 px-3 py-3">{inner}</Link>
                ) : (
                  <Link href={row.href} className="card flex items-center gap-3 px-3 py-3" onClick={() => { if (isStudioLesson(slug)) speakEntry(lesson, row.href); }}>{inner}</Link>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-center text-xs text-soft">{text(XU_UNLOCK ? "Bấm một mục để học. Mục có khóa sẽ mở khi bạn tích đủ xu." : "Bấm một mục để học. Mục có khóa nằm trong gói học.")}</p>
      </div>
      <Link href="/on-tap/" className="fixed z-30 grid h-14 w-14 place-items-center rounded-full bg-gold text-2xl shadow-lg" style={{ right: "calc(max(0px, 100vw - 480px) / 2 + 16px)", bottom: "calc(1.2rem + env(safe-area-inset-bottom))" }} aria-label={text("Ôn tập")}>
        ⭐
      </Link>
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
