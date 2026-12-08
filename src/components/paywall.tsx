"use client";

import Link from "next/link";
import { useState } from "react";
import { PACKAGES } from "@/lib/economy";
import { PURCHASES_AVAILABLE } from "@/lib/purchase";
import { PROMO_PRICES } from "@/lib/promo";
import { usePromoClock } from "./promo-banner";
import { Mascot } from "./mascot";
import { useLearning } from "./providers";
import { UnlockCard } from "./unlock-card";
import { XU_UNLOCK } from "@/lib/unlock";
import { useText } from "@/i18n/locale";
import { Button } from "./ui/button";

export function Paywall({ topicTitle, blurb, slug }: { topicTitle?: string; blurb?: string; slug?: string }) {
  const text = useText();
  const promo = usePromoClock();
  const { premium, buy, restore } = useLearning();
  const sale = promo.active && !premium;
  const [pending, setPending] = useState<"buy" | "restore" | null>(null);
  const [message, setMessage] = useState("");

  async function onBuy(productId: string) {
    setPending("buy");
    setMessage("");
    await new Promise((resolve) => setTimeout(resolve, 700));
    setMessage(await buy(productId));
    setPending(null);
  }

  async function onRestore() {
    setPending("restore");
    setMessage(await restore());
    setPending(null);
  }

  if (XU_UNLOCK) {
    if (slug) return <UnlockCard topic={slug} />;
    return (
      <div className="px-4 pt-2">
        <div className="card p-5">
          <Mascot mood="think" className="h-20 w-20" />
          <h2 className="mt-2 text-2xl font-extrabold">{text("Mở bằng xu")}</h2>
          <p className="mt-1 text-sm leading-6 text-soft">
            {text("Bài học và các cấp mở dần khi bạn học. Học xong một bài, đổi xu kiếm được để mở bài tiếp theo. Học xong một cấp, đổi xu để mở cấp sau. Không có gói trả phí.")}
          </p>
          <Button asChild className="mt-4 w-full" variant="jade"><Link href="/">{text("Vào bản đồ")}</Link></Button>
        </div>
      </div>
    );
  }

  if (!PURCHASES_AVAILABLE) {
    return (
      <div className="px-4 pt-2">
        <div className="card p-5">
          <Mascot mood="think" className="h-20 w-20" />
          <h2 className="mt-2 text-2xl font-extrabold">{text("Sắp có")}</h2>
          <p className="mt-1 text-sm leading-6 text-soft">
            {topicTitle ? text("{title} chưa mở trong bản này.", { title: topicTitle }) : text("Phần này chưa mở trong bản này.")}{" "}
            {text("Bạn vẫn học tiếp các bài đã mở và đổi xu để mở cấp 2.")}
          </p>
          <Button asChild className="mt-4 w-full" variant="jade"><Link href="/">{text("Vào bản đồ")}</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-2">
      <div className="card overflow-hidden">
        <div className="bg-[#2a1b14] px-5 py-6 text-white">
          <Mascot mood={premium ? "cheer" : "think"} className="h-20 w-20" />
          <p className="mt-2 text-xs font-extrabold tracking-wide text-gold uppercase">{text("Gói học")}</p>
          <h2 className="text-2xl font-extrabold">{premium ? text("Bạn đã mở khóa") : text("Mở mọi cấp")}</h2>
          <p className="mt-1 text-sm leading-6 text-white/80">{topicTitle ? text("{title} thuộc gói trả phí. {blurb}", { title: topicTitle, blurb: blurb ?? "" }) : text("Cấp 3 trở đi cần một trong ba gói. Bản này chưa trừ tiền.")}</p>
          {sale ? <p className="mt-2 text-sm font-extrabold text-gold">{text("Giảm 10% cho người mới")} · {text("Còn {time}", { time: promo.left })}</p> : null}
        </div>
        <div className="p-5">
          <ul className="space-y-2">
            {PACKAGES.map((pack) => (
              <li key={pack.id}>
                <button type="button" disabled={premium || pending !== null} onClick={() => void onBuy(pack.id)} className="flex w-full items-center justify-between rounded-2xl border border-line bg-white px-3 py-3 text-left">
                  <span>
                    <span className="block font-extrabold">{text(pack.title)}</span>
                    <span className="text-xs text-soft">{text(pack.blurb)}</span>
                  </span>
                  <span className="text-right font-extrabold text-cinnabar">
                    {sale ? <span className="mr-2 text-xs font-bold text-soft line-through">{PROMO_PRICES[pack.id].original}</span> : null}
                    {sale ? PROMO_PRICES[pack.id].sale : pack.priceLabel}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-2xl bg-[#fff4d8] px-3 py-3 text-sm leading-6 text-ink">
            {text("Thanh toán giả lập: bấm mua sẽ mở khóa trên máy này, không trừ tiền. Khi gắn App Store hoặc cổng thanh toán, nút này sẽ chuyển sang thanh toán thật.")}
          </p>
          {premium ? <Button asChild className="mt-4 w-full" variant="jade"><Link href="/">{text("Vào bản đồ")}</Link></Button> : null}
          <button type="button" className="mt-3 w-full text-sm font-extrabold text-soft" onClick={() => void onRestore()} disabled={pending !== null}>
            {pending === "restore" ? text("Đang khôi phục...") : text("Khôi phục giao dịch")}
          </button>
          {message ? <p className="mt-3 text-center text-sm font-bold text-jade">{text(message)}</p> : null}
        </div>
      </div>
    </div>
  );
}
