"use client";

import Link from "next/link";
import { useLearning } from "@/components/providers";

export default function Page() {
  const { lesson, progress } = useLearning();
  const done = progress.dailies.includes(lesson.date);
  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <p className="text-xs font-extrabold tracking-wide text-cinnabar uppercase">Khám phá</p>
      <h1 className="text-3xl font-extrabold">Tìm bài để học</h1>
      <Link href="/hom-nay/" className="card mt-4 block bg-cinnabar p-4 text-white">
        <p className="text-xs font-bold text-white/80">Bài học hôm nay</p>
        <p className="text-2xl font-extrabold">{lesson.topic.title}</p>
        <p className="mt-1 text-sm">{done ? "Hôm nay đã xong" : "6 từ, khoảng 4 phút"}</p>
      </Link>
      <div className="mt-3 grid gap-2">
        <Link href="/viet/" className="card px-4 py-3 font-extrabold">Luyện viết chữ Hán</Link>
        <Link href="/chu-de/" className="card px-4 py-3 font-extrabold">Từ vựng hằng ngày</Link>
        <Link href="/di-lam/" className="card px-4 py-3 font-extrabold">Giao tiếp đi làm</Link>
        <Link href="/on-tap/" className="card px-4 py-3 font-extrabold">Ôn tập nhanh</Link>
      </div>
    </div>
  );
}
