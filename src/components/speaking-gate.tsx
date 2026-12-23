"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { Lock } from "lucide-react";
import { speakingLocked } from "@/lib/speaking-lock";
import { UNLOCK_ALL } from "@/lib/unlock";
import { DEFAULT_PACKAGE, reachPaywallV24 } from "@/lib/promo";
import { usePromoV24 } from "@/lib/use-promo-v24";
import { REAL_STORE } from "@/lib/purchase";
import type { PackageId } from "@/lib/economy";
import { useText } from "@/i18n/locale";
import { useLearning } from "./providers";
import { PackageRows, UnsubscribedPackageNote, isPurchaseOk, useBuyPackage, usePackagePriceLabels } from "./package-sheet";
import { PostPurchaseBackupPrompt } from "./account-backup-card";

const noop = () => () => undefined;

/** True while Luyện nói is locked for this learner (no active 1 tháng / 12 tháng / Trọn đời package). */
export function useSpeakingLocked() {
  const { entitlement } = useLearning();
  return speakingLocked({ entitlement, unlockAll: UNLOCK_ALL });
}

/**
 * v38: Luyện nói and Khám phá open their real screen for everyone. Without an active package the real
 * content stays visible in the top half (view only), and a compact Gói học panel covers the bottom half,
 * sitting right above the bottom tab bar so the learner can always switch tabs.
 */
export function SpeakingGate({ children }: { children: ReactNode }) {
  return <PackageHalfGate kind="noi">{children}</PackageHalfGate>;
}

/** v37: Khám phá (/kham-pha/) opens only with an active learning package, same rule as Luyện nói. v38: half-screen Gói học panel. */
export function DiscoverGate({ children }: { children: ReactNode }) {
  return <PackageHalfGate kind="discover">{children}</PackageHalfGate>;
}

function PackageHalfGate({ kind, children }: { kind: "noi" | "discover"; children: ReactNode }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const locked = useSpeakingLocked();
  useEffect(() => {
    // First paywall visit starts the 24-hour -5% promo (then 3 days off), same as the package sheet.
    if (mounted && locked) reachPaywallV24(false);
  }, [mounted, locked]);
  if (!mounted) return null;
  if (!locked) return <>{children}</>;
  return <HalfPaywall kind={kind}>{children}</HalfPaywall>;
}

export function HalfPaywall({ kind, children }: { kind: "noi" | "discover"; children: ReactNode }) {
  const [pulse, setPulse] = useState(0);
  const panelRef = useRef<HTMLElement | null>(null);
  const nudge = () => {
    setPulse((n) => n + 1);
    panelRef.current?.scrollTo?.({ top: 0 });
  };
  return (
    <div data-half-paywall={kind} className="relative">
      {/* Real screen content, view only: links, buttons and the mic cannot be used while locked. */}
      <div inert aria-hidden className="pointer-events-none select-none" data-half-preview>
        {children}
      </div>
      {/* Transparent tap catcher over the preview: a tap gently pulses the Gói học panel. */}
      <div className="fixed inset-x-0 top-0 bottom-0 z-[15]" onClick={nudge} aria-hidden data-half-blocker />
      {/* Soft fade from the preview into the package panel. */}
      <div
        className="pointer-events-none fixed inset-x-0 z-[16] mx-auto h-16 w-full max-w-[480px] bg-gradient-to-b from-transparent to-[#faf5ec] bottom-[calc(50dvh+4.1rem+env(safe-area-inset-bottom))] min-[900px]:bottom-[50dvh]"
        aria-hidden
        data-half-fade
      />
      <HalfPackagePanel kind={kind} pulse={pulse} panelRef={panelRef} />
    </div>
  );
}

