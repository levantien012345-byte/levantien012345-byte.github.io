"use client";

import { useEffect, useRef } from "react";
import { useNameText } from "@/i18n/locale";
import { ChatFace } from "./chat-face";
import { ExitButton } from "./exit-button";

export function MatchSplash({
  caption,
  tip,
  onDone,
  waitMs = 3800,
}: {
  caption: string;
  tip?: string;
  onDone: () => void;
  waitMs?: number;
}) {
  const nameText = useNameText();
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    const done = window.setTimeout(() => doneRef.current(), waitMs);
    return () => {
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
      </div>
      <p className="mt-6 text-center text-xl font-extrabold" aria-live="polite">{caption}</p>
      {tip ? <p className="mx-auto mt-4 max-w-sm text-center text-sm leading-6 font-bold text-soft">{tip}</p> : null}
    </div>
  );
}
