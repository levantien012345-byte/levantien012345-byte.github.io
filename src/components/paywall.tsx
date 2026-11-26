"use client";

import Link from "next/link";
import { useState } from "react";
import { PRODUCT } from "@/lib/purchase";
import { Mascot } from "./mascot";
import { useLearning } from "./providers";
import { Button } from "./ui/button";

export function Paywall({ topicTitle, blurb }: { topicTitle?: string; blurb?: string }) {
  const { premium, buy, restore } = useLearning();
  const [pending, setPending] = useState<"buy" | "restore" | null>(null);
  const [message, setMessage] = useState("");

  async function onBuy() {
    setPending("buy");
    setMessage("");
    await new Promise((resolve) => setTimeout(resolve, 700));
    setMessage(await buy());
    setPending(null);
  }

  async function onRestore() {
    setPending("restore");
    setMessage(await restore());
    setPending(null);
  }

  return (
    <div className="px-4 pt-2">
      <div className="card overflow-hidden">
        <div className="bg-[#2a1b14] px-5 py-6 text-white">
          <Mascot mood={premium ? "cheer" : "think"} className="h-20 w-20" />
          <p className="mt-2 text-xs font-extrabold tracking-wide text-gold uppercase">Gói học</p>
          <h2 className="text-2xl font-extrabold">{premium ? "Bạn đã mở khóa" : PRODUCT.title}</h2>
          <p className="mt-1 text-sm leading-6 text-white/80">{topicTitle ? `${topicTitle} nằm trong gói này. ${blurb ?? ""}` : PRODUCT.summary}</p>
        </div>
        <div className="p-5">
          <div>
            <p className="text-3xl font-extrabold">{PRODUCT.priceLabel}</p>
            <p className="mt-1 text-sm font-bold text-soft">{PRODUCT.priceNote}</p>
          </div>
          <ul className="mt-4 space-y-2">
            {PRODUCT.bullets.map((item) => (
              <li key={item} className="flex gap-2 text-sm leading-6">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-2xl bg-[#fff4d8] px-3 py-3 text-sm leading-6 text-ink">
            Thanh toán giả lập: bấm mua sẽ mở khóa trên máy này, không trừ tiền. Khi gắn App Store hoặc cổng thanh toán, nút này sẽ chuyển sang thanh toán thật.
          </p>
          {premium ? (
            <Button asChild className="mt-4 w-full" variant="jade"><Link href="/di-lam/">Vào bài khóa</Link></Button>
          ) : (
            <Button className="mt-4 w-full" disabled={pending !== null} onClick={() => void onBuy()}>
              {pending === "buy" ? "Đang mở khóa..." : "Mua gói học"}
            </Button>
          )}
          <button type="button" className="mt-3 w-full text-sm font-extrabold text-soft" onClick={() => void onRestore()} disabled={pending !== null}>
            {pending === "restore" ? "Đang khôi phục..." : "Khôi phục giao dịch"}
          </button>
          {message ? <p className="mt-3 text-center text-sm font-bold text-jade">{message}</p> : null}
        </div>
      </div>
    </div>
  );
}
