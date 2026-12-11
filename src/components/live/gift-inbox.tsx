"use client";

import { useEffect, useState } from "react";
import { useText } from "@/i18n/locale";
import { FLOWER_XU, LIVE_ROOMS_READY } from "@/lib/live/config";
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

/** Credits flowers people sent (FLOWER_XU xu each), once per gift, then clears them from the inbox. */
export function GiftInbox() {
  const text = useText();
  const { grantXu } = useLearning();
  const accepted = useRoomTermsAccepted();
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!LIVE_ROOMS_READY || !accepted) return;
    let stop: (() => void) | null = null;
    let alive = true;
    void roomService().then((svc) => {
      if (!alive) return;
      stop = svc.watchInbox((gift) => {
        const done = claimed();
        if (!done.includes(gift.id)) {
          grantXu(FLOWER_XU);
          localStorage.setItem(CLAIMED_KEY, JSON.stringify([...done, gift.id].slice(-200)));
          setNote(text("{name} tặng bạn một bông hoa 🌸 +{xu} xu", { name: gift.name, xu: FLOWER_XU }));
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
    if (!note) return;
    const timer = window.setTimeout(() => setNote(""), 4000);
    return () => window.clearTimeout(timer);
  }, [note]);

  return note ? (
    <p className="fixed inset-x-4 top-[max(4.5rem,calc(env(safe-area-inset-top)+3.5rem))] z-50 mx-auto max-w-sm rounded-2xl bg-white px-4 py-3 text-center text-sm font-extrabold shadow-lg" role="status">{note}</p>
  ) : null;
}
