"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Bell, ClipboardList, Gift, MessagesSquare, Mic, Sparkles, Type } from "lucide-react";
import { useText } from "@/i18n/locale";
import { PURCHASES_AVAILABLE } from "@/lib/purchase";
import { PARTNERS, simulatedOnline, topicById } from "@/lib/chat-script";
import { useLearning } from "./providers";
import { ChatFace } from "./chat-face";

const HISTORY_KEY = "tieulong.chat-history.v1";

export function rememberRoom(id: string) {
  const current = readHistory().filter((item) => item !== id);
  sessionStorage.setItem(HISTORY_KEY, JSON.stringify([id, ...current].slice(0, 8)));
}

export function readHistory() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(HISTORY_KEY) || "[]") as string[];
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

const CARDS = [
  { href: "/tro-chuyen/ghep/", title: "Ghép nhóm", body: "Trò chuyện trực tiếp, luyện khẩu ngữ", wash: "from-[#3ecf8e] to-[#3ec6e0]", Icon: Mic },
  { href: "/tro-chuyen/doan-tu/", title: "Đoán từ", body: "Chơi đoán từ", wash: "from-[#f6c945] to-[#f08a24]", Icon: Type },
  { href: "/tro-chuyen/khoanh-khac/", title: "Khoảnh khắc", body: "Cộng đồng tiếng Trung", wash: "from-[#b07cff] to-[#f472b6]", Icon: Sparkles },
  { href: "/tro-chuyen/chu-de/", title: "Chủ đề", body: "Cùng nghe mọi người đang nói gì nhé", wash: "from-[#ff6b4a] to-[#ff9f45]", Icon: MessagesSquare },
];

export function ChatHub() {
  const text = useText();
  const { progress } = useLearning();
  const [count, setCount] = useState(438);
  const [panel, setPanel] = useState<"bell" | "history" | "gift" | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    const tick = () => setCount(simulatedOnline());
    tick();
    const id = window.setInterval(tick, 6000);
    setHistory(readHistory());
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="px-4 pt-[max(0.8rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <ChatFace face="dragon" size={52} label="Tiểu Long" />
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
      {panel === "bell" ? <p className="mt-3 rounded-2xl bg-white px-3 py-3 text-sm font-bold text-soft shadow-sm">{text("Chưa có thông báo mới.")}</p> : null}
      {panel === "history" ? (
        <ul className="mt-3 space-y-2 rounded-2xl bg-white p-3 text-sm shadow-sm">
          {history.length ? history.map((id) => {
            const topic = topicById(id);
            return (
              <li key={id}><Link className="font-extrabold text-cinnabar" href={`/tro-chuyen/phong/?id=${id}`}>{topic ? text({ vi: topic.vi, th: topic.th }) : id}</Link></li>
            );
          }) : <li className="font-bold text-soft">{text("Chưa vào phòng nào.")}</li>}
        </ul>
      ) : null}
      {panel === "gift" ? (
        <p className="mt-3 rounded-2xl bg-white px-3 py-3 text-sm leading-6 shadow-sm">
          {text("Phòng giả lập, không có người thật.")}{" "}
          {PURCHASES_AVAILABLE ? <Link href="/tro-chuyen/kim-cuong/" className="font-extrabold text-cinnabar">{text("Kim cương")}</Link> : text("Vào phòng là miễn phí.")}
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
          {PARTNERS.slice(0, 6).map((partner, index) => {
            const angle = (index / 6) * Math.PI * 2;
            const radius = index % 2 === 0 ? 38 : 28;
            return (
              <span
                key={partner.id}
                className="absolute"
                style={{ left: `${50 + Math.cos(angle) * radius}%`, top: `${50 + Math.sin(angle) * radius}%`, transform: "translate(-50%, -50%)" }}
              >
                <span className="chat-spin block" style={{ animationDirection: "reverse", animationDuration: "22s" }}>
                  <ChatFace face={partner.face} size={36} label={partner.name} />
                </span>
              </span>
            );
          })}
        </div>
        <p className="absolute inset-x-0 bottom-1 text-center text-sm font-extrabold">{text("Có {n} người đang tham gia", { n: count })}</p>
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
