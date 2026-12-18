"use client";

import Link from "next/link";
import { useState } from "react";
import { Crown } from "lucide-react";
import { PACKAGES } from "@/lib/economy";
import { REAL_STORE } from "@/lib/purchase";
import { OWNER_ROOM_SIZE } from "@/lib/live/config";
import { useStorePrices } from "@/lib/use-store-prices";
import type { PriceKey } from "@/lib/store-prices";
import { XU_UNLOCK } from "@/lib/unlock";
import { useText } from "@/i18n/locale";
import { usePromoClock } from "./promo-banner";
import { Mascot } from "./mascot";
import { useLearning } from "./providers";
import { autoSyncCloud } from "@/lib/account-backup";
import { PostPurchaseBackupPrompt } from "./account-backup-card";
import { Button } from "./ui/button";

/**
 * The three learning packages: 1 tháng, 1 năm (non-renewing, bought again to extend) and Trọn đời.
 * Any active package opens every topic after the first 19 and gives the room-owner perks.
 */
export function PassOffer({ topicTitle, blurb, compact = false }: { topicTitle?: string; blurb?: string; compact?: boolean }) {
  const text = useText();
  const price = useStorePrices();
  const promo = usePromoClock();
  const { premium, entitlement, buy, restore } = useLearning();
  const sale = !REAL_STORE && !XU_UNLOCK && promo.active && !premium;
  const [pending, setPending] = useState<"buy" | "restore" | null>(null);
  const [message, setMessage] = useState("");
  const [showBackupPrompt, setShowBackupPrompt] = useState(false);

  async function onBuy(productId: string) {
    setPending("buy");
    setMessage("");
    if (!REAL_STORE) await new Promise((resolve) => setTimeout(resolve, 700));
    const msg = await buy(productId);
    setMessage(msg);
    setPending(null);
    if (msg && !msg.toLowerCase().includes("chưa") && !msg.toLowerCase().includes("hủy") && !msg.toLowerCase().includes("lỗi")) {
      autoSyncCloud();
      setShowBackupPrompt(true);
    }
  }

  async function onRestore() {
    setPending("restore");
    setMessage(await restore());
    setPending(null);
  }

  const until = entitlement.expiresAt ? new Date(entitlement.expiresAt).toLocaleDateString() : null;
  const intro = topicTitle
    ? text("«{title}» nằm từ L1-8 trở đi. Cần có gói học còn hạn để mở tiếp bằng xu theo đúng bậc.", { title: topicTitle })
    : text("Đổi xu miễn phí đến hết L1-7 (Sinh nhật). Từ L1-8 đến Cấp 7 cần gói học còn hạn và mở từng bài bằng xu theo bậc (không nhảy cóc).");

  return (
    <div className={compact ? "" : "px-4 pt-2"}>
      <div className="card overflow-hidden">
        <div className="bg-[#2a1b14] px-5 py-6 text-white">
          {compact ? null : <Mascot mood={premium ? "cheer" : "think"} className="h-20 w-20" />}
          <p className="mt-2 text-xs font-extrabold tracking-wide text-gold uppercase">{text("Gói học")}</p>
          <h2 className="text-2xl font-extrabold">{premium ? text("Bạn đã có gói học") : text("Gói học & Quyền chủ phòng")}</h2>
          <p className="mt-1 text-sm leading-6 text-white/80">{premium ? (until ? text("Gói học còn hạn đến {date}.", { date: until }) : text("Gói học trọn đời, không hết hạn.")) : intro}</p>
          {blurb && !premium && !XU_UNLOCK ? <p className="mt-1 text-sm leading-6 text-white/80">{text(blurb)}</p> : null}
          {sale ? <p className="mt-2 text-sm font-extrabold text-gold">{text("Giảm 10% cho người mới")} · {text("Còn {time}", { time: promo.left })}</p> : null}
        </div>
        <div className="p-5">
          <ul className="space-y-1 text-sm leading-6">
            <li>✅ {text("Mở quyền học tiếp từ L1-8 đến Cấp 7 theo bậc (vẫn đổi xu mở từng bài, không nhảy cóc; hết hạn gói sẽ khóa lại và giữ nguyên tiến độ)")}</li>
            <li className="flex items-start gap-1"><Crown className="mt-1 h-4 w-4 shrink-0 text-[#f0b429]" aria-hidden />{text("Quyền chủ phòng theo thời hạn gói: tạo phòng tối đa {n} người, tự đặt chủ đề, duyệt người vào và kích người khỏi phòng", { n: OWNER_ROOM_SIZE })}</li>
          </ul>
          <ul className="mt-4 space-y-2">
            {PACKAGES.map((pack) => (
              <li key={pack.id}>
                <button type="button" disabled={(premium && pack.id === "doi" && entitlement.productId === "doi") || pending !== null} onClick={() => void onBuy(pack.id)} className="flex w-full items-center justify-between rounded-2xl border border-line bg-white px-3 py-3 text-left disabled:opacity-60">
                  <span>
                    <span className="block font-extrabold">{text(pack.title)}</span>
                    <span className="text-xs text-soft">{text(pack.blurb)}</span>
                  </span>
                  <span className="text-right font-extrabold text-cinnabar">
                    {sale ? <span className="mr-2 text-xs font-bold text-soft line-through">{price(pack.id)}</span> : null}
                    {sale ? price((pack.id + "-sale") as PriceKey) : price(pack.id)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {REAL_STORE ? (
            <p className="mt-4 text-xs leading-5 text-soft">
              {text("Thanh toán một lần qua App Store. Gói 1 tháng và 1 năm không tự gia hạn: hết hạn thì bạn mua lại nếu muốn học tiếp. Gói dùng được trên mọi iPhone đăng nhập cùng Apple ID, bấm Khôi phục giao dịch để mở lại.")}{" "}
              <Link href="/privacy/" className="font-extrabold text-cinnabar underline">{text("Chính sách quyền riêng tư")}</Link>
            </p>
          ) : (
            <p className="mt-4 rounded-2xl bg-[#fff4d8] px-3 py-3 text-sm leading-6 text-ink">
              {text("Thanh toán giả lập: bấm mua sẽ mở khóa trên máy này, không trừ tiền. Khi gắn App Store hoặc cổng thanh toán, nút này sẽ chuyển sang thanh toán thật.")}
            </p>
          )}
          {premium && !compact ? <Button asChild className="mt-4 w-full" variant="jade"><Link href="/">{text("Vào bản đồ")}</Link></Button> : null}
          <button type="button" className="mt-3 w-full text-sm font-extrabold text-soft" onClick={() => void onRestore()} disabled={pending !== null}>
            {pending === "restore" ? text("Đang khôi phục...") : text("Khôi phục giao dịch")}
          </button>
          {pending === "buy" ? <p className="mt-3 text-center text-sm font-bold text-soft">{text("Đang xử lý...")}</p> : null}
          {message ? <p className="mt-3 text-center text-sm font-bold text-jade" role="status">{text(message)}</p> : null}
        </div>
      </div>
      <PostPurchaseBackupPrompt open={showBackupPrompt} onClose={() => setShowBackupPrompt(false)} />
    </div>
  );
}
