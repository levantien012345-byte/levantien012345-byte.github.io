"use client";

import { LoadingNote } from "@/components/loading-note";
import dynamic from "next/dynamic";

const FriendsScreen = dynamic(() => import("@/components/chat-friends").then((mod) => mod.FriendsScreen), {
  ssr: false,
  loading: () => <LoadingNote label={"Đang mở…"} />,
});

export default function Page() {
  return <FriendsScreen />;
}
