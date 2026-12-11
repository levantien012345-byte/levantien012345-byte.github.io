"use client";

import { LoadingNote } from "@/components/loading-note";
import dynamic from "next/dynamic";

const GuessGame = dynamic(() => import("@/components/chat-guess").then((mod) => mod.GuessGame), {
  ssr: false,
  loading: () => <LoadingNote label={"Đang mở…"} />,
});

export default function Page() {
  return <GuessGame />;
}
