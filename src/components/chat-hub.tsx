"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { FaceId } from "@/lib/chat-script";
import { selectOrbitLearners, splitOrbitRings, type OrbitAvatar } from "@/lib/live/orbit-learners";
import { ClipboardList, Gift, MessageCircle, MessagesSquare, Mic, Sparkles, Users } from "lucide-react";
import { useNameText, useText } from "@/i18n/locale";
import { FLOWER_XU } from "@/lib/live/config";
import { useStorePrices } from "@/lib/use-store-prices";
import { useLearning } from "./providers";
import { ChatFace } from "./chat-face";
import { ExitButton } from "./exit-button";
import { TempleBell } from "./temple-bell";
import { GiftInbox } from "./live/gift-inbox";
import { GiftBoxSheet } from "./live/gift-box-sheet";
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

/** v25: 10–12 avatars (real learners in rooms → recently active learners → default cartoons) in 2 rings. */
function useOrbitAvatars() {
  const [avatars, setAvatars] = useState<OrbitAvatar[]>(() => selectOrbitLearners([], []));
  useEffect(() => {
    let stop: (() => void) | null = null;
    let alive = true;
    void import("@/lib/live/orbit-presence").then(({ watchOrbitLearners }) => {
      if (!alive) return;
      stop = watchOrbitLearners(({ rooms, active, exclude }) => setAvatars(selectOrbitLearners(rooms, active, { excludeUids: exclude })));
    }).catch(() => undefined);
    return () => {
      alive = false;
      stop?.();
    };
  }, []);
  return avatars;
}

const FACE_LIST = ["dragon", "fox", "panda", "rabbit", "cat", "owl", "bear"];

