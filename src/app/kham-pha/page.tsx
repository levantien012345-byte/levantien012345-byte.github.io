"use client";

import Link from "next/link";
import { useLearning } from "@/components/providers";
import { DiscoverGate } from "@/components/speaking-gate";
import { useText } from "@/i18n/locale";
import { XU_UNLOCK } from "@/lib/unlock";

export default function Page() {
  return (
    <DiscoverGate>
      <DiscoverScreen />
    </DiscoverGate>
  );
}

function DiscoverScreen() {
  const text = useText();
  const { lesson, progress } = useLearning();
  const done = progress.dailies.includes(lesson.date);
  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <p className="text-xs font-extrabold tracking-wide text-cinnabar uppercase">{text("Khám phá")}</p>
      <h1 className="text-3xl font-extrabold">{text("Tìm bài để học")}</h1>
      <Link href="/hom-nay/" className="card mt-4 block bg-cinnabar! p-4 text-white">
        <p className="text-xs font-bold text-white/80">{text("Bài học hôm nay")}</p>
        <p className="text-2xl font-extrabold">{text(lesson.topic.title)}</p>
        <p className="mt-1 text-sm">{done ? text("Hôm nay đã xong") : text("6 từ, khoảng 4 phút")}</p>
      </Link>
      <div className="mt-4 space-y-2">
        <Link href="/bai/?id=l1-01" className="card block p-4">
          <p className="text-xs font-extrabold text-jade">{text("Miễn phí · HSK 1")}</p>
          <h2 className="font-extrabold">{text("Chào một câu, nhớ cả buổi")}</h2>
          <p className="text-sm text-soft">{text("Bài ngắn: nghe, nói lại, rồi tô chữ.")}</p>
        </Link>
        <Link href="/bai/?id=l2-01" className="card block p-4">
          <p className="text-xs font-extrabold text-[#c98412]">HSK 2</p>
          <h2 className="font-extrabold">{text("Vì mưa nên đổi xe")}</h2>
          <p className="text-sm text-soft">{text(XU_UNLOCK ? "Mẫu câu vì-nên. Mở bằng xu." : "Mẫu câu vì-nên. Mở bằng xu hoặc gói học.")}</p>
        </Link>
      </div>
      <div className="mt-3 grid gap-2">
        <Link href="/viet/" className="card px-4 py-3 font-extrabold">{text("Luyện viết chữ Hán")}</Link>
        <Link href="/chu-de/" className="card px-4 py-3 font-extrabold">{text("Từ vựng hằng ngày")}</Link>
        <Link href="/di-lam/" className="card px-4 py-3 font-extrabold">{text("Giao tiếp đi làm")}</Link>
        <Link href="/on-tap/" className="card px-4 py-3 font-extrabold">{text("Ôn tập nhanh")}</Link>
      </div>
    </div>
  );
}
