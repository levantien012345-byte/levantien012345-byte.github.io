"use client";

import { useState, useSyncExternalStore } from "react";
import { PlayCircle } from "lucide-react";
import { useText } from "@/i18n/locale";
import { adsAvailable, adsLeftToday, DAILY_REWARDED_LIMIT, REWARDED_AD_XU, showRewardedAd } from "@/lib/live/ads";
import { useLearning } from "../providers";

/** "Watch an ad, +1 xu". Only in the iPhone/Android app; hidden on the website. */
export function RewardedAdButton({ className = "" }: { className?: string }) {
  const text = useText();
  const { grantXu } = useLearning();
  const available = useSyncExternalStore(noop, adsAvailable, () => false);
  const [, setTick] = useState(0);
  const left = available ? adsLeftToday() : DAILY_REWARDED_LIMIT;
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  if (!available) return null;
  return (
    <div className={className}>
      <button
        type="button"
        disabled={busy || left <= 0}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#3b82f6] px-4 text-sm font-extrabold text-white disabled:opacity-50"
        onClick={async () => {
          setBusy(true);
          setNote("");
          const result = await showRewardedAd();
          setBusy(false);
          setTick((n) => n + 1);
          if (result === "rewarded") {
            grantXu(REWARDED_AD_XU);
            setNote(text("Nhận {n} xu.", { n: REWARDED_AD_XU }));
          } else if (result === "limit") setNote(text("Hôm nay đã hết lượt quảng cáo."));
          else if (result === "unavailable") setNote(text("Chưa có quảng cáo. Bạn thử lại sau nhé."));
        }}
      >
        <PlayCircle className="h-5 w-5" aria-hidden />
        {left > 0 ? text("Xem quảng cáo +{n} xu (còn {left}/{max} hôm nay)", { n: REWARDED_AD_XU, left, max: DAILY_REWARDED_LIMIT }) : text("Hôm nay đã hết lượt quảng cáo.")}
      </button>
      {note ? <p className="mt-2 text-center text-sm font-bold text-jade" role="status">{note}</p> : null}
    </div>
  );
}

function noop() {
  return () => undefined;
}
