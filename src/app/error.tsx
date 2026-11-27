"use client";

import { useText } from "@/i18n/locale";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  const text = useText();
  return (
    <div className="px-4 pt-16 text-center">
      <h1 className="text-2xl font-extrabold">{text("Trang này vừa gặp lỗi")}</h1>
      <p className="mt-1 text-sm text-soft">{text("Thử tải lại. Tiến độ học vẫn nằm trên máy.")}</p>
      <button type="button" className="mt-4 h-12 rounded-full bg-cinnabar px-5 font-extrabold text-white" onClick={reset}>
        {text("Thử lại")}
      </button>
    </div>
  );
}
