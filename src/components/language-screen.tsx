"use client";

import { setLocale } from "@/i18n/locale";
import { Mascot } from "./mascot";

export function LanguageScreen() {
  return (
    <div className="min-h-dvh bg-[linear-gradient(180deg,#c9eef2,#fff6ea)] px-6 pt-[max(3rem,env(safe-area-inset-top))]">
      <Mascot className="h-24 w-24" />
      <p className="mt-4 text-sm font-extrabold text-cinnabar">Tiểu Long · เสี่ยวหลง</p>
      <h1 className="mt-1 text-3xl font-extrabold">Chọn ngôn ngữ</h1>
      <p className="mt-1 text-sm leading-6 text-soft">Ngôn ngữ giao diện và nghĩa của từ, câu, bài khóa.</p>
      <p className="text-sm leading-6 text-soft">เลือกภาษาของหน้าจอ และความหมายของคำ ประโยค และบทอ่าน</p>
      <div className="mt-6 grid gap-3">
        <button type="button" className="h-14 rounded-2xl bg-white text-left px-4 text-lg font-extrabold shadow-sm" onClick={() => setLocale("vi")}>
          Tiếng Việt
        </button>
        <button type="button" className="h-14 rounded-2xl bg-white text-left px-4 text-lg font-extrabold shadow-sm" onClick={() => setLocale("th")}>
          ภาษาไทย
        </button>
      </div>
    </div>
  );
}