function HalfPackagePanel({ kind, pulse, panelRef }: { kind: "noi" | "discover"; pulse: number; panelRef: RefObject<HTMLElement | null> }) {
  const text = useText();
  const { premium, restore } = useLearning();
  const promo = usePromoV24(premium);
  const sale = promo.active && !premium;
  const buyPackage = useBuyPackage();
  const labels = usePackagePriceLabels();
  const [selected, setSelected] = useState<PackageId>(DEFAULT_PACKAGE);
  const [pending, setPending] = useState<"buy" | "restore" | null>(null);
  const [message, setMessage] = useState("");
  const [backup, setBackup] = useState(false);
  const price = labels(selected, sale);
  const priceLabel = sale ? price.sale : price.regular;
  const title = kind === "noi" ? "Mở khóa Luyện nói" : "Mở khóa Khám phá";
  // Restart the gentle pulse on every tap of the preview without remounting (keeps the chosen package).
  useEffect(() => {
    const el = panelRef.current;
    if (!pulse || !el || typeof el.animate !== "function") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    el.animate(
      [
        { transform: "translate(-50%, 0) scale(1)" },
        { transform: "translate(-50%, -6px) scale(1.015)", offset: 0.35 },
        { transform: "translate(-50%, 0) scale(1)" },
      ],
      { duration: 450, easing: "ease-out" },
    );
  }, [pulse, panelRef]);

  async function onBuy() {
    setPending("buy");
    setMessage("");
    const msg = await buyPackage(selected);
    setMessage(msg);
    setPending(null);
    if (isPurchaseOk(msg)) setBackup(true);
  }

  async function onRestore() {
    setPending("restore");
    setMessage(await restore());
    setPending(null);
  }

  return (
    <>
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="false"
        aria-label={text(title)}
        data-half-package-panel={kind}
        data-half-pulse={pulse}
        className={`fixed left-1/2 z-[25] max-h-[50dvh] w-full max-w-[480px] -translate-x-1/2 overflow-y-auto overscroll-contain rounded-t-[26px] bg-[#faf5ec] px-4 pt-2 pb-3 shadow-[0_-10px_30px_rgba(42,27,20,0.18)] bottom-[calc(4.1rem+env(safe-area-inset-bottom))] min-[900px]:bottom-0`}
      >
        <div className="mx-auto mb-1.5 h-1.5 w-10 rounded-full bg-[#d9cfc2]" aria-hidden />
        <div className="flex items-center justify-center gap-2 text-center">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#ffe1d6]"><Lock className="h-3.5 w-3.5 text-cinnabar" aria-hidden /></span>
          <h2 className="text-lg font-extrabold text-ink">{text(title)}</h2>
        </div>
        {!premium ? <UnsubscribedPackageNote compact /> : null}
        {sale ? (
          <div className="mt-1.5 flex justify-center">
            <span className="rounded-full bg-cinnabar px-3 py-0.5 text-[12px] font-extrabold text-white tabular-nums" data-promo-pill>🔥 {text("Ưu đãi giảm 5%")} · {text("Còn")} {promo.left}</span>
          </div>
        ) : null}
        <div className="mt-2">
          <PackageRows selected={selected} onSelect={setSelected} sale={sale} namePrefix />
        </div>
        <button
          type="button"
          data-half-package-buy
          disabled={pending !== null}
          onClick={() => void onBuy()}
          className="mt-2.5 h-12 w-full rounded-2xl bg-cinnabar text-base font-extrabold text-white shadow-sm disabled:opacity-60"
        >
          {pending === "buy" ? text("Đang xử lý...") : <>{text("Mở khóa ngay")} · <span data-half-price>{priceLabel}</span></>}
        </button>
        {!REAL_STORE ? <p className="mt-1 text-center text-[11px] text-soft">{text("Thanh toán giả lập: bấm mua sẽ mở khóa trên máy này, không trừ tiền.")}</p> : null}
        <button type="button" className="mt-0.5 w-full text-xs font-extrabold text-soft" onClick={() => void onRestore()} disabled={pending !== null}>
          {pending === "restore" ? text("Đang khôi phục...") : text("Khôi phục giao dịch")}
        </button>
        {message ? <p className="mt-1 text-center text-sm font-bold text-jade" role="status">{text(message)}</p> : null}
      </section>
      <PostPurchaseBackupPrompt open={backup} onClose={() => setBackup(false)} />
    </>
  );
}
