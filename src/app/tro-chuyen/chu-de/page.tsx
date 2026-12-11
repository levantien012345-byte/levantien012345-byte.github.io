"use client";

import { LoadingNote } from "@/components/loading-note";
import dynamic from "next/dynamic";

const LiveTopics = dynamic(() => import("@/components/live/live-topics").then((mod) => mod.LiveTopics), {
  ssr: false,
  loading: () => <LoadingNote label={"Đang mở…"} />,
});

export default function Page() {
  return <LiveTopics />;
}
