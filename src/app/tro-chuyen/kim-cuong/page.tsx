"use client";

import Link from "next/link";
import { useState } from "react";
import { PostPurchaseBackupPrompt } from "@/components/account-backup-card";
import { ScreenHeader } from "@/components/providers";
import { autoSyncCloud } from "@/lib/account-backup";
import { useText } from "@/i18n/locale";
import { DIAMOND_PACKS, ROOM_ENTRY_DIAMONDS, useDiamonds } from "@/lib/diamonds";
import { XU_UNLOCK } from "@/lib/unlock";
import { MOCK_PURCHASES } from "@/lib/purchase";
import { useQueryParam } from "@/lib/query";
import { useStorePrices } from "@/lib/use-store-prices";

export default function Page() {
  const text = useText();
  const price = useStorePrices();
  const need = useQueryParam("need");
  const diamonds = useDiamonds();
  const [note, setNote] = useState("");
  const [showBackupPrompt, setShowBackupPrompt] = useState(false);
  if (!MOCK_PURCHASES) {
    return (
      <div>
        <ScreenHeader title={text("Phòng trò chuyện")} back="/tro-chuyen/" />
        <div className="px-4">
          <p className="card p-4 text-sm leading-6">{text("Vào phòng trò chuyện là miễn phí. Bản này không bán gì và không có kim cương.")}</p>
          <Link href="/tro-chuyen/" className="mt-4 block h-12 rounded-full bg-cinnabar text-center leading-[3rem] font-extrabold text-white">{text("Về sảnh")}</Link>
        </div>
      </div>
    );
  }
  return (
    <div>
      <ScreenHeader title={text("Kim cương")} back="/tro-chuyen/chu-de/" />
      <div className="px-4">
        <p className="text-sm leading-6 text-soft">{text("Người đã mua gói học vào phòng miễn phí. Chưa mua gói thì mỗi lần vào tốn 20 kim cương ({price}). Kim cương chỉ nạp bằng tiền, bản này không trừ tiền thật.", { price: price("diamond-entry") })}</p>
        <p className="mt-3 text-2xl font-extrabold">{text("Số dư: {n} kim cương", { n: diamonds.balance })}</p>
        {need ? <p className="mt-2 text-sm font-bold text-cinnabar">{text("Cần 20 kim cương để vào. Bản thử không trừ tiền.")}</p> : null}
        <ul className="mt-4 space-y-2">
          {DIAMOND_PACKS.map((pack) => (
            <li key={pack.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3 text-left hover:bg-[#fff6ee] focus-visible:outline focus-visible:outline-2 focus-visible:outline-cinnabar"
                onClick={() => {
                  diamonds.add(pack.diamonds, pack.vnd);
                  setNote(text("Đã nạp {n} kim cương. Không trừ tiền.", { n: pack.diamonds }));
                  autoSyncCloud();
                  setShowBackupPrompt(true);
                }}
              >
                <span className="font-extrabold">{pack.diamonds} {text("Kim cương")}</span>
                <span className="font-extrabold text-cinnabar">{price(`diamond-${pack.id}` as const)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs font-bold text-soft">{text("Nạp thử")}</p>
        {note ? <p className="mt-2 text-sm font-bold text-jade">{note}</p> : null}
        {XU_UNLOCK ? null : <Link href="/mua-goi/" className="mt-4 block text-center text-sm font-extrabold text-cinnabar">{text("Mua gói để vào miễn phí")}</Link>}
        {diamonds.balance >= ROOM_ENTRY_DIAMONDS ? (
          <Link href="/tro-chuyen/chu-de/" className="mt-3 block h-12 rounded-full bg-cinnabar text-center leading-[3rem] font-extrabold text-white">{text("Chủ đề")}</Link>
        ) : null}
      </div>
      <PostPurchaseBackupPrompt open={showBackupPrompt} onClose={() => setShowBackupPrompt(false)} />
    </div>
  );
}
