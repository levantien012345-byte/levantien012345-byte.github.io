"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ClipboardList, Gift, MessageCircle, MessagesSquare, Mic, Sparkles, Users } from "lucide-react";
import { useNameText, useText } from "@/i18n/locale";
import { FLOWER_XU } from "@/lib/live/config";
import { useStorePrices } from "@/lib/use-store-prices";
import { useLearning } from "./providers";
import { ChatFace } from "./chat-face";
import { ExitButton } from "./exit-button";
import { TempleBell } from "./temple-bell";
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

/** Five international chibi learner portraits orbiting the globe (Mẫu 2). */
const ORBIT_LEARNERS = [
  "/images/chat-orbit/learner-1.webp",
  "/images/chat-orbit/learner-2.webp",
  "/images/chat-orbit/learner-3.webp",
  "/images/chat-orbit/learner-4.webp",
  "/images/chat-orbit/learner-5.webp",
];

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
  const [panel, setPanel] = useState<"history" | "gift" | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    setHistory(readHistory());
  }, []);

  return (
    <div className="px-4 pt-[max(0.8rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <TempleBell />
          <ExitButton href="/" />
          <ChatFace face="dragon" size={44} label={nameText("Tiểu Long")} />
        </div>
        <div className="flex shrink-0 gap-2">
          <HubIcon label={text("Lịch sử phòng")} onClick={() => { setHistory(readHistory()); setPanel(panel === "history" ? null : "history"); }}><ClipboardList className="h-5 w-5" /></HubIcon>
          <HubIcon label={text("Quà")} onClick={() => setPanel(panel === "gift" ? null : "gift")}><Gift className="h-5 w-5" /></HubIcon>
        </div>
      </header>
      <div className="mt-1 min-w-0" data-hub-greeting>
        <p className="truncate text-base font-extrabold leading-tight">{text("Hi {name}", { name: progress.name })}</p>
        <p className="line-clamp-2 text-[13px] font-bold leading-snug text-soft">{text("Cùng trò chuyện nào!")}</p>
      </div>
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
      <div className="relative mx-auto mt-2 h-72 w-full max-w-sm">
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-5" aria-hidden>
          <span className="absolute h-56 w-56 rounded-full border-[1.5px] border-[#f2a082]/75" />
          <span className="absolute h-48 w-48 rounded-full border border-[#f6b99c]/65" />
          <span className="absolute h-32 w-32 rounded-full bg-[#fde8be]/65 blur-xl" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/chat-orbit/globe.webp"
            alt=""
            width={118}
            height={130}
            className="relative z-10 h-[126px] w-auto object-contain drop-shadow-[0_6px_14px_rgba(217,120,76,0.22)]"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-5" aria-hidden>
          <div className="chat-spin relative h-56 w-56" style={{ animationDuration: "26s" }}>
            {ORBIT_LEARNERS.map((srcImg, index) => {
              const angle = (index / ORBIT_LEARNERS.length) * Math.PI * 2 - Math.PI / 2;
              const radius = 49;
              return (
                <span
                  key={srcImg}
                  className="absolute h-[52px] w-[52px]"
                  style={{ left: `${50 + Math.cos(angle) * radius}%`, top: `${50 + Math.sin(angle) * radius}%`, transform: "translate(-50%, -50%)" }}
                >
                  <span className="chat-spin block h-[52px] w-[52px]" style={{ animationDirection: "reverse", animationDuration: "26s" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={srcImg}
                      alt=""
                      width={52}
                      height={52}
                      className="h-[52px] w-[52px] rounded-full border-[2.5px] border-white bg-[#fffdf8] object-cover shadow-[0_4px_12px_rgba(92,58,36,0.18)]"
                    />
                  </span>
                </span>
              );
            })}
          </div>
        </div>
        <p className="absolute inset-x-0 bottom-0 text-center text-sm font-extrabold">{text("Nói chuyện với người học thật")}</p>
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
