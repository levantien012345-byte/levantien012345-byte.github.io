"use client";

import dynamic from "next/dynamic";
import { useText } from "@/i18n/locale";
import { useQueryParam } from "@/lib/query";

const ChatThread = dynamic(() => import("@/components/chat-thread").then((mod) => mod.ChatThread), { ssr: false });

export default function Page() {
  const text = useText();
  const who = useQueryParam("who");
  if (!who) return <p className="px-4 pt-16 text-center font-bold">{text("Đang mở bài...")}</p>;
  return <ChatThread who={who} />;
}
