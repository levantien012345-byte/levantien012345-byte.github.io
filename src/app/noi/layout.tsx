"use client";

import type { ReactNode } from "react";
import { SpeakingGate } from "@/components/speaking-gate";

/** Every Luyện nói screen (/noi/, /noi/luyen/, /noi/hoi-thoai/, /noi/phong/) needs an active learning package. */
export default function Layout({ children }: { children: ReactNode }) {
  return <SpeakingGate>{children}</SpeakingGate>;
}
