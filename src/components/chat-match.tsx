"use client";

import { useEffect, useRef, useState } from "react";
import { PARTNERS } from "@/lib/chat-script";
import { useNameText } from "@/i18n/locale";
import { ChatFace, NotRealBadge } from "./chat-face";
import { ExitButton } from "./exit-button";

export function MatchSplash({
  caption,
  tip,
  onDone,
  waitMs = 3800,
  virtual = false,
}: {
  caption: string;
  tip?: string;
  onDone: () => void;
  waitMs?: number;
  /** True for a practice game with virtual partners. Real-person matching (default) never shows virtual partners. */
  virtual?: boolean;
}) {
  const nameText = useNameText();
  const [arrived, setArrived] = useState(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    const timers = [700, 1500, 2300].map((at, index) => window.setTimeout(() => setArrived(index + 1), at));
    const done = window.setTimeout(() => doneRef.current(), waitMs);
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(done);
    };
  }, [waitMs]);
  return (
    <div className="flex min-h-[100dvh] flex-col bg-gradient-to-b from-[#d7f6ff] via-[#f4e9ff] to-[#ffd6e8] px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-10">
      <ExitButton href="/tro-chuyen/" icon="close" className="fixed top-[max(0.75rem,env(safe-area-inset-top))] left-3 z-30" />
      <div className="relative mx-auto mt-10 h-72 w-full max-w-xs">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <span className="chat-pulse absolute -inset-4 rounded-full bg-[#93c5fd]" />
          <span className="relative grid h-24 w-24 place-items-center rounded-full bg-[#3b82f6]">
            <ChatFace face="dragon" size={78} label={nameText("Tiểu Long")} />
          </span>
        </div>
        {virtual ? PARTNERS.slice(0, 3).map((partner, index) => arrived > index ? (
          <span key={partner.id} className="absolute transition-all duration-700" style={{ left: `${18 + index * 28}%`, top: `${8 + (index % 2) * 18}%` }}>
            <ChatFace face={partner.face} size={48} label={nameText(partner.name)} />
          </span>
        ) : null) : null}
      </div>
      {virtual ? <p className="text-center"><NotRealBadge /></p> : null}
      <p className="mt-6 text-center text-xl font-extrabold" aria-live="polite">{caption}</p>
      {tip ? <p className="mx-auto mt-4 max-w-sm text-center text-sm leading-6 font-bold text-soft">{tip}</p> : null}
    </div>
  );
}
