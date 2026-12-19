"use client";

import { useEffect, useState } from "react";
import { formatCountdown, promoV24State, usePromoV24Start, type PromoV24 } from "@/lib/promo";

/** v24 promo state for this learner, re-computed every second so the countdown ticks live. */
export function usePromoV24(paid: boolean): PromoV24 & { left: string } {
  const startedAt = usePromoV24Start();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    const onVisible = () => setNow(Date.now());
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  const state = promoV24State(startedAt, now, paid);
  return { ...state, left: formatCountdown(state.remainingMs) };
}
