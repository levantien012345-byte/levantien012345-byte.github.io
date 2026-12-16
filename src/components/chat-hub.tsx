"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Bell, ClipboardList, Gift, MessageCircle, MessagesSquare, Mic, Sparkles, Users } from "lucide-react";
import { useNameText, useText } from "@/i18n/locale";
import type { FaceId } from "@/lib/chat-script";
import { FLOWER_XU } from "@/lib/live/config";
import { useStorePrices } from "@/lib/use-store-prices";
import { useLearning } from "./providers";
import { ChatFace } from "./chat-face";
import { ExitButton } from "./exit-button";
import { GiftInbox } from "./live/gift-inbox";
import { RewardedAdButton } from "./live/rewarded-ad";

const HISTORY_KEY = "tieulong.chat-history.v2";

type HistoryItem = { id: string; title: string };

/** Rooms this session visited (real rooms are short-lived, so this lives in sessionStorage). */
export function rememberRoom(id: string, title = "") {
  const current = readHistory().filter((item) => item.id !== id);
  sessionStorage.setItem(HISTORY_KEY, JSON.stringify([{ id, title }, ...current].slice(0, 8)));
}

export function readHistory(): HistoryItem[] {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(HISTORY_KEY) || "[]") as HistoryItem[];
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item.id === "string") : [];
  } catch {
    return [];
  }
}

/** Decoration around Tiểu Long only (no names, no virtual partners). */
const RING_FACES: FaceId[] = ["fox", "panda", "rabbit", "cat", "owl", "bear"];

const CARDS = [
  { href: "/tro-chuyen/ghep/", title: "Ghép nhóm", body: "Ghép ngẫu nhiên 4 người thật, nói và nhắn tin", wash: "from-[#3ecf8e] to-[#3ec6e0]", Icon: Mic },
  { href: "/tro-chuyen/tin-nhan/", title: "Tin nhắn", body: "Nhắn tin với bạn bè, giống Messenger", wash: "from-[#f6c945] to-[#f08a24]", Icon: MessageCircle },
  { href: "/tro-chuyen/khoanh-khac/", title: "Khoảnh khắc", body: "Đăng bài cho mình, bạn bè hoặc mọi người", wash: "from-[#b07cff] to-[#f472b6]", Icon: Sparkles },
  { href: "/tro-chuyen/chu-de/", title: "Chủ đề", body: "Vào phòng chủ đề đang mở hoặc tự mở phòng", wash: "from-[#ff6b4a] to-[#ff9f45]", Icon: MessagesSquare },
];

export function ChatHub() {
  const text = useText();
  const price = useStorePrices();
  const nameText = useNameText();
  const { progress } = useLearning();
  const [panel, setPanel] = useState<"bell" | "history" | "gift" | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    setHistory(readHistory());
  }, []);

  return (
    <div className="px-4 pt-[max(0.8rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <ExitButton href="/" />
          <ChatFace face="dragon" size={44} label={nameText("Tiểu Long")} />
          <div className="min-w-0">
            <p className="truncate text-lg font-extrabold">{text("Hi {name}", { name: progress.name })}</p>
            <p className="text-sm font-bold text-soft">{text("Cùng trò chuyện nào!")}</p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <HubIcon label={text("Thông báo")} onClick={() => setPanel(panel === "bell" ? null : "bell")}><Bell className="h-5 w-5" /></HubIcon>
          <HubIcon label={text("Lịch sử phòng")} onClick={() => { setHistory(readHistory()); setPanel(panel === "history" ? null : "history"); }}><ClipboardList className="h-5 w-5" /></HubIcon>
          <HubIcon label={text("Quà")} onClick={() => setPanel(panel === "gift" ? null : "gift")}><Gift className="h-5 w-5" /></HubIcon>
        </div>
      </header>
      {panel === "bell" ? <p className="mt-3 rounded-2xl bg-white px-3 py-3 text-sm font-bold text-soft shadow-sm">{text("Tin nhắn nằm trong mục")} <Link href="/tro-chuyen/tin-nhan/" className="font-extrabold text-cinnabar">{text("Tin nhắn")}</Link>. {text("Lời mời kết bạn nằm trong mục")} <Link href="/tro-chuyen/ban-be/" className="font-extrabold text-cinnabar">{text("Bạn bè")}</Link>.</p> : null}
      {panel === "history" ? (
        <ul className="mt-3 space-y-2 rounded-2xl bg-white p-3 text-sm shadow-sm">
          {history.length ? history.map((item) => (
            <li key={item.id}><Link className="font-extrabold text-cinnabar" href={`/tro-chuyen/phong/?id=${item.id}`}>{item.title || text("Phòng trò chuyện")}</Link></li>
          )) : <li className="font-bold text-soft">{text("Chưa vào phòng nào.")}</li>}
        </ul>
      ) : null}
      {panel === "gift" ? (
        <p className="mt-3 rounded-2xl bg-white px-3 py-3 text-sm leading-6 shadow-sm">
          {text("Trong phòng, bấm vào một người để tặng hoa ({price}). Người nhận được {n} xu.", { price: price("flower"), n: FLOWER_XU })}
        </p>
      ) : null}
      <div className="relative mx-auto mt-2 h-64 w-full max-w-sm">
        <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
          {[0, 1, 2].map((index) => (
            <span key={index} className="chat-ripple absolute h-56 w-56 rounded-full border border-[#c4b5fd]" style={{ animationDelay: `${index * 1.1}s` }} />
          ))}
          <span className="absolute h-24 w-24 rounded-full bg-[#ede9fe]" />
        </div>
        <div className="chat-spin absolute inset-6">
          {RING_FACES.map((face, index) => {
            const angle = (index / 6) * Math.PI * 2;
            const radius = index % 2 === 0 ? 38 : 28;
            return (
              <span
                key={face}
                className="absolute"
                style={{ left: `${50 + Math.cos(angle) * radius}%`, top: `${50 + Math.sin(angle) * radius}%`, transform: "translate(-50%, -50%)" }}
              >
                <span className="chat-spin block" style={{ animationDirection: "reverse", animationDuration: "22s" }}>
                  <ChatFace face={face} size={36} />
                </span>
              </span>
            );
          })}
        </div>
        <p className="absolute inset-x-0 bottom-1 text-center text-sm font-extrabold">{text("Nói chuyện với người học thật")}</p>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-3">
        {CARDS.map((card) => (
          <Link key={card.href} href={card.href} className={`block min-h-28 rounded-3xl bg-gradient-to-br ${card.wash} p-3 text-white shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinnabar`}>
            <card.Icon className="h-7 w-7" aria-hidden />
            <span className="mt-2 block text-base font-extrabold">{text(card.title)}</span>
            <span className="mt-1 block text-xs leading-5 font-bold text-white/90">{text(card.body)}</span>
          </Link>
        ))}
      </div>
      <p className="mt-3 text-center text-sm font-bold"><Link href="/tro-chuyen/ban-be/" className="inline-flex items-center gap-1 text-cinnabar"><Users className="h-4 w-4" aria-hidden />{text("Bạn bè và lời mời")}</Link></p>
      <RewardedAdButton className="mt-4" />
      <p className="mt-3 text-center text-xs font-bold text-soft"><Link href="/tro-chuyen/dieu-khoan/" className="underline">{text("Quy định phòng trò chuyện")}</Link></p>
      <GiftInbox />
    </div>
  );
}

function HubIcon({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-sm" aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}
