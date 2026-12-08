"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatCountdown, promoActive, promoRemaining, usePromoStart } from "@/lib/promo";
import { useText } from "@/i18n/locale";
import { PURCHASES_AVAILABLE } from "@/lib/purchase";

export function PromoBanner({ premium }: { premium: boolean }) {
  const text = useText();
  const startedAt = usePromoStart();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  if (!PURCHASES_AVAILABLE || premium || !promoActive(startedAt, now)) return null;
  return (
    <Link href="/mua-goi/" className="mx-3 mt-2 block rounded-2xl bg-[#2a1b14] px-3 py-2 text-white shadow-md hover:brightness-110">
      <p className="text-xs font-bold text-gold">{text("Giảm 10% cho người mới")}</p>
      <p className="text-sm font-extrabold">{text("Còn {time}", { time: formatCountdown(promoRemaining(startedAt, now)) })}</p>
    </Link>
  );
}

export function usePromoClock() {
  const startedAt = usePromoStart();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return { active: promoActive(startedAt, now), left: formatCountdown(promoRemaining(startedAt, now)) };
}
