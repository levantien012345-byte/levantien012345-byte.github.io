"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useQueryParam } from "@/lib/query";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { TOPIC_ICONS } from "@/lib/course";
import { dailyTopics, getTopic, workTopics } from "@/lib/content";
import { useLesson } from "@/lib/level-store";
import { lessonUnlocked } from "@/lib/unlock-xu";
import { XU_UNLOCK } from "@/lib/unlock";
import { buildQuiz, isTopicUnlocked, knownInTopic, type QuizQuestion } from "@/lib/learn";
import type { Topic, Word } from "@/lib/types";
import { lookupIntro } from "@/lib/intro-lexicon";
import { playCue } from "@/lib/speech";
import { Mascot } from "./mascot";
import { Paywall } from "./paywall";
import { useSpeakingLocked } from "./speaking-gate";
import { openWordPopup, SoundToggle } from "./lesson-flow";
import { isStudioLesson } from "@/lib/studio-pack";
import { ScoreHud, ScoreSummary, LessonScoreProvider, useLessonScore } from "./lesson-score";
import { IntroQuiz } from "./intro-stage";
import { EmptyState, ScreenHeader, useLearning } from "./providers";
import { SpeakButton } from "./speak-box";
import { useText } from "@/i18n/locale";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";

export function TopicCard({ topic }: { topic: Topic }) {
  const text = useText();
  const { progress, premium } = useLearning();
  const unlocked = isTopicUnlocked(topic, premium, progress);
  const known = knownInTopic(progress, topic);
  const href = topicPath(topic);
  return (
    <Link href={href} className="card flex items-start gap-3 p-3 active:scale-[0.99]">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: `${topic.accent}22` }}>
        {TOPIC_ICONS[topic.slug] ?? "汉"}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 font-extrabold">
          {text(topic.title)}
          {unlocked ? null : <Lock className="h-3.5 w-3.5 text-gold-deep" />}
        </span>
        <span className="mt-0.5 block text-xs font-semibold text-soft">
          {unlocked ? text("{known}/{total} từ đã thuộc", { known, total: topic.words.length }) : text(XU_UNLOCK ? "Mở bằng xu" : "Trong gói học")}
        </span>
        <Progress className="mt-2" value={unlocked ? (known / topic.words.length) * 100 : 0} />
      </span>
    </Link>
  );
}

export function TopicGate({ slug, children }: { slug: string; children: (topic: Topic) => ReactNode }) {
  const text = useText();
  const topic = getTopic(slug);
  const { premium, progress } = useLearning();
  if (!topic) return <EmptyState title="Không thấy bài này" body="Bài học có thể đã đổi địa chỉ. Quay lại danh sách nhé." />;
  if (!isTopicUnlocked(topic, premium, progress)) {
    return (
      <div>
        <ScreenHeader title={text(topic.title)} back={topic.group === "work" ? "/di-lam/" : "/chu-de/"} />
        <Paywall topicTitle={text(topic.title)} blurb={text(topic.blurb)} slug={topic.slug} />
      </div>
    );
  }
  return children(topic);
}

export function TopicScreen({ slug }: { slug: string }) {
  return (
    <TopicGate slug={slug}>
      {(topic) => <TopicBody topic={topic} />}
    </TopicGate>
  );
}

