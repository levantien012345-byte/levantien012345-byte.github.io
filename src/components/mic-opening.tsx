"use client";

import { useSyncExternalStore } from "react";
import { micReadyState, subscribeMicReady } from "@/lib/mic-v2";

/**
 * v33: true while a v2 listen has started but the microphone is not open yet (before onaudiostart).
 * The UI shows the existing, already translated "Đang mở mic" label until then, so the learner
 * does not start speaking before iPhone's mic is really live.
 */
export function useMicOpening() {
  return useSyncExternalStore(subscribeMicReady, micReadyState, () => "idle" as const) === "opening";
}
