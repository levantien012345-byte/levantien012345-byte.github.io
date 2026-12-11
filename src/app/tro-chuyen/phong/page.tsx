"use client";

import dynamic from "next/dynamic";
import { useText } from "@/i18n/locale";
import { useQueryParam } from "@/lib/query";

const LiveRoom = dynamic(() => import("@/components/live/live-room").then((mod) => mod.LiveRoom), { ssr: false });

export default function Page() {
  const text = useText();
  const id = useQueryParam("id");
  if (!id) return <p className="px-4 pt-16 text-center font-bold">{text("Đang vào phòng...")}</p>;
  return <LiveRoom id={id} />;
}
