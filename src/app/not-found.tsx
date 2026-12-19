"use client";

import Link from "next/link";
import { useText } from "@/i18n/locale";

export default function NotFound() {
  const text = useText();
  return (
    <div className="px-4 pt-16 text-center">
      <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-5xl">?</p>
      <h1 className="mt-2 text-2xl font-extrabold">{text("Không thấy trang này")}</h1>
      <p className="mt-1 text-sm text-soft">{text("Quay về bài học hôm nay nhé.")}</p>
      <Link href="/" className="mt-4 inline-flex h-12 items-center rounded-full bg-cinnabar px-5 font-extrabold text-white">
        {text("Về trang chủ")}
      </Link>
    </div>
  );
}
