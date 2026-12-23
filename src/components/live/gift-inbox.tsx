"use client";

import { useEffect, useState } from "react";
import { useText } from "@/i18n/locale";
import { LIVE_ROOMS_READY } from "@/lib/live/config";
import { roomService } from "@/lib/live/client";
import { useLearning } from "../providers";
import { useRoomTermsAccepted } from "./room-terms";

const CLAIMED_KEY = "tieulong.claimed-gifts.v1";

function claimed(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(CLAIMED_KEY) || "[]") as string[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/**
 * v39: Saves received flowers into the learner's Gift Box (Ô quà tặng) once per gift,
 * without displaying coin rewards in group chat.
 */
export function GiftInbox() {
  const text = useText();
  const { receiveFlower } = useLearning();
  const accepted = useRoomTermsAccepted();
  const [sender, setSender] = useState("");

  useEffect(() => {
    if (!LIVE_ROOMS_READY || !accepted) return;
    let stop: (() => void) | null = null;
    let alive = true;
    void roomService().then((svc) => {
      if (!alive) return;
      stop = svc.watchInbox((gift) => {
        const done = claimed();
        if (!done.includes(gift.id)) {
          receiveFlower({ id: gift.id, from: gift.name, count: 1, at: Date.now() });
          localStorage.setItem(CLAIMED_KEY, JSON.stringify([...done, gift.id].slice(-200)));
          setSender(gift.name);
        }
        void svc.claimGift(gift.id).catch(() => undefined);
      });
    }).catch(() => undefined);
    return () => {
      alive = false;
      stop?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accepted]);

  useEffect(() => {
    if (!sender) return;
    const timer = window.setTimeout(() => setSender(""), 4200);
    return () => window.clearTimeout(timer);
  }, [sender]);

  if (!sender) return null;

  return (
    <div
      className="fixed inset-x-4 top-[max(4.5rem,calc(env(safe-area-inset-top)+3.5rem))] z-50 mx-auto max-w-sm rounded-3xl border border-[#f8c6d8] bg-gradient-to-r from-[#fff0f6] to-[#ffe6ef] px-4 py-3 text-center shadow-lg"
      role="status"
      data-flower-toast
    >
      <p className="text-sm font-extrabold text-[#4a1828]">
        {text("{name} đã tặng 1 bông hoa 🌹 cho bạn", { name: sender })}
      </p>
      <p className="mt-1 inline-block rounded-full bg-white/90 px-3 py-0.5 text-[11px] font-extrabold text-[#c83e2b]">
        🎁 {text("Đã lưu vào Ô quà tặng")}
      </p>
    </div>
  );
}
