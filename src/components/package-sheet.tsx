"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { PACKAGES, type PackageId } from "@/lib/economy";
import { REAL_STORE } from "@/lib/purchase";
import { PROMO5_PRICES, closePackageSheet, openPackageSheet, usePackageSheetRequest } from "@/lib/promo";
import { usePromoV24 } from "@/lib/use-promo-v24";
import { useCurrency, useStorePrices } from "@/lib/use-store-prices";
import { autoSyncCloud } from "@/lib/account-backup";
import { useText } from "@/i18n/locale";
import { useLearning } from "./providers";
import { PostPurchaseBackupPrompt } from "./account-backup-card";

/**
 * Price labels for one package. Regular = the store-localized price.
 * -5%: exact VND prices (142.500đ · 475.000đ · 1.900.000đ); other currencies show -5% of the planned price.
 */
export function usePackagePriceLabels() {
  const price = useStorePrices();
  const currency = useCurrency();
  return (id: PackageId, sale: boolean) => {
    const regular = price(id);
    // App Store builds never show the -5% prices: the regular label is the StoreKit priceString when loaded.
    if (!sale || REAL_STORE) return { regular, sale: regular };
    if (currency === "VND") return { regular: PROMO5_PRICES[id].regular, sale: PROMO5_PRICES[id].sale };
    return { regular, sale: regular };
  };
}

