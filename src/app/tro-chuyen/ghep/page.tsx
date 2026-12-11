"use client";

import dynamic from "next/dynamic";
import { LoadingNote } from "@/components/loading-note";
import { RoomGate } from "@/components/live/room-terms";

const LiveMatch = dynamic(() => import("@/components/live/live-match").then((mod) => mod.LiveMatch), {
  ssr: false,
  loading: () => <LoadingNote label={"Đang mở…"} />,
});

export default function Page() {
  return (
    <RoomGate>
      <LiveMatch />
    </RoomGate>
  );
}
