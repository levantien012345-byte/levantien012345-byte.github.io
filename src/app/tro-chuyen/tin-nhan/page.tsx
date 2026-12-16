"use client";

import { LoadingNote } from "@/components/loading-note";
import dynamic from "next/dynamic";

const MessageInbox = dynamic(() => import("@/components/chat-inbox").then((mod) => mod.MessageInbox), {
  ssr: false,
  loading: () => <LoadingNote label={"Đang mở…"} />,
});

export default function Page() {
  return <MessageInbox />;
}
