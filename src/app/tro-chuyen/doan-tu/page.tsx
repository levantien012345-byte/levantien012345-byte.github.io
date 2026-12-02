"use client";

import dynamic from "next/dynamic";

const GuessGame = dynamic(() => import("@/components/chat-guess").then((mod) => mod.GuessGame), {
  ssr: false,
  loading: () => <p className="px-4 pt-16 text-center font-bold">Đang mở…</p>,
});

export default function Page() {
  return <GuessGame />;
}
