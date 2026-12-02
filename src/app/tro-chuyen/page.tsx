"use client";

import dynamic from "next/dynamic";

const ChatHub = dynamic(() => import("@/components/chat-hub").then((mod) => mod.ChatHub), {
  ssr: false,
  loading: () => <p className="px-4 pt-16 text-center font-bold">Đang mở…</p>,
});

export default function Page() {
  return <ChatHub />;
}