function OrbitAvatarView({ avatar, size }: { avatar: OrbitAvatar; size: number }) {
  const ring = "rounded-full border-[2.5px] border-white bg-[#fffdf8] object-cover shadow-[0_4px_12px_rgba(92,58,36,0.18)]";
  if (avatar.kind === "face" || avatar.kind === "animal") {
    const face = (FACE_LIST.includes(avatar.face) ? avatar.face : "panda") as FaceId;
    return (
      <span className={`grid place-items-center overflow-hidden ${ring}`} style={{ width: size, height: size }}>
        <ChatFace face={face} size={size - 4} />
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={avatar.src} alt="" width={size} height={size} className={ring} style={{ width: size, height: size }} />;
}

function OrbitRing({ items, radius, size, duration, reverse }: { items: OrbitAvatar[]; radius: number; size: number; duration: string; reverse?: boolean }) {
  const spin = { animationDuration: duration, ...(reverse ? { animationDirection: "reverse" as const } : {}) };
  const counter = { animationDuration: duration, animationDirection: reverse ? ("normal" as const) : ("reverse" as const) };
  return (
    <div className="chat-spin absolute" style={{ width: radius * 2, height: radius * 2, ...spin }} data-orbit-ring={reverse ? "inner" : "outer"}>
      {items.map((avatar, index) => {
        const angle = (index / items.length) * Math.PI * 2 - Math.PI / 2 + (reverse ? Math.PI / items.length : 0);
        return (
          <span
            key={avatar.key}
            data-orbit-avatar={avatar.source}
            className="absolute"
            style={{ width: size, height: size, left: `${50 + Math.cos(angle) * 50}%`, top: `${50 + Math.sin(angle) * 50}%`, transform: "translate(-50%, -50%)" }}
          >
            <span className="chat-spin block" style={{ width: size, height: size, ...counter }}>
              <OrbitAvatarView avatar={avatar} size={size} />
            </span>
          </span>
        );
      })}
    </div>
  );
}

const CARDS = [
  { href: "/tro-chuyen/ghep/", title: "Ghép nhóm", body: "Ghép ngẫu nhiên 4 người thật, nói và nhắn tin", wash: "from-[#3ecf8e] to-[#3ec6e0]", Icon: Mic },
  { href: "/tro-chuyen/tin-nhan/", title: "Tin nhắn", body: "Nhắn tin với bạn bè, giống Messenger", wash: "from-[#f6c945] to-[#f08a24]", Icon: MessageCircle },
  { href: "/tro-chuyen/khoanh-khac/", title: "Khoảnh khắc", body: "Đăng bài cho mình, bạn bè hoặc mọi người", wash: "from-[#b07cff] to-[#f472b6]", Icon: Sparkles },
  { href: "/tro-chuyen/chu-de/", title: "Chủ đề", body: "Vào phòng chủ đề đang mở hoặc tự mở phòng", wash: "from-[#ff6b4a] to-[#ff9f45]", Icon: MessagesSquare },
];

function OrbitGlobe() {
  const text = useText();
  const avatars = useOrbitAvatars();
  const { inner, outer } = splitOrbitRings(avatars);
  return (
    <div className="relative mx-auto mt-2 h-80 w-full max-w-sm" data-orbit data-orbit-count={avatars.length}>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-5" aria-hidden>
        <span className="absolute h-[256px] w-[256px] rounded-full border-[1.5px] border-[#f2a082]/75" />
        <span className="absolute h-[176px] w-[176px] rounded-full border border-[#f6b99c]/65" />
        <span className="absolute h-32 w-32 rounded-full bg-[#fde8be]/65 blur-xl" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/chat-orbit/globe.webp"
          alt=""
          width={118}
          height={130}
          className="relative z-10 h-[118px] w-auto object-contain drop-shadow-[0_6px_14px_rgba(217,120,76,0.22)]"
        />
      </div>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-5" aria-hidden>
        <div className="relative flex h-[256px] w-[256px] items-center justify-center">
          <OrbitRing items={outer} radius={128} size={42} duration="34s" />
          <OrbitRing items={inner} radius={80} size={38} duration="24s" reverse />
        </div>
      </div>
      <p className="absolute inset-x-0 bottom-0 text-center text-sm font-extrabold">{text("Nói chuyện với người học thật")}</p>
    </div>
  );
}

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
          <button
            type="button"
            className="relative grid h-11 w-11 place-items-center rounded-full bg-white shadow-sm"
            aria-label={text("Ô quà tặng")}
            data-gift-box-btn
            onClick={() => setPanel(panel === "gift" ? null : "gift")}
          >
            <Gift className="h-5 w-5 text-cinnabar" />
            {(progress.flowers ?? 0) > 0 ? (
              <span className="absolute -top-1 -right-1 grid min-w-5 h-5 place-items-center rounded-full bg-[#e11d48] px-1 text-[10px] font-extrabold text-white shadow-xs tabular-nums">
                {progress.flowers}
              </span>
            ) : null}
          </button>
        </div>
      </header>
      <div className="mt-1 min-w-0" data-hub-greeting>
        <p className="truncate text-base font-extrabold leading-tight">{text("Hi {name}", { name: progress.name })}</p>
        <p className="line-clamp-2 text-[13px] font-bold leading-snug text-soft">{text("Cùng trò chuyện nào!")}</p>
      </div>
            {panel === "history" ? (
        <ul className="mt-3 space-y-2 rounded-2xl bg-white p-3 text-sm shadow-sm">
          {history.length ? history.map((item) => (
            <li key={item.id}><Link className="font-extrabold text-cinnabar" href={`/tro-chuyen/phong/?id=${item.id}`} translate={item.title ? "no" : undefined} data-no-translate={item.title ? "" : undefined}>{item.title || text("Phòng trò chuyện")}</Link></li>
          )) : <li className="font-bold text-soft">{text("Chưa vào phòng nào.")}</li>}
        </ul>
      ) : null}
      <GiftBoxSheet open={panel === "gift"} onClose={() => setPanel(null)} />
      <OrbitGlobe />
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
