"use client";

import dynamic from "next/dynamic";

const MomentsFeed = dynamic(() => import("@/components/chat-moments").then((mod) => mod.MomentsFeed), {
  ssr: false,
  loading: () => <p className="px-4 pt-16 text-center font-bold">Đang mở…</p>,
});

export default function Page() {
  return <MomentsFeed />;
}