function TopicBody({ topic }: { topic: Topic }) {
  const text = useText();
  const { progress } = useLearning();
  const speakLocked = useSpeakingLocked();
  const known = knownInTopic(progress, topic);
  const back = topic.group === "work" ? "/di-lam/" : "/chu-de/";
  return (
    <div>
      <ScreenHeader title={text(topic.title)} back={back} />
      <div className="px-4">
        <div className="card p-4" style={{ background: `linear-gradient(160deg, ${topic.accent}, #7d2418)` }}>
          <p className="text-sm font-semibold text-white/85">{text(topic.blurb)}</p>
          <p className="mt-3 text-sm font-extrabold text-white">{text("{known}/{total} từ đã thuộc", { known, total: topic.words.length })}</p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button asChild><Link href={`/the/?bai=${topic.slug}`}>{text("Học thẻ")}</Link></Button>
          <Button asChild variant="jade"><Link href={`/quiz/?bai=${topic.slug}`}>{text("Làm quiz")}</Link></Button>
          <Button asChild variant="outline"><Link href={`/noi/luyen/?bai=${topic.slug}`}>{speakLocked ? <Lock className="h-4 w-4" aria-hidden /> : null}{text("Luyện nói")}</Link></Button>
          <Button asChild variant="outline"><Link href={`/noi/hoi-thoai/?bai=${topic.slug}`}>{speakLocked ? <Lock className="h-4 w-4" aria-hidden /> : null}{text("Hội thoại")}</Link></Button>
        </div>
        <Link href={`/viet/?bai=${topic.slug}`} className="mt-2 block text-center text-sm font-extrabold text-cinnabar">
          {text("Luyện viết chữ trong bài này")}
        </Link>
        <ul className="mt-4 space-y-2">
          {topic.words.map((word) => (
            <li key={word.id} className="card flex items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-3xl">{word.hanzi}</p>
                <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin font-bold text-jade">{word.pinyin}</p>
                <p className="text-sm text-soft">{text(word.meaning)}</p>
              </div>
              <SpeakButton text={word.hanzi} label="Đọc" />
              {progress.words[word.id]?.known ? <span className="text-xs font-extrabold text-jade">{text("Thuộc")}</span> : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function FlashcardSession({ topic }: { topic: Topic }) {
  const text = useText();
  const { markWord } = useLearning();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const word = topic.words[index];
  const back = topicPath(topic);

  if (!word) {
    return (
      <div>
        <ScreenHeader title="Học thẻ" back={back} />
        <div className="px-4 pt-6 text-center">
          <Mascot mood="cheer" className="mx-auto h-24 w-24" />
          <h2 className="mt-2 text-2xl font-extrabold">{text("Xong bộ thẻ")}</h2>
          <p className="mt-1 text-soft">Bạn đánh dấu thuộc {known}/{topic.words.length} từ.</p>
          <div className="mt-4 grid gap-2">
            <Button asChild variant="jade"><Link href={`/quiz/?bai=${topic.slug}`}>{text("Làm quiz")}</Link></Button>
            <Button variant="outline" onClick={() => { setIndex(0); setKnown(0); setFlipped(false); }}>{text("Học lại")}</Button>
          </div>
        </div>
      </div>
    );
  }

  function choose(isKnown: boolean) {
    if (isKnown) {
      markWord(word.id, true);
      setKnown((count) => count + 1);
    } else {
      markWord(word.id, false);
    }
    setFlipped(false);
    setIndex((current) => current + 1);
  }

  return (
    <div>
      <ScreenHeader title={text(topic.title)} back={back} />
      <div className="px-4">
        <p className="text-sm font-bold text-soft">{index + 1}/{topic.words.length}</p>
        <Progress className="mt-2" value={(index / topic.words.length) * 100} />
        <div className="flip mt-4">
          <button type="button" className={`flip-inner w-full text-left ${flipped ? "is-flipped" : ""}`} onClick={() => setFlipped((value) => !value)}>
            <CardFace word={word} side="front" />
            <CardFace word={word} side="back" />
          </button>
        </div>
        <div className="mt-3 flex justify-center">
          <SpeakButton text={word.hanzi} label="Nghe từ" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => choose(false)}>{text("Chưa thuộc")}</Button>
          <Button variant="jade" onClick={() => choose(true)}>{text("Đã thuộc")}</Button>
        </div>
        <p className="mt-2 text-center text-xs font-semibold text-soft">{text("Chạm thẻ để lật nghĩa")}</p>
      </div>
    </div>
  );
}

function CardFace({ word, side }: { word: Word; side: "front" | "back" }) {
  const text = useText();
  const back = side === "back";
  return (
    <span className={`face card flex flex-col items-center justify-center px-5 text-center ${back ? "face-back" : ""}`}>
      {back ? (
        <>
          <span className="text-2xl font-extrabold">{text(word.meaning)}</span>
          <span lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-4 text-xl">{word.example.hanzi}</span>
          <span translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-1 text-sm font-bold text-jade">{word.example.pinyin}</span>
          <span className="mt-1 text-sm text-soft">{text(word.example.meaning)}</span>
        </>
      ) : (
        <>
          <span lang="zh-Hans" translate="no" data-no-translate className="hanzi text-6xl">{word.hanzi}</span>
          <span translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-3 text-xl font-extrabold text-jade">{word.pinyin}</span>
        </>
      )}
    </span>
  );
}

export function QuizSession({
  title,
  back,
  words,
  seed,
  onFinish,
}: {
  title: string;
  back: string;
  words: Word[];
  seed: string;
  onFinish: (score: number) => number;
}) {
  const questions = useMemo(() => buildQuiz(words, words, seed, Math.min(6, words.length)), [seed, words]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const text = useText();
  const { progress } = useLearning();
  const gloss = seed === "l1-00";
  const [gained, setGained] = useState(0);
  const finished = useRef(false);
  const points = useLessonScore();
  const question = questions[index];

  function choose(optionId: string) {
    if (picked || !question) return;
    setPicked(optionId);
    const right = optionId === question.answerId;
    points.award(right);
    if (right) setCorrect((count) => count + 1);
    if (gloss) playCue(right ? "ting" : "soft", progress.muted);
  }

  function next() {
    if (index + 1 >= questions.length) {
      const score = Math.round(((correct + (picked === question?.answerId ? 0 : 0)) / questions.length) * 100);
      // correct state already includes this answer
      const finalScore = Math.round((correct / questions.length) * 100);
      if (!finished.current) {
        finished.current = true;
        setGained(onFinish(finalScore));
      }
      setDone(true);
      return score;
    }
    setPicked(null);
    setIndex((current) => current + 1);
  }

  if (questions.length === 0) return <EmptyState title="Chưa đủ từ" body="Bài này chưa có câu hỏi." />;

  if (done) {
    const score = Math.round((correct / questions.length) * 100);
    return (
      <div>
        <ScreenHeader title="Kết quả" back={back} />
        <div className="px-4 pt-4 text-center">
          <Mascot mood={score >= 60 ? "cheer" : "think"} className="mx-auto h-24 w-24" />
          <p className="mt-2 text-5xl font-extrabold text-cinnabar">{score}</p>
          <p className="font-bold">Đúng {correct}/{questions.length}</p>
          <ScoreSummary />
          <p className="mt-1 text-sm text-soft">{gained > 0 ? text("Bạn nhận {n} XP.", { n: gained }) : text("Lần này không cộng thêm XP. Mai học lại sẽ có.")}</p>
          <Button className="mt-4" variant="outline" onClick={() => { setIndex(0); setPicked(null); setCorrect(0); setDone(false); }}>
            {text("Làm lại")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <ScreenHeader title={title} back={back} />
      <div className="px-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-bold text-soft">{text("Câu {n}/{total}", { n: index + 1, total: questions.length })}</p>
          <ScoreHud />
          {gloss ? <SoundToggle /> : null}
        </div>
        <Progress className="mt-2" value={(index / questions.length) * 100} />
        <QuestionCard question={question} picked={picked} onChoose={choose} gloss={gloss} />
        {picked ? (
          <Button className="mt-3 w-full" onClick={next}>{index + 1 === questions.length ? text("Xem kết quả") : text("Tiếp")}</Button>
        ) : null}
      </div>
    </div>
  );
}

function QuestionCard({
  question,
  picked,
  onChoose,
  gloss,
}: {
  question: QuizQuestion;
  picked: string | null;
  onChoose: (id: string) => void;
  gloss: boolean;
}) {
  const text = useText();
  const right = picked === question.answerId;
  const prompt = lookupIntro(question.word.hanzi);
  return (
    <div className="card mt-4 p-4">
      <p className="text-xs font-extrabold tracking-wide text-soft uppercase">
        {question.kind === "listen" ? "Nghe và chọn từ" : "Chọn nghĩa"}
      </p>
      {question.kind === "listen" ? (
        <div className="mt-3 flex justify-center">
          <SpeakButton text={question.word.hanzi} label="Nghe từ" />
        </div>
      ) : (
        <div className="mt-2 text-center">
          {gloss && prompt ? (
            <button type="button" data-dict-word={prompt.hanzi} lang="zh-Hans" translate="no" data-no-translate className="hanzi text-5xl" onClick={() => openWordPopup(prompt)}>{question.word.hanzi}</button>
          ) : <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-5xl">{question.word.hanzi}</p>}
          {gloss ? null : <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-1 text-lg font-extrabold text-jade">{question.word.pinyin}</p>}
        </div>
      )}
      <div className="mt-4 grid gap-2">
        {question.options.map((option) => {
          const chosen = picked === option.id;
          const answer = option.id === question.answerId;
          const tone = !picked ? "bg-white" : answer ? "bg-[#e7f6f1] border-jade" : chosen ? "bg-[#ffe4de] border-cinnabar" : "bg-white opacity-70";
          const entry = gloss && question.kind === "listen" ? lookupIntro(option.label) : null;
          return (
            <button
              key={option.id}
              type="button"
              data-dict-word={entry?.hanzi}
              disabled={gloss ? false : picked !== null}
              onClick={() => {
                if (entry) openWordPopup(entry);
                if (picked === null) onChoose(option.id);
              }}
              className={`min-h-14 rounded-2xl border border-line px-4 py-3 text-left text-base font-bold ${tone} ${question.kind === "listen" ? "hanzi text-2xl" : ""}`}
            >
              {text(option.label)}
            </button>
          );
        })}
      </div>
      {picked ? (
        <p className={`mt-3 text-sm font-bold ${right ? "text-jade" : "text-cinnabar"}`}>
          {right ? text("Đúng rồi.") : text("Đáp án: {answer}", { answer: question.word.meaning })}
          <span className="mt-1 block font-semibold text-soft">{text(question.word.example.meaning)}</span>
        </p>
      ) : null}
    </div>
  );
}

export function topicPath(topic: Pick<Topic, "group" | "slug">) {
  const base = topic.group === "work" ? "/di-lam/" : "/chu-de/";
  return `${base}?bai=${topic.slug}`;
}

export function FlashRoute() {
  const text = useText();
  const slug = useQueryParam("bai");
  if (!slug) return <p className="px-4 pt-16 text-center font-bold">{text("Đang mở thẻ...")}</p>;
  return <TopicGate slug={slug}>{(topic) => <FlashcardSession topic={topic} />}</TopicGate>;
}

export function QuizRoute() {
  const text = useText();
  const slug = useQueryParam("bai") ?? "";
  const view = useLesson(slug || null);
  const lesson = view.status === "ready" ? view.lesson : null;
  const { finishQuiz, premium, progress } = useLearning();
  if (!slug || view.status === "loading") return <p className="px-4 pt-16 text-center font-bold">{text("Đang mở quiz...")}</p>;
  if (view.status === "unready") return <EmptyState title="Bài này chưa có nội dung" body="Chủ đề đã được duyệt. Quiz sẽ có khi bài được viết." />;
  if (lesson) {
    const open = lessonUnlocked(progress, premium, lesson.level, slug);
    if (!open) {
      return (
        <div>
          <ScreenHeader title="Bài kiểm tra" back={`/bai/hoc/?id=${slug}`} />
          <Paywall topicTitle={text(lesson.title)} blurb="Quiz của bài này mở cùng cấp học." slug={slug} />
        </div>
      );
    }
    const words: Word[] = lesson.parts.flatMap((part) => part.words).map((word) => {
      const sample = lesson.parts.flatMap((part) => part.sentences).find((line) => line.hanzi.includes(word.hanzi));
      return {
        id: word.id,
        hanzi: word.hanzi,
        pinyin: word.pinyin,
        meaning: text(word.meaning),
        example: sample ? { hanzi: sample.hanzi, pinyin: sample.pinyin, meaning: text(sample.meaning) } : { hanzi: word.hanzi, pinyin: word.pinyin, meaning: text(word.meaning) },
      };
    });
    if (isStudioLesson(lesson.id)) {
      return (
        <LessonScoreProvider lessonId={lesson.id}>
          <IntroQuiz lessonId={lesson.id} words={lesson.parts.flatMap((part) => part.words)} onFinish={(score) => finishQuiz(lesson.id, score)} />
        </LessonScoreProvider>
      );
    }
    return (
      <LessonScoreProvider lessonId={lesson.id}>
      <QuizSession
        title={text("Quiz · {title}", { title: text(lesson.titles) })}
        back={`/bai/hoc/?id=${slug}`}
        words={words}
        seed={lesson.id}
        onFinish={(score) => finishQuiz(lesson.id, score)}
      />
      </LessonScoreProvider>
    );
  }
  return (
    <TopicGate slug={slug}>
      {(topic) => (
        <LessonScoreProvider lessonId={topic.slug}>
        <QuizSession
          title={`Quiz · ${text(topic.title)}`}
          back={topicPath(topic)}
          words={topic.words}
          seed={topic.slug}
          onFinish={(score) => finishQuiz(topic.slug, score)}
        />
        </LessonScoreProvider>
      )}
    </TopicGate>
  );
}

export function TopicBrowse({ group }: { group: "daily" | "work" }) {
  const bai = useQueryParam("bai");
  if (bai) return <TopicScreen slug={bai} />;
  const topics = group === "work" ? workTopics : dailyTopics;
  return (
    <div>
      <ScreenHeader title={group === "work" ? "Giao tiếp đi làm" : "Từ vựng hằng ngày"} back="/" />
      {group === "work" ? <WorkIntro /> : null}
      <div className="grid gap-2 px-4">
        {topics.map((topic, index) => (
          <div key={topic.slug}>
            {group === "work" ? <p className="mb-1 px-1 text-xs font-extrabold text-soft">Bài {index + 1}</p> : null}
            <TopicCard topic={topic} />
          </div>
        ))}
      </div>
    </div>
  );
}

function WorkIntro() {
  const text = useText();
  const { premium } = useLearning();
  if (XU_UNLOCK) {
    return (
      <div className="px-4 pb-3">
        <p className="text-sm leading-6 text-soft">
          {text("Tiếng Trung cho văn phòng và công xưởng. Hai bài đầu miễn phí. Muốn mở bài tiếp theo, hãy học thuộc bài trước rồi đổi xu kiếm được khi học.")}
        </p>
      </div>
    );
  }
  return (
    <div className="px-4 pb-3">
      <p className="text-sm leading-6 text-soft">
        Tiếng Trung cho văn phòng và công xưởng. Hai bài đầu miễn phí{premium ? ", bạn đã mở hết các bài còn lại." : "."}
      </p>
      {premium ? null : (
        <Link href="/mua-goi/" className="mt-3 block rounded-2xl bg-[#fff4d8] px-4 py-3 text-sm font-extrabold">
          {text("Mua gói học để mở 7 bài còn lại")}
        </Link>
      )}
    </div>
  );
}

export function DailyLesson() {
  const text = useText();
  const { lesson, progress, finishDaily, finishQuiz } = useLearning();
  const [step, setStep] = useState<"intro" | "cards" | "quiz" | "done">("intro");
  const doneToday = progress.dailies.includes(lesson.date);
  if (step === "intro") {
    return (
      <div>
        <ScreenHeader title="Bài học hôm nay" back="/" />
        <div className="px-4">
          <div className="card bg-cinnabar p-5 text-white">
            <Mascot mood="cheer" className="h-20 w-20" />
            <p className="mt-2 text-sm font-bold text-white/80">{text("Chủ đề")}</p>
            <h2 className="text-3xl font-extrabold">{text(lesson.topic.title)}</h2>
            <p className="mt-2 text-sm leading-6 text-white/90">{text("6 từ, rồi một quiz ngắn. Khoảng 4 phút.")}</p>
          </div>
          <ul className="mt-3 space-y-2">
            {lesson.words.map((word) => (
              <li key={word.id} className="card flex items-center justify-between px-3 py-2">
                <span lang="zh-Hans" translate="no" data-no-translate className="hanzi text-2xl">{word.hanzi}</span>
                <span className="text-sm font-bold text-soft">{text(word.meaning)}</span>
              </li>
            ))}
          </ul>
          <Button className="mt-4 w-full" onClick={() => setStep("cards")}>{doneToday ? "Học lại" : "Bắt đầu"}</Button>
        </div>
      </div>
    );
  }
  if (step === "cards") {
    return <DailyCards words={lesson.words} onDone={() => setStep("quiz")} />;
  }
  if (step === "quiz") {
    return (
      <QuizSession
        title="Quiz hôm nay"
        back="/"
        words={lesson.words}
        seed={`daily:${lesson.date}`}
        onFinish={(score) => {
          const quizXp = finishQuiz(`daily:${lesson.date}`, score);
          const dailyXp = finishDaily(score);
          return quizXp + dailyXp;
        }}
      />
    );
  }
  return null;
}

function DailyCards({ words, onDone }: { words: Word[]; onDone: () => void }) {
  const text = useText();
  const { markWord } = useLearning();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const word = words[index];
  if (!word) {
    return (
      <div className="px-4 pt-8 text-center">
        <Mascot className="mx-auto h-20 w-20" />
        <h2 className="mt-2 text-2xl font-extrabold">{text("Thuộc mặt chữ rồi")}</h2>
        <Button className="mt-4" onClick={onDone}>Sang quiz</Button>
      </div>
    );
  }
  return (
    <div>
      <ScreenHeader title="Thẻ hôm nay" back="/" />
      <div className="px-4">
        <p className="text-sm font-bold text-soft">{index + 1}/{words.length}</p>
        <div className="flip mt-3">
          <button type="button" className={`flip-inner w-full ${flipped ? "is-flipped" : ""}`} onClick={() => setFlipped((value) => !value)}>
            <CardFace word={word} side="front" />
            <CardFace word={word} side="back" />
          </button>
        </div>
        <div className="mt-3 flex justify-center"><SpeakButton text={word.hanzi} label="Nghe" /></div>
        <Button className="mt-4 w-full" variant="jade" onClick={() => { markWord(word.id, true); setFlipped(false); setIndex((current) => current + 1); }}>
          {text("Đã xem · tiếp")}
        </Button>
      </div>
    </div>
  );
}
