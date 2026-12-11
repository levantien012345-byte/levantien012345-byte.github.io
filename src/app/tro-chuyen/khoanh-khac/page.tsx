"use client";

import { LoadingNote } from "@/components/loading-note";
import dynamic from "next/dynamic";

const MomentsFeed = dynamic(() => import("@/components/chat-moments").then((mod) => mod.MomentsFeed), {
  ssr: false,
  loading: () => <LoadingNote label={"Đang mở…"} />,
});

export default function Page() {
  return <MomentsFeed />;
}
