"use client";

import { useEffect, useState } from "react";
import { Gift, Minus, Plus, X } from "lucide-react";
import { useText } from "@/i18n/locale";
import { FLOWER_EXCHANGE_XU } from "@/lib/flowers";
import { useLearning } from "../providers";

export function GiftBoxSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const text = useText();
  const { progress, exchangeFlowers } = useLearning();
  const flowers = Math.max(0, Math.floor(progress.flowers ?? 0));
  const xu = Math.floor(progress.xu ?? 0);
  const log = progress.flowerLog ?? [];
  const [count, setCount] = useState(1);
  const [doneMsg, setDoneMsg] = useState("");

  useEffect(() => {
    if (!open) {
      setDoneMsg("");
      return;
    }
    setCount(flowers > 0 ? Math.min(Math.max(1, count), flowers) : 0);
  }, [open, flowers]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const chosen = flowers > 0 ? Math.min(Math.max(1, count), flowers) : 0;
  const previewXu = chosen * FLOWER_EXCHANGE_XU;

  function onExchange() {
    if (chosen <= 0) return;
    const res = exchangeFlowers(chosen);
    if (res.exchanged > 0) {
      setDoneMsg(text("Đã đổi {n} hoa nhận +{xu} xu!", { n: res.exchanged, xu: res.gainedXu }));
    }
  }

  return (
    <div
      className="fixed inset-0 z-[75] grid place-items-end bg-ink/45 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-label={text("Ô quà tặng")}
      data-gift-box-sheet
      onClick={onClose}
    >
      <div
        className="mx-auto max-h-[86dvh] w-full max-w-md overflow-y-auto rounded-[28px] bg-[#faf5ec] p-5 text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#dfd3c3]" aria-hidden />
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink">
            <Gift className="h-5 w-5 text-cinnabar" aria-hidden />
            <span>{text("Ô quà tặng")}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={text("Đóng")}
            className="grid h-8 w-8 place-items-center rounded-full bg-white text-soft shadow-xs"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Flower hero balance */}
        <div className="mt-3.5 flex items-center gap-4 rounded-3xl border border-[#f8c6d8] bg-gradient-to-br from-[#fff0f6] to-[#ffe4ee] p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/rose-gift.webp"
            alt=""
            width={68}
            height={68}
            className="h-[68px] w-[68px] shrink-0 object-contain drop-shadow-sm"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-[#9e3352]">{text("Hoa bạn đã nhận")}</p>
            <p className="mt-0.5 text-2xl font-extrabold text-[#c81e4f] tabular-nums" data-flower-balance>
              🌹 {text("{n} bông hoa", { n: flowers })}
            </p>
            <span className="mt-1.5 inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#8a5a00] shadow-xs">
              {text("1 bông hoa = +{n} xu", { n: FLOWER_EXCHANGE_XU })}
            </span>
          </div>
        </div>

        {/* Current xu */}
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-white px-4 py-2.5 text-sm shadow-xs">
          <span className="font-bold text-soft">{text("Xu hiện có:")}</span>
          <span className="font-extrabold text-[#9c6500] tabular-nums">🪙 {text("{n} xu", { n: xu })}</span>
        </div>

        {/* Clean - / + stepper */}
        <div className="mt-4">
          <p className="text-sm font-extrabold text-ink">{text("Chọn số hoa muốn đổi")}</p>
          <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl bg-white p-2.5 shadow-xs" data-flower-stepper>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={text("Giảm số hoa")}
                data-flower-minus
                disabled={chosen <= 1}
                onClick={() => setCount((c) => Math.max(1, c - 1))}
                className="grid h-11 w-11 place-items-center rounded-full bg-[#f4efe7] text-ink disabled:opacity-40 active:scale-95"
              >
                <Minus className="h-5 w-5" />
              </button>
              <div className="flex min-w-[104px] items-center justify-center gap-1.5 rounded-2xl border-2 border-cinnabar/80 bg-[#fff8f4] px-3 py-2 text-center">
                <span aria-hidden>🌹</span>
                <span className="text-lg font-extrabold tabular-nums" data-flower-count>{chosen}</span>
                <span className="text-[11px] font-bold text-soft">{text("bông hoa")}</span>
              </div>
              <button
                type="button"
                aria-label={text("Tăng số hoa")}
                data-flower-plus
                disabled={flowers === 0 || chosen >= flowers}
                onClick={() => setCount((c) => Math.min(flowers, c + 1))}
                className="grid h-11 w-11 place-items-center rounded-full bg-[#ffe4ee] text-[#c81e4f] disabled:opacity-40 active:scale-95"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
            <span className="text-base font-extrabold text-[#b45309] tabular-nums" data-flower-preview>
              = +{previewXu} xu
            </span>
          </div>
          <p className="mt-1.5 text-center text-[11px] font-bold text-soft">
            {flowers > 0
              ? text("Bấm − / + để chọn từ 1 đến {max} bông hoa · 1 bông hoa = +{rate} xu", { max: flowers, rate: FLOWER_EXCHANGE_XU })
              : text("Bạn chưa có bông hoa nào. Nhận hoa trong phòng trò chuyện để đổi xu nhé.")}
          </p>
        </div>

        <button
          type="button"
          data-flower-exchange-btn
          disabled={chosen <= 0}
          onClick={onExchange}
          className="mt-3.5 h-12 w-full rounded-full bg-cinnabar text-base font-extrabold text-white shadow-sm disabled:opacity-45 active:scale-[0.99]"
        >
          🌹 {text("Đổi {n} hoa → +{xu} xu", { n: chosen, xu: previewXu })}
        </button>

        {doneMsg ? (
          <p className="mt-2 text-center text-sm font-extrabold text-jade" role="status">
            {doneMsg}
          </p>
        ) : null}

        <p className="mt-2 text-center text-[11px] leading-4 text-soft">
          {text("Hoa người khác tặng được giữ trong ô quà, bạn tự bấm đổi xu khi muốn.")}
        </p>

        {/* Recent gifts */}
        <div className="mt-4">
          <p className="text-xs font-extrabold text-ink">{text("Quà đã nhận gần đây")}</p>
          {log.length > 0 ? (
            <ul className="mt-2 space-y-1.5">
              {log.slice(0, 6).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 rounded-2xl bg-white px-3 py-2 text-xs shadow-xs">
                  <span className="min-w-0 truncate">
                    <b translate="no" data-no-translate>{item.from}</b>{" "}
                    {text("đã tặng bạn {n} bông hoa", { n: item.count })} 🌹
                  </span>
                  <span className="shrink-0 font-bold text-soft tabular-nums">
                    {new Date(item.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 rounded-2xl bg-white px-3 py-2.5 text-xs font-bold text-soft">
              {text("Chưa có quà nào gần đây.")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
