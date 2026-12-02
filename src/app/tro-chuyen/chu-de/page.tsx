"use client";

import dynamic from "next/dynamic";

const TopicList = dynamic(() => import("@/components/chat-topics").then((mod) => mod.TopicList), {
  ssr: false,
  loading: () => <p className="px-4 pt-16 text-center font-bold">Đang mở…</p>,
});

export default function Page() {
  return <TopicList />;
}
