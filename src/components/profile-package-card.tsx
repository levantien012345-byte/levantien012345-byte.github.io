"use client";

import Link from "next/link";
import { useState } from "react";
import { DEFAULT_PACKAGE } from "@/lib/promo";
import type { PackageId } from "@/lib/economy";
import { usePromoV24 } from "@/lib/use-promo-v24";
import { useText } from "@/i18n/locale";
import { useLearning } from "./providers";
import { PackageRows, UnsubscribedPackageNote, isPurchaseOk, useBuyPackage } from "./package-sheet";
import { PostPurchaseBackupPrompt } from "./account-backup-card";

/**
 * v24 Cá nhân > Gói học. Free learners see the 3 compact package rows right in the card
 * (Trọn đời + "Phổ biến" selected by default), with the -5% prices and countdown while the promo runs.
 * Learners who already own a package keep their active-plan state without the upsell.
 */
export function ProfilePackageCard() {
  const text = useText();
  const { premium, entitlement, revokeMock } = useLearning();
  const promo = usePromoV24(premium);
  const buyPackage = useBuyPackage();
  const [selected, setSelected] = useState<PackageId>(DEFAULT_PACKAGE);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [backup, setBackup] = useState(false);
  const sale = promo.active && !premium;

  async function onBuy() {
    setPending(true);
    setMessage("");
    const msg = await buyPackage(selected);
    setMessage(msg);
    setPending(false);
    if (isPurchaseOk(msg)) setBackup(true);
  }

  if (premium) {
    return (
      <section className="mt-4 rounded-3xl bg-white p-4 shadow-sm" data-package-card>
        <h2 className="text-lg font-extrabold">{text("Gói học đầy đủ")}</h2>
        <p className="mt-1 text-sm leading-6 text-soft">
          {entitlement.expiresAt ? text("Gói học còn hạn đến {date}.", { date: new Date(entitlement.expiresAt).toLocaleDateString() }) : text("Gói học trọn đời, không hết hạn.")}
        </p>
        <div className="mt-3 flex justify-center">
          <Link href="/mua-goi/" className="inline-flex h-12 min-w-[60%] items-center justify-center rounded-full bg-cinnabar px-8 text-base font-extrabold text-white shadow-sm">
            {text("Xem gói")}
          </Link>
        </div>
        {entitlement.source === "mock" ? (
          <button type="button" className="mt-3 block w-full text-center text-sm font-bold text-soft" onClick={() => void revokeMock()}>
            {text("Đóng gói thử trên máy này")}
          </button>
        ) : null}
      </section>
    );
  }

  return (
    <section className="mt-4 rounded-3xl bg-white p-4 shadow-sm" data-package-card>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">{text("Gói học")}</h2>
        {sale ? <span className="rounded-full bg-cinnabar px-2.5 py-1 text-[11px] font-extrabold text-white tabular-nums" data-promo-pill>🔥 -5% · {promo.left}</span> : null}
      </div>
      <p className="mt-0.5 text-[13px] leading-5 text-soft">{sale ? text("Ưu đãi giảm 5% trong 24 giờ cho cả 3 gói.") : text("Bạn đang học các bài miễn phí.")}</p>
      <UnsubscribedPackageNote />
      <div className="mt-2.5">
        <PackageRows selected={selected} onSelect={setSelected} sale={sale} />
      </div>
      <div className="mt-3 flex justify-center">
        <button
          type="button"
          data-profile-buy
          disabled={pending}
          onClick={() => void onBuy()}
          className="inline-flex h-11 min-w-[60%] items-center justify-center rounded-full bg-cinnabar px-8 text-base font-extrabold text-white shadow-sm disabled:opacity-60"
        >
          {pending ? text("Đang xử lý...") : sale ? text("Mua gói ưu đãi -5%") : text("Mua gói học")}
        </button>
      </div>
      {message ? <p className="mt-2 text-center text-sm font-bold text-jade" role="status">{text(message)}</p> : null}
      <PostPurchaseBackupPrompt open={backup} onClose={() => setBackup(false)} />
    </section>
  );
}
