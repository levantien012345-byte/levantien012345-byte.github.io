"use client";

import { useEffect, useRef, useState } from "react";
import { Play, X } from "lucide-react";
import { useText } from "@/i18n/locale";
import { adsAvailable, showRewardedAd } from "@/lib/live/ads";
import { HOME_AD_XU, homeAdsLeftToday } from "@/lib/home-ad-xu";
import { useLearning } from "./providers";

const WEB_AD_SECONDS = 5;

type Phase = "idle" | "native" | "playing" | "done" | "limit" | "unavailable" | "closed";

/** v38: Home top-center "▶ QC +1 xu" button (replaces the gold "Cấp n" badge). */
export function HomeAdButton() {
  const text = useText();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        data-home-ad-btn
        onClick={() => setOpen(true)}
        aria-label={text("Xem 1 quảng cáo nhận +1 xu")}
        className="pointer-events-auto flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#f59e0b] to-[#ea580c] px-3 text-white shadow-md ring-4 ring-[#fed7aa]/70 active:scale-95"
      >
        <Play className="h-4 w-4 fill-current" aria-hidden />
        <span className="text-xs font-extrabold whitespace-nowrap">{text("QC +1 xu")}</span>
      </button>
      {open ? <HomeAdModal onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function HomeAdModal({ onClose }: { onClose: () => void }) {
  const text = useText();
  const { today, rewardAdXu } = useLearning();
  const [phase, setPhase] = useState<Phase>("idle");
  const [left, setLeft] = useState(WEB_AD_SECONDS);
  const [gained, setGained] = useState(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (timer.current !== null) window.clearInterval(timer.current);
    };
  }, [onClose]);

  function pay() {
    const result = rewardAdXu();
    if (result === "limit") {
      setPhase("limit");
      return;
    }
    setGained(result);
    setPhase("done");
  }

  async function start() {
    if (homeAdsLeftToday(today) <= 0) {
      setPhase("limit");
      return;
    }
    if (adsAvailable()) {
      setPhase("native");
      const result = await showRewardedAd();
      if (result === "rewarded") pay();
      else if (result === "limit") setPhase("limit");
      else if (result === "closed") setPhase("closed");
      else setPhase("unavailable");
      return;
    }
    // Web / Safari preview: no native AdMob, so play a 5-second sample ad, then pay +1 xu.
    setPhase("playing");
    setLeft(WEB_AD_SECONDS);
    const startedAt = Date.now();
    timer.current = window.setInterval(() => {
      const remaining = WEB_AD_SECONDS - Math.floor((Date.now() - startedAt) / 1000);
      if (remaining > 0) {
        setLeft(remaining);
        return;
      }
      if (timer.current !== null) window.clearInterval(timer.current);
      timer.current = null;
      setLeft(0);
      pay();
    }, 250);
  }

  const busy = phase === "playing" || phase === "native";

  return (
    <div className="pointer-events-auto fixed inset-0 z-[80] flex items-center justify-center bg-ink/50 px-5" onClick={() => { if (!busy) onClose(); }} data-home-ad-modal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={text("Xem 1 quảng cáo nhận +1 xu")}
        className="relative w-full max-w-sm rounded-[26px] bg-[#faf5ec] px-5 pt-5 pb-4 text-center shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" onClick={onClose} disabled={busy} aria-label={text("Đóng")} className="absolute top-3 right-3 grid h-8 w-8 place-items-center rounded-full bg-white text-soft shadow-xs disabled:opacity-40">
          <X className="h-4 w-4" />
        </button>
        <h2 className="px-6 text-lg font-extrabold text-ink">{text("Xem 1 quảng cáo nhận +1 xu")}</h2>
        <p className="mt-1 text-[13px] leading-5 text-soft">{text("Xem hết 1 quảng cáo ngắn để nhận +1 xu mở bài học.")}</p>
        <div className="relative mt-3 grid h-36 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#2a1b14] to-[#5a3a26] text-white" data-home-ad-video>
          {phase === "playing" ? (
            <div>
              <p className="text-sm font-extrabold text-gold">{text("Đang phát quảng cáo…")}</p>
              <p className="mt-1 text-4xl font-extrabold tabular-nums" data-home-ad-countdown>{left}s</p>
            </div>
          ) : phase === "done" ? (
            <p className="text-3xl font-extrabold text-gold" data-home-ad-reward-done>+{text("{n} xu", { n: gained || HOME_AD_XU })}</p>
          ) : (
            <span className="grid h-14 w-14 place-items-center rounded-full bg-white/15"><Play className="h-7 w-7 fill-current" aria-hidden /></span>
          )}
          <span className="absolute right-2 bottom-2 rounded-full bg-gold px-2.5 py-0.5 text-xs font-extrabold text-ink">+{text("{n} xu", { n: HOME_AD_XU })}</span>
        </div>
        {phase === "done" ? <p className="mt-2 text-sm font-extrabold text-jade" role="status" data-home-ad-status>{text("Đã cộng +1 xu!")}</p> : null}
        {phase === "limit" ? <p className="mt-2 text-sm font-bold text-cinnabar" role="status" data-home-ad-status>{text("Hôm nay đã hết lượt quảng cáo.")}</p> : null}
        {phase === "unavailable" ? <p className="mt-2 text-sm font-bold text-cinnabar" role="status" data-home-ad-status>{text("Chưa có quảng cáo. Bạn thử lại sau nhé.")}</p> : null}
        {phase === "closed" ? <p className="mt-2 text-sm font-bold text-cinnabar" role="status" data-home-ad-status>{text("Bạn cần xem hết quảng cáo để nhận xu.")}</p> : null}
        {phase === "done" || phase === "limit" ? (
          <button type="button" onClick={onClose} className="mt-3 h-12 w-full rounded-2xl bg-cinnabar text-base font-extrabold text-white shadow-sm" data-home-ad-close>
            {text("Đóng")}
          </button>
        ) : (
          <>
            <button
              type="button"
              data-home-ad-watch
              disabled={busy}
              onClick={() => void start()}
              className="mt-3 h-12 w-full rounded-2xl bg-gradient-to-r from-[#f59e0b] to-[#ea580c] text-base font-extrabold text-white shadow-sm disabled:opacity-60"
            >
              {busy ? text("Đang phát quảng cáo…") : text("Xem quảng cáo (+1 xu)")}
            </button>
            <button type="button" onClick={onClose} disabled={busy} className="mt-1.5 w-full py-1 text-sm font-extrabold text-soft disabled:opacity-40" data-home-ad-later>
              {text("Để sau")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
