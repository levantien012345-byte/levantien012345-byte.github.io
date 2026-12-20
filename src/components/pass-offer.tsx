"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DEFAULT_PACKAGE, openPackageSheet, reachPaywallV24 } from "@/lib/promo";
import type { PackageId } from "@/lib/economy";
import { REAL_STORE } from "@/lib/purchase";
import { useQueryParam } from "@/lib/query";
import { usePromoV24 } from "@/lib/use-promo-v24";
import { useText } from "@/i18n/locale";
import { useLearning } from "./providers";
import { PostPurchaseBackupPrompt } from "./account-backup-card";
import { PackageRows, isPurchaseOk, useBuyPackage } from "./package-sheet";
import { autoSyncCloud } from "@/lib/account-backup";

/**
 * v24: the three learning packages as one extra-compact card (Trọn đời + "Phổ biến" selected by default).
 * Shown on /mua-goi/, on a locked lesson past L1-7 and inside the room-owner sheet.
 * Reaching it from a locked lesson (topicTitle) or a package-locked map node (/mua-goi/?gate=1) is the
 * paywall gate: the first time, it starts the 24-hour -5% promo and opens the compact 3-package sheet.
 */
export function PassOffer({ topicTitle, compact = false }: { topicTitle?: string; blurb?: string; compact?: boolean }) {
  const text = useText();
  const gateParam = useQueryParam("gate");
  const { premium, entitlement, restore } = useLearning();
  const promo = usePromoV24(premium);
  const buyPackage = useBuyPackage();
  const [selected, setSelected] = useState<PackageId>(DEFAULT_PACKAGE);
  const [pending, setPending] = useState<"buy" | "restore" | null>(null);
  const [message, setMessage] = useState("");
  const [showBackupPrompt, setShowBackupPrompt] = useState(false);

  const gate = !compact && (Boolean(topicTitle) || gateParam === "1");
  useEffect(() => {
    if (!gate || premium) return;
    const first = reachPaywallV24(premium);
    // On /mua-goi/ the compact card is already on screen; elsewhere (locked lesson) open the sheet.
    if (first && !window.location.pathname.startsWith("/mua-goi")) openPackageSheet(DEFAULT_PACKAGE, true);
  }, [gate, premium]);

  async function onBuy() {
    setPending("buy");
    setMessage("");
    const msg = await buyPackage(selected);
    setMessage(msg);
    setPending(null);
    if (isPurchaseOk(msg)) {
      autoSyncCloud();
      setShowBackupPrompt(true);
    }
  }

  async function onRestore() {
    setPending("restore");
    setMessage(await restore());
    setPending(null);
  }

  const sale = promo.active && !premium;
  const until = entitlement.expiresAt ? new Date(entitlement.expiresAt).toLocaleDateString() : null;

  return (
    <div className={compact ? "" : "px-4 pt-2"}>
      <section className="rounded-3xl bg-white p-4 shadow-sm" data-package-offer>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold">{premium ? text("Bạn đã có gói học") : text("Mở khóa toàn bộ bài học")}</h2>
            <p className="mt-0.5 text-[13px] leading-5 text-soft">
              {premium
                ? (until ? text("Gói học còn hạn đến {date}.", { date: until }) : text("Gói học trọn đời, không hết hạn."))
                : sale ? text("Ưu đãi giảm 5% trong 24 giờ cho cả 3 gói.") : text("Cần gói học để tiếp tục các bài tiếp theo")}
            </p>
          </div>
          {sale ? <span className="shrink-0 rounded-full bg-cinnabar px-2.5 py-1 text-[11px] font-extrabold text-white tabular-nums" data-promo-pill>🔥 -5% · {promo.left}</span> : null}
        </div>
        {topicTitle && !premium ? <p className="mt-1 text-xs font-bold text-[#c98412]">{text("«{title}» nằm từ L1-5 trở đi. Cần có gói học còn hạn để mở tiếp bằng xu theo đúng bậc.", { title: topicTitle })}</p> : null}
        {!premium ? (
          <div className="mt-3">
            <PackageRows selected={selected} onSelect={setSelected} sale={sale} namePrefix />
          </div>
        ) : null}
        {!premium ? (
          <button type="button" data-package-buy disabled={pending !== null} onClick={() => void onBuy()} className="mt-3 h-12 w-full rounded-full bg-cinnabar text-base font-extrabold text-white shadow-sm disabled:opacity-60">
            {pending === "buy" ? text("Đang xử lý...") : sale ? text("Mua gói ưu đãi -5%") : text("Mua gói học")}
          </button>
        ) : (
          <Link href="/" className="mt-3 flex h-12 w-full items-center justify-center rounded-full bg-jade text-base font-extrabold text-white">{text("Vào bản đồ")}</Link>
        )}
        {REAL_STORE ? (
          <p className="mt-2 text-[11px] leading-4 text-soft">
            {text("Thanh toán một lần qua App Store. Gói 1 tháng và 1 năm không tự gia hạn: hết hạn thì bạn mua lại nếu muốn học tiếp. Gói dùng được trên mọi iPhone đăng nhập cùng Apple ID, bấm Khôi phục giao dịch để mở lại.")}{" "}
            <Link href="/privacy/" className="font-extrabold text-cinnabar underline">{text("Chính sách quyền riêng tư")}</Link>
          </p>
        ) : (
          <p className="mt-2 text-center text-[11px] text-soft">{text("Thanh toán giả lập: bấm mua sẽ mở khóa trên máy này, không trừ tiền.")}</p>
        )}
        <button type="button" className="mt-1 w-full text-xs font-extrabold text-soft" onClick={() => void onRestore()} disabled={pending !== null}>
          {pending === "restore" ? text("Đang khôi phục...") : text("Khôi phục giao dịch")}
        </button>
        {message ? <p className="mt-1 text-center text-sm font-bold text-jade" role="status">{text(message)}</p> : null}
      </section>
      <PostPurchaseBackupPrompt open={showBackupPrompt} onClose={() => setShowBackupPrompt(false)} />
    </div>
  );
}
