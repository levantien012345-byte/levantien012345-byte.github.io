"use client";

import { useEffect, useState } from "react";
import { formatCountdown, promoV24State, usePromoV24Start, type PromoV24 } from "@/lib/promo";
import { REAL_STORE } from "@/lib/purchase";

/**
 * v24 promo state for this learner, re-computed every second so the countdown ticks live.
 * App Store builds (NEXT_PUBLIC_PURCHASE_PROVIDER=app-store): the -5% promo is always off, so every package screen
 * shows the plain StoreKit price (or the base price until StoreKit answers) with no -5% badge, crossed-out price or
 * countdown. Apple charges the product's real price, so the displayed price must match the checkout sheet.
 */
export const STORE_PROMO_ALLOWED = !REAL_STORE;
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
  const state = STORE_PROMO_ALLOWED ? promoV24State(startedAt, now, paid) : { started: false, active: false, remainingMs: 0 };
  return { ...state, left: formatCountdown(state.remainingMs) };
}
