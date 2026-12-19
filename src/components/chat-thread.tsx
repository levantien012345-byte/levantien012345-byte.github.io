"use client";

import { useEffect, useRef, useState } from "react";
import { Ban, Flag, MoreHorizontal, SendHorizontal, Trash2 } from "lucide-react";
import { useText } from "@/i18n/locale";
import { DM_TEXT_MAX, seenMessageId, shortTime, type DirectMessage, type Person } from "@/lib/live/social-logic";
import { ScreenHeader } from "./providers";
import { RoomAvatar } from "./live/room-avatar";
import { RoomGate } from "./live/room-terms";
import { FriendButton, ReportSheet, SheetAction, SocialSheet, Toast, useSocial } from "./chat-social";
import { Offline } from "./chat-friends";

/** Real person-to-person messages between two friends (Firebase RTDB; only the two of them can read or write). */
export function ChatThread({ who }: { who: string }) {
  return (
    <RoomGate>
      <Thread who={who} />
    </RoomGate>
  );
}

function Thread({ who }: { who: string }) {
  const text = useText();
  const social = useSocial();
  const { svc, friends, hidden } = social;
  const [person, setPerson] = useState<Person>({ uid: who, name: "…", face: "panda" });
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sheet, setSheet] = useState<null | "menu" | "report" | { message: DirectMessage } | { report: DirectMessage }>(null);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const end = useRef<HTMLLIElement | null>(null);
  const [theirRead, setTheirRead] = useState(0);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    if (!svc) return;
    let alive = true;
    void svc.person(who).then((value) => alive && setPerson(value));
    const stop = svc.watchMessages(who, setMessages, () => setMessages([]));
    const stopRead = svc.watchRead(who, (_mine, theirs) => setTheirRead(theirs));
    return () => {
      alive = false;
      stop();
      stopRead();
    };
  }, [svc, who]);

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end" });
  }, [messages.length]);

  // Mark the conversation read while it is open (drives the unread dot and the friend's "Đã xem").
  const lastAt = messages.at(-1)?.at ?? 0;
  useEffect(() => {
    if (!svc || !lastAt) return;
    const mark = () => { if (document.visibilityState === "visible") void svc.markRead(who).catch(() => undefined); };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [svc, who, lastAt]);

  if (social.failed) return <Offline />;
  const isFriend = friends.has(who);
  const isHidden = hidden.has(who);
  const visible = isHidden ? [] : messages;
  const seenId = svc ? seenMessageId(visible, svc.uid, theirRead) : null;

  async function send() {
    if (!svc || !draft.trim() || sending) return;
    setSending(true);
    const sent = draft;
    setDraft("");
    try {
      await svc.sendMessage(who, sent);
    } catch {
      setDraft((current) => current || sent);
      setNote(text("Chưa gửi được. Chỉ nhắn tin được với bạn bè."));
    }
    setSending(false);
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <div className="flex items-center gap-2 pr-3">
        <div className="min-w-0 flex-1"><ScreenHeader title={person.name} back="/tro-chuyen/tin-nhan/" noTranslateTitle /></div>
        <button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Thêm")} onClick={() => setSheet("menu")}><MoreHorizontal className="h-5 w-5" /></button>
      </div>
      {svc && !isFriend && !isHidden ? (
        <div className="mx-4 rounded-2xl bg-white p-3 text-sm shadow-sm">
          <p className="font-bold text-soft">{text("Chỉ nhắn tin được với bạn bè. Gửi lời mời kết bạn trước nhé.")}</p>
          <div className="mt-2"><FriendButton uid={who} name={person.name} onNote={setNote} /></div>
        </div>
      ) : null}
      {isHidden ? <p className="mx-4 rounded-2xl bg-white p-3 text-sm font-bold text-soft shadow-sm">{text("Không nhắn tin được với người này.")}</p> : null}
      <ul className="flex-1 space-y-3 px-4 py-3" data-thread>
        {svc && visible.length === 0 && isFriend ? <li className="text-center text-sm font-bold text-soft">{text("Hãy gửi lời chào bằng tiếng Trung nhé! 你好！")}</li> : null}
        {visible.map((message, index) => {
          const mine = message.from === svc?.uid;
          const prev = visible[index - 1];
          const showTime = !prev || message.at - prev.at > 10 * 60_000;
          return (
            <li key={message.id} data-msg={mine ? "mine" : "theirs"}>
              {showTime ? <p className="mb-2 text-center text-[11px] font-bold text-soft">{shortTime(message.at, now)}</p> : null}
              <div className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
                {mine ? null : <RoomAvatar uid={person.uid} face={person.face} photo={person.photo} size={30} label={person.name} />}
                <button type="button" className={`max-w-[75%] rounded-3xl px-4 py-2 text-left text-[15px] leading-6 ${mine ? "rounded-br-md bg-cinnabar text-white" : "rounded-bl-md bg-white shadow-sm"}`} onClick={() => setSheet({ message })} aria-label={message.text} translate="no" data-no-translate>
                  <span className="whitespace-pre-wrap break-words" translate="no" data-no-translate>{message.text}</span>
                  <span className={`mt-0.5 block text-right text-[10px] ${mine ? "text-white/75" : "text-soft"}`}>{shortTime(message.at, now)}</span>
                </button>
              </div>
              {message.id === seenId ? <p className="mt-1 pr-1 text-right text-[11px] font-bold text-soft" data-seen>{text("Đã xem")}</p> : null}
            </li>
          );
        })}
        <li ref={end} aria-hidden />
      </ul>
      <form className="sticky bottom-0 flex gap-2 border-t border-line bg-paper/95 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur" onSubmit={(event) => { event.preventDefault(); void send(); }}>
        <input value={draft} maxLength={DM_TEXT_MAX} disabled={!isFriend || isHidden} onChange={(event) => setDraft(event.target.value)} placeholder={text("Vui lòng nhập tin nhắn")} className="h-12 min-w-0 flex-1 rounded-full border border-line bg-white px-4 disabled:opacity-50" />
        <button type="submit" aria-label={text("Gửi")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-cinnabar text-white disabled:opacity-40" disabled={!draft.trim() || !isFriend || isHidden || sending}><SendHorizontal className="h-5 w-5" /></button>
      </form>

      {sheet === "menu" && svc ? (
        <SocialSheet title={person.name} noTranslateTitle onClose={() => setSheet(null)}>
          <SheetAction onClick={() => setSheet("report")}><Flag className="h-5 w-5" />{text("Báo cáo")}</SheetAction>
          <SheetAction danger onClick={() => { setSheet(null); void svc.block(who, person.name).then(() => setNote(text("Đã chặn. Hai bạn sẽ không thấy bài, bình luận và tin nhắn của nhau nữa."))).catch(() => undefined); }}><Ban className="h-5 w-5" />{text("Chặn người này")}</SheetAction>
        </SocialSheet>
      ) : null}
      {sheet === "report" && svc ? (
        <ReportSheet title={text("Báo cáo {name}", { name: person.name })} onClose={() => setSheet(null)} onReport={async (reason) => {
          const recent = messages.filter((message) => message.from === who).slice(-5).map((message) => message.text).join(" | ");
          await svc.report(reason, who, `dm:${who}`, person.name, recent).catch(() => undefined);
          setSheet(null);
          setNote(text("Cảm ơn bạn. Chúng tôi sẽ xem báo cáo trong vòng 24 giờ."));
        }} />
      ) : null}
      {sheet && typeof sheet === "object" && "message" in sheet && svc ? (
        <SocialSheet title={text("Tin nhắn")} onClose={() => setSheet(null)}>
          <p className="rounded-2xl bg-[#f4f1ea] p-3 text-left text-sm">{sheet.message.text}</p>
          {sheet.message.from === svc.uid ? (
            <SheetAction danger onClick={() => { const id = sheet.message.id; setSheet(null); void svc.deleteMessage(who, id).catch(() => setNote(text("Chưa xóa được."))); }}><Trash2 className="h-5 w-5" />{text("Xóa tin nhắn")}</SheetAction>
          ) : (
            <SheetAction onClick={() => setSheet({ report: sheet.message })}><Flag className="h-5 w-5" />{text("Báo cáo tin nhắn")}</SheetAction>
          )}
        </SocialSheet>
      ) : null}
      {sheet && typeof sheet === "object" && "report" in sheet && svc ? (
        <ReportSheet title={text("Báo cáo tin nhắn")} onClose={() => setSheet(null)} onReport={async (reason) => {
          await svc.report(reason, who, `dm:${who}:${sheet.report.id}`, person.name, sheet.report.text).catch(() => undefined);
          setSheet(null);
          setNote(text("Cảm ơn bạn. Chúng tôi sẽ xem báo cáo trong vòng 24 giờ."));
        }} />
      ) : null}
      <Toast note={note} onDone={() => setNote("")} />
    </div>
  );
}
