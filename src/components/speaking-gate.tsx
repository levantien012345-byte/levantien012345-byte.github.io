"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { Lock, Mic } from "lucide-react";
import { speakingLocked } from "@/lib/speaking-lock";
import { UNLOCK_ALL } from "@/lib/unlock";
import { DEFAULT_PACKAGE, openPackageSheet, reachPaywallV24 } from "@/lib/promo";
import { useText } from "@/i18n/locale";
import { Mascot } from "./mascot";
import { ScreenHeader, useLearning } from "./providers";
import { Button } from "./ui/button";

const noop = () => () => undefined;

/** True while Luyện nói is locked for this learner (no active 1 tháng / 12 tháng / Trọn đời package). */
export function useSpeakingLocked() {
  const { entitlement } = useLearning();
  return speakingLocked({ entitlement, unlockAll: UNLOCK_ALL });
}

/** v37: start the -5% promo (first paywall only) and open the compact 3-package sheet right away. */
export function openUpgradeSheet() {
  reachPaywallV24(false);
  openPackageSheet(DEFAULT_PACKAGE, true);
}

/** Wraps every screen under /noi/. Without an active package it shows the upgrade card and opens the package sheet. */
export function SpeakingGate({ children }: { children: ReactNode }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const locked = useSpeakingLocked();
  useEffect(() => {
    if (mounted && locked) openUpgradeSheet();
  }, [mounted, locked]);
  if (!mounted) return null;
  if (!locked) return <>{children}</>;
  return <SpeakingLockCard />;
}

export function SpeakingLockCard() {
  const text = useText();
  return (
    <div data-speaking-lock>
      <ScreenHeader title={text("Luyện nói")} back="/" />
      <div className="px-4 pt-2">
        <div className="card overflow-hidden">
          <div className="bg-[#2a1b14] px-5 py-6 text-white">
            <div className="flex items-center gap-3">
              <Mascot mood="think" className="h-16 w-16" />
              <span className="grid h-12 w-12 place-items-center rounded-full bg-white/10"><Lock className="h-6 w-6 text-gold" aria-hidden /></span>
            </div>
            <p className="mt-3 text-xs font-extrabold tracking-wide text-gold uppercase">{text("Luyện nói")}</p>
            <h1 className="text-2xl font-extrabold">{text("Luyện nói cần gói nâng cấp")}</h1>
            <p className="mt-1 text-sm leading-6 text-white/80">{text("Mua gói nâng cấp 1 tháng, 12 tháng hoặc Trọn đời để mở toàn bộ Luyện nói: luyện nói từng câu, hội thoại đóng vai và phòng luyện.")}</p>
          </div>
          <div className="p-5">
            <ul className="space-y-1 text-sm leading-6">
              <li className="flex items-start gap-2"><Mic className="mt-1 h-4 w-4 shrink-0 text-cinnabar" aria-hidden />{text("Luyện nói mở đúng theo thời hạn gói bạn mua: 1 tháng, 12 tháng hoặc trọn đời. Hết hạn gói, Luyện nói tự khóa lại.")}</li>
              <li>📚 {text("Phần học từ vựng và câu trong bài vẫn mở để bạn học kiếm xu và mở chủ đề tiếp theo.")}</li>
            </ul>
            <Button className="mt-4 w-full" variant="jade" data-open-upgrade onClick={openUpgradeSheet}>{text("Mở khóa bằng gói nâng cấp")}</Button>
            <Button asChild className="mt-2 w-full" variant="outline"><Link href="/">{text("Quay lại học")}</Link></Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** v37: Khám phá (/kham-pha/) opens only with an active learning package, same rule as Luyện nói. */
export function DiscoverGate({ children }: { children: ReactNode }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const locked = useSpeakingLocked();
  useEffect(() => {
    if (mounted && locked) openUpgradeSheet();
  }, [mounted, locked]);
  if (!mounted) return null;
  if (!locked) return <>{children}</>;
  return <DiscoverLockCard />;
}

export function DiscoverLockCard() {
  const text = useText();
  return (
    <div data-discover-lock>
      <ScreenHeader title={text("Khám phá")} back="/" />
      <div className="px-4 pt-2">
        <div className="card overflow-hidden">
          <div className="bg-[#2a1b14] px-5 py-6 text-white">
            <div className="flex items-center gap-3">
              <Mascot mood="think" className="h-16 w-16" />
              <span className="grid h-12 w-12 place-items-center rounded-full bg-white/10"><Lock className="h-6 w-6 text-gold" aria-hidden /></span>
            </div>
            <p className="mt-3 text-xs font-extrabold tracking-wide text-gold uppercase">{text("Khám phá")}</p>
            <h1 className="text-2xl font-extrabold">{text("Khám phá cần gói nâng cấp")}</h1>
            <p className="mt-1 text-sm leading-6 text-white/80">{text("Mua gói nâng cấp 1 tháng, 12 tháng hoặc Trọn đời để mở Khám phá.")}</p>
          </div>
          <div className="p-5">
            <Button className="w-full" variant="jade" data-open-upgrade onClick={openUpgradeSheet}>{text("Mở khóa bằng gói nâng cấp")}</Button>
            <Button asChild className="mt-2 w-full" variant="outline"><Link href="/">{text("Quay lại học")}</Link></Button>
          </div>
        </div>
      </div>
    </div>
  );
}
