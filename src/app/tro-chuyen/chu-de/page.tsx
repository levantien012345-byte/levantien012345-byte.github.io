"use client";

import { LoadingNote } from "@/components/loading-note";
import dynamic from "next/dynamic";

const TopicList = dynamic(() => import("@/components/chat-topics").then((mod) => mod.TopicList), {
  ssr: false,
  loading: () => <LoadingNote label={"Đang mở…"} />,
});

export default function Page() {
  return <TopicList />;
}
