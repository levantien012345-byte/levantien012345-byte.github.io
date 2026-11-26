"use client";

import Link from "next/link";
import { dailyTopics, workTopics } from "@/lib/content";
import { knownInTopic } from "@/lib/learn";
import { Mascot } from "./mascot";
import { useLearning } from "./providers";
import { TopicCard } from "./study";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";

export function HomeScreen() {
  const { greetingText, progress, level, lesson, premium } = useLearning();
  const studiedToday = progress.lastActiveDate === lesson.date;
  const doneToday = progress.dailies.includes(lesson.date);
  const freeWork = workTopics.filter((topic) => topic.free).length;
  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-3">
        <Mascot mood={studiedToday ? "cheer" : "happy"} className="h-[72px] w-[72px]" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-soft">Tiểu Long</p>
          <h1 className="text-2xl leading-tight font-extrabold">{greetingText}</h1>
        </div>
        <div className="rounded-full bg-white px-3 py-2 text-center shadow-sm">
          <p className="text-lg leading-none font-extrabold">{progress.streak}</p>
          <p className="text-[11px] font-bold text-soft">{progress.streak ? "ngày lửa" : "chưa có lửa"}</p>
        </div>
      </div>

      <div className="card mt-4 p-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-extrabold tracking-wide text-soft uppercase">Cấp {level.level}</p>
            <p className="text-xl font-extrabold">{level.name}</p>
          </div>
          <p className="text-sm font-extrabold text-gold-deep">{progress.xp} XP</p>
        </div>
        <Progress className="mt-3" value={level.ratio * 100} />
        <p className="mt-2 text-xs font-semibold text-soft">
          {level.next ? `Còn ${level.next.xp - progress.xp} XP tới ${level.next.name}` : "Bạn đã tới cấp cao nhất."}
        </p>
      </div>

      {!progress.welcomed ? <Welcome /> : null}

      <Link href="/hom-nay/" className="mt-4 block rounded-[28px] bg-cinnabar p-5 text-white shadow-[0_14px_30px_rgb(226_61_43/28%)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold tracking-wide text-white/80 uppercase">Bài học hôm nay</p>
            <h2 className="mt-1 text-3xl font-extrabold">{lesson.topic.title}</h2>
            <p className="mt-2 text-sm leading-6 text-white/90">6 từ mới · quiz ngắn · khoảng 4 phút</p>
          </div>
          <span className="hanzi grid h-14 w-14 place-items-center rounded-2xl border-2 border-white/80 text-3xl">学</span>
        </div>
        <span className="mt-4 inline-flex h-11 items-center rounded-full bg-white px-4 text-sm font-extrabold text-cinnabar">
          {doneToday ? "Học lại" : "Học ngay"}
        </span>
      </Link>

      {!studiedToday && progress.streak > 0 ? (
        <p className="mt-3 text-center text-sm font-bold text-cinnabar">Học một bài hôm nay để giữ lửa {progress.streak} ngày.</p>
      ) : null}

      <div className="mt-6 flex items-end justify-between">
        <h2 className="text-lg font-extrabold">Từ vựng hằng ngày</h2>
        <Link href="/chu-de/" className="text-sm font-extrabold text-cinnabar">Tất cả</Link>
      </div>
      <div className="mt-2 grid gap-2">
        {dailyTopics.slice(0, 4).map((topic) => (
          <TopicCard key={topic.slug} topic={topic} />
        ))}
      </div>

      <Link href="/di-lam/" className="card mt-4 flex items-center gap-3 p-4">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#2a1b14] text-2xl">厂</span>
        <span className="min-w-0">
          <span className="block font-extrabold">Giao tiếp đi làm</span>
          <span className="mt-0.5 block text-sm leading-5 text-soft">Văn phòng và công xưởng. {freeWork} bài miễn phí{premium ? " · bạn đã mở khóa hết" : ` · ${workTopics.length - freeWork} bài trong gói`}.</span>
        </span>
      </Link>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button asChild variant="outline"><Link href="/viet/">Luyện viết</Link></Button>
        <Button asChild variant="outline"><Link href="/noi/">Luyện nói</Link></Button>
      </div>
      <p className="mt-4 text-center text-xs font-semibold text-soft">
        Đã thuộc {dailyTopics.reduce((sum, topic) => sum + knownInTopic(progress, topic), 0)} từ hằng ngày
      </p>
    </div>
  );
}

function Welcome() {
  const { dismissWelcome } = useLearning();
  return (
    <div className="card mt-4 flex gap-3 p-4">
      <Mascot className="h-14 w-14 shrink-0" />
      <div>
        <p className="font-extrabold">Mình là Tiểu Long.</p>
        <p className="mt-1 text-sm leading-6 text-soft">Mỗi ngày một bài ngắn là nhớ lâu. Bấm nghe để máy đọc tiếng Trung.</p>
        <button type="button" className="mt-2 text-sm font-extrabold text-cinnabar" onClick={dismissWelcome}>Đã hiểu</button>
      </div>
    </div>
  );
}
