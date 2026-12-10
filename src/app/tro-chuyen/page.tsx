"use client";

import { LoadingNote } from "@/components/loading-note";
import dynamic from "next/dynamic";

const ChatHub = dynamic(() => import("@/components/chat-hub").then((mod) => mod.ChatHub), {
  ssr: false,
  loading: () => <LoadingNote label={"Đang mở…"} />,
});

export default function Page() {
  return <ChatHub />;
}
