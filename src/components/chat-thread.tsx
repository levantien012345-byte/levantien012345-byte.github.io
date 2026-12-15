"use client";

import { useState } from "react";
import { Languages } from "lucide-react";
import { useNameText, useText } from "@/i18n/locale";
import { DM_OPENERS, DM_REPLIES, partnerById, type ChatLine } from "@/lib/chat-script";
import { ScreenHeader } from "./providers";
import { ChatFace, NotRealBadge } from "./chat-face";

type Bubble = { id: number; mine: boolean; text: string; line?: ChatLine; translated: boolean };

export function ChatThread({ who }: { who: string }) {
  const text = useText();
  const nameText = useNameText();
  const partner = partnerById(who);
  const openers = DM_OPENERS[partner.id] ?? DM_REPLIES.slice(0, 2);
  const [draft, setDraft] = useState("");
  const [bubbles, setBubbles] = useState<Bubble[]>(openers.map((line, index) => ({ id: index, mine: false, text: line.hanzi, line, translated: false })));
  const [replyAt, setReplyAt] = useState(0);

  function send() {
    const message = draft.trim();
    if (!message) return;
    const mine: Bubble = { id: Date.now(), mine: true, text: message, translated: false };
    const reply = DM_REPLIES[replyAt % DM_REPLIES.length];
    const theirs: Bubble = { id: Date.now() + 1, mine: false, text: reply.hanzi, line: reply, translated: false };
    setBubbles((current) => [...current, mine, theirs]);
    setReplyAt((value) => value + 1);
    setDraft("");
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <ScreenHeader title={nameText(partner.name)} back="/tro-chuyen/" />
      <p className="px-4 text-xs font-bold text-soft"><NotRealBadge className="mr-1" />{text("Người mẫu")} · {text("Phòng giả lập, không có người thật.")}</p>
      <ul className="flex-1 space-y-3 px-4 py-3">
        {bubbles.map((bubble) => (
          <li key={bubble.id} className={`flex items-end gap-2 ${bubble.mine ? "justify-end" : "justify-start"}`}>
            {bubble.mine ? null : <ChatFace face={partner.face} size={36} label={nameText(partner.name)} />}
            <div className={`max-w-[78%] rounded-2xl px-3 py-2 text-sm leading-6 ${bubble.mine ? "bg-[#dbeafe]" : "bg-white shadow-sm"}`}>
              <p>{bubble.text}</p>
              {bubble.translated && bubble.line ? <p className="mt-1 text-xs text-soft">{text({ vi: bubble.line.vi, th: bubble.line.th })}</p> : null}
              <button
                type="button"
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#3b82f6]"
                aria-label={text("Dịch")}
                onClick={() => setBubbles((current) => current.map((item) => item.id === bubble.id ? { ...item, translated: !item.translated } : item))}
              >
                <Languages className="h-3.5 w-3.5" />
                {text("Dịch")}
              </button>
            </div>
          </li>
        ))}
      </ul>
      <form className="flex gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]" onSubmit={(event) => { event.preventDefault(); send(); }}>
        <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={text("Vui lòng nhập tin nhắn")} className="h-12 min-w-0 flex-1 rounded-full border border-line bg-white px-4" />
        <button type="submit" className="h-12 rounded-full bg-[#3b82f6] px-4 font-extrabold text-white disabled:opacity-40" disabled={!draft.trim()}>{text("Gửi")}</button>
      </form>
    </div>
  );
}
