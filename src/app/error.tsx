"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="px-4 pt-16 text-center">
      <h1 className="text-2xl font-extrabold">Trang này vừa gặp lỗi</h1>
      <p className="mt-1 text-sm text-soft">Thử tải lại. Tiến độ học vẫn nằm trên máy.</p>
      <button type="button" className="mt-4 h-12 rounded-full bg-cinnabar px-5 font-extrabold text-white" onClick={reset}>
        Thử lại
      </button>
    </div>
  );
}