/** The three compact selectable rows (shared by the sheet and the Cá nhân Gói học card). */
export function PackageRows({ selected, onSelect, sale, namePrefix = false }: { selected: PackageId; onSelect: (id: PackageId) => void; sale: boolean; namePrefix?: boolean }) {
  const text = useText();
  const labels = usePackagePriceLabels();
  return (
    <div className="grid gap-1.5" role="radiogroup" aria-label={text("Gói học")}>
      {PACKAGES.map((pack) => {
        const active = selected === pack.id;
        const popular = pack.id === "doi";
        const p = labels(pack.id, sale);
        return (
          <button
            key={pack.id}
            type="button"
            role="radio"
            aria-checked={active}
            data-package-row={pack.id}
            onClick={() => onSelect(pack.id)}
            className={`flex h-11 w-full items-center gap-2 rounded-2xl border px-3 text-left transition-colors ${active ? "border-cinnabar bg-[#fff1ec] shadow-[0_0_0_1px_#e23d2b]" : "border-[#efe3d3] bg-white"}`}
          >
            <span className="whitespace-nowrap text-[15px] font-extrabold text-ink">{namePrefix ? `${text("Gói")} ` : null}{text(pack.title)}</span>
            {popular ? <span className="shrink-0 whitespace-nowrap rounded-full bg-[#ffe1d6] px-2 py-0.5 text-[10px] font-extrabold text-cinnabar" data-popular>{text("Phổ biến")}</span> : null}
            <span className="ml-auto flex items-baseline gap-2 whitespace-nowrap">
              {sale ? <span className="text-xs font-bold text-soft line-through">{p.regular}</span> : null}
              <span className={`text-[15px] font-extrabold ${sale ? "text-cinnabar" : "text-ink"}`}>{sale ? p.sale : p.regular}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** v39: Prominent note shown whenever an unsubscribed learner views a study plan purchase card/sheet. */
export function UnsubscribedPackageNote({ compact = false }: { compact?: boolean }) {
  const text = useText();
  return (
    <div
      data-unsubscribed-note
      className={`rounded-2xl border border-[#f5c84c] bg-[#fff8dc] ${compact ? "mt-2 px-3 py-2" : "mt-2.5 px-3.5 py-2.5"}`}
    >
      <p className="flex items-start gap-2 text-left text-[13px] leading-5 font-extrabold text-[#5c3900]">
        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#f5b726] text-[11px] text-white" aria-hidden>★</span>
        <span>{text("Mua gói học để có thể tạo phòng trò chuyện và mở khóa toàn bộ chủ đề học.")}</span>
      </p>
      {!compact ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#7a4b00] shadow-xs">
            🎙️ {text("Tạo phòng trò chuyện")}
          </span>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#7a4b00] shadow-xs">
            📚 {text("Mở khóa toàn bộ chủ đề")}
          </span>
        </div>
      ) : null}
    </div>
  );
}

export function isPurchaseOk(message: string) {
  const lower = message.toLowerCase();
  return Boolean(message) && !lower.includes("chưa") && !lower.includes("hủy") && !lower.includes("lỗi");
}

/** Buys the chosen package through the existing purchase flow. */
export function useBuyPackage() {
  const { buy } = useLearning();
  return async (id: PackageId) => {
    if (!REAL_STORE) await new Promise((resolve) => setTimeout(resolve, 600));
    const msg = await buy(id);
    if (isPurchaseOk(msg)) autoSyncCloud();
    return msg;
  };
}

/** Global extra-compact bottom sheet with the 3 packages (Trọn đời selected by default). */
export function PackageSheet() {
  const request = usePackageSheetRequest();
  const { premium, restore } = useLearning();
  const promo = usePromoV24(premium);
  const buyPackage = useBuyPackage();
  const [backup, setBackup] = useState(false);

  useEffect(() => {
    if (!request.open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") closePackageSheet(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [request.open]);

  return (
    <>
      {request.open ? <PackageSheetBody key={request.selected} initial={request.selected} premium={premium} sale={promo.active && !premium} left={promo.left} restore={restore} buyPackage={buyPackage} onBought={() => setBackup(true)} /> : null}
      <PostPurchaseBackupPrompt open={backup} onClose={() => setBackup(false)} />
    </>
  );
}

function PackageSheetBody({ initial, premium, sale, left, restore, buyPackage, onBought }: { initial: PackageId; premium: boolean; sale: boolean; left: string; restore: () => Promise<string>; buyPackage: (id: PackageId) => Promise<string>; onBought: () => void }) {
  const text = useText();
  const [selected, setSelected] = useState<PackageId>(initial);
  const [pending, setPending] = useState<"buy" | "restore" | null>(null);
  const [message, setMessage] = useState("");

  async function onBuy() {
    setPending("buy");
    setMessage("");
    const msg = await buyPackage(selected);
    setMessage(msg);
    setPending(null);
    if (isPurchaseOk(msg)) {
      closePackageSheet();
      onBought();
    }
  }

  async function onRestore() {
    setPending("restore");
    setMessage(await restore());
    setPending(null);
  }

  return (
    <>
      {(
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/45" onClick={() => closePackageSheet()} data-package-sheet>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={text("Mở khóa toàn bộ bài học")}
            className="w-full max-w-md rounded-t-[28px] bg-[#faf5ec] px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-[#d9cfc2]" aria-hidden />
            <div className="relative text-center">
              <h2 className="text-xl font-extrabold text-ink">{premium ? text("Bạn đã có gói học") : text("Mở khóa toàn bộ bài học")}</h2>
              <p className="mt-0.5 text-[13px] text-soft">{text("Cần gói học để tiếp tục các bài tiếp theo")}</p>
              <button type="button" onClick={() => closePackageSheet()} aria-label={text("Đóng")} className="absolute -top-1 right-0 grid h-8 w-8 place-items-center rounded-full bg-white text-soft shadow-xs">
                <X className="h-4 w-4" />
              </button>
            </div>
            {!premium ? <UnsubscribedPackageNote /> : null}
            {sale ? (
              <div className="mt-2 flex justify-center">
                <span className="rounded-full bg-cinnabar px-3 py-1 text-[13px] font-extrabold text-white tabular-nums" data-promo-pill>🔥 {text("Ưu đãi giảm 5%")} · {text("Còn")} {left}</span>
              </div>
            ) : null}
            <div className="mt-3">
              <PackageRows selected={selected} onSelect={setSelected} sale={sale} namePrefix />
            </div>
            <button
              type="button"
              data-package-buy
              disabled={pending !== null}
              onClick={() => void onBuy()}
              className="mt-3 h-12 w-full rounded-2xl bg-cinnabar text-base font-extrabold text-white shadow-sm disabled:opacity-60"
            >
              {pending === "buy" ? text("Đang xử lý...") : sale ? text("Mua gói ưu đãi -5%") : text("Mua gói học")}
            </button>
            {sale ? <p className="mt-1.5 text-center text-[11px] text-soft">{text("Ưu đãi tự động kết thúc sau 24 giờ")}</p> : null}
            {!REAL_STORE ? <p className="mt-1 text-center text-[11px] text-soft">{text("Thanh toán giả lập: bấm mua sẽ mở khóa trên máy này, không trừ tiền.")}</p> : null}
            <button type="button" className="mt-1 w-full text-xs font-extrabold text-soft" onClick={() => void onRestore()} disabled={pending !== null}>
              {pending === "restore" ? text("Đang khôi phục...") : text("Khôi phục giao dịch")}
            </button>
            {message ? <p className="mt-1 text-center text-sm font-bold text-jade" role="status">{text(message)}</p> : null}
          </div>
        </div>
      )}
    </>
  );
}

/** Super-compact top strip on Học tập, only while the 24-hour -5% window is running. */
export function PromoStrip() {
  const text = useText();
  const { premium } = useLearning();
  const promo = usePromoV24(premium);
  if (premium || !promo.active) return null;
  return (
    <div className="relative z-20 mx-3 mt-2 flex items-center gap-2 rounded-2xl border border-[#f6c9bd] bg-[#fff4ef] px-3 py-1.5 shadow-sm" data-promo-strip>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-extrabold text-cinnabar">🔥 {text("Ưu đãi giảm 5% cho cả 3 gói")}</p>
        <p className="text-[11px] font-bold text-soft tabular-nums">{text("Kết thúc sau")} <span data-promo-countdown>{promo.left}</span></p>
      </div>
      <button
        type="button"
        data-promo-cta
        onClick={() => openPackageSheet()}
        className="h-8 shrink-0 rounded-full bg-cinnabar px-3 text-xs font-extrabold text-white shadow-sm"
      >
        {text("Mua gói -5%")}
      </button>
    </div>
  );
}
