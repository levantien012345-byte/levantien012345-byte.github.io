"use client";

import Link from "next/link";
import { allTopics } from "@/lib/content";
import { isTopicUnlocked } from "@/lib/learn";
import { Mascot } from "@/components/mascot";
import { useLearning } from "@/components/providers";
import { useText } from "@/i18n/locale";

export default function Page() {
  const text = useText();
  const { premium } = useLearning();
  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <p className="text-xs font-extrabold tracking-wide text-cinnabar uppercase">{text("Trò chuyện")}</p>
      <h1 className="text-3xl font-extrabold">{text("Nói với Tiểu Long")}</h1>
      <p className="text-sm text-soft">{text("Đang online: 12 người học (số minh họa, chưa có máy chủ).")}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link href="/noi/phong/" className="card p-3 font-extrabold">{text("Ghép nhóm")}</Link>
        <Link href="/on-tap/" className="card p-3 font-extrabold">{text("Đoán từ")}</Link>
        <Link href="/kham-pha/" className="card p-3 font-extrabold">{text("Khoảnh khắc")}</Link>
        <Link href="/noi/hoi-thoai/" className="card p-3 font-extrabold">{text("Chủ đề")}</Link>
      </div>
      <Link href="/noi/phong/" className="card mt-4 flex items-center gap-3 p-4">
        <Mascot className="h-14 w-14" />
        <span>
          <span className="block font-extrabold">{text("Phòng luyện")}</span>
          <span className="text-sm text-soft">{text("Tạo mã phòng và đóng vai cùng Tiểu Long.")}</span>
        </span>
      </Link>
      <ul className="mt-4 space-y-2">
        {allTopics.map((topic) => {
          const open = isTopicUnlocked(topic, premium);
          return (
            <li key={topic.slug}>
              <Link href={open ? `/noi/hoi-thoai/?bai=${topic.slug}` : "/mua-goi/"} className="card block px-4 py-3">
                <p className="text-xs font-bold text-soft">{text(topic.title)}</p>
                <p className="font-extrabold">{open ? text(topic.dialogue.title) : text("Hội thoại trong gói học")}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
