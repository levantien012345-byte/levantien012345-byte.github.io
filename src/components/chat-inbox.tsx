"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PenSquare, Search, Users, X } from "lucide-react";
import { useText } from "@/i18n/locale";
import { stripAccents } from "@/lib/live/moderation";
import type { SocialService } from "@/lib/live/social";
import { matchesName, shortTime, type Conversation, type Person } from "@/lib/live/social-logic";
import { ScreenHeader } from "./providers";
import { RoomAvatar } from "./live/room-avatar";
import { RoomGate } from "./live/room-terms";
import { SocialSheet, useSocial } from "./chat-social";
import { Offline } from "./chat-friends";

/** Tin nhắn: Messenger-style inbox, friends only. Newest conversation first, unread dot, quick search by name (accents optional). */
export function MessageInbox() {
  return (
    <RoomGate>
      <Inbox />
    </RoomGate>
  );
}

function Inbox() {
  const text = useText();
  const social = useSocial();
  const { svc, friends, hidden } = social;
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [people, setPeople] = useState<Record<string, Person>>({});
  const [query, setQuery] = useState("");
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (!svc) return;
    return svc.watchConversations(setConversations);
  }, [svc]);

  const friendKey = [...friends].sort().join(",");
  useEffect(() => {
    if (!svc || !friendKey) return;
    let alive = true;
    const ids = friendKey.split(",").filter((uid) => !people[uid]);
    void Promise.all(ids.map((uid) => svc.person(uid))).then((list) => {
      if (alive && list.length) setPeople((all) => ({ ...all, ...Object.fromEntries(list.map((person) => [person.uid, person])) }));
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [svc, friendKey]);

  const personOf = (uid: string): Person => people[uid] ?? { uid, name: "…", face: "panda" };
  const myFriends = useMemo(() => [...friends].filter((uid) => !hidden.has(uid)).map(personOf).sort((a, b) => a.name.localeCompare(b.name)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [friendKey, people, hidden.size]);
  const chats = conversations.filter((chat) => friends.has(chat.other) && !hidden.has(chat.other));
  const q = query.trim();
  const chatHits = q ? chats.filter((chat) => matchesName(personOf(chat.other).name, q, stripAccents)) : chats;
  const newHits = q ? myFriends.filter((person) => matchesName(person.name, q, stripAccents) && !chats.some((chat) => chat.other === person.uid)) : [];

  if (social.failed) return <Offline />;

  return (
    <div className="pb-10">
      <div className="flex items-center gap-2 pr-3">
        <div className="min-w-0 flex-1"><ScreenHeader title={text("Tin nhắn")} back="/tro-chuyen/" /></div>
        <Link href="/tro-chuyen/ban-be/" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Bạn bè")}><Users className="h-5 w-5" /></Link>
        <button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Tin nhắn mới")} onClick={() => setPicking(true)}><PenSquare className="h-5 w-5" /></button>
      </div>

      <label className="mx-4 flex h-11 items-center gap-2 rounded-full bg-white px-4 shadow-sm">
        <Search className="h-4 w-4 shrink-0 text-soft" aria-hidden />
        <input data-inbox-search value={query} onChange={(event) => setQuery(event.target.value)} placeholder={text("Tìm bạn bè")} aria-label={text("Tìm bạn bè")} className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none" />
        {query ? <button type="button" aria-label={text("Xóa")} onClick={() => setQuery("")}><X className="h-4 w-4 text-soft" /></button> : null}
      </label>

      {!svc ? <p className="mt-6 text-center text-sm font-bold text-soft">{text("Đang kết nối…")}</p> : null}

      {svc && !q && myFriends.length ? (
        <ul className="mt-3 flex gap-3 overflow-x-auto px-4 pb-1" aria-label={text("Bạn bè")}>
          {myFriends.map((person) => (
            <li key={person.uid} className="w-16 shrink-0 text-center">
              <Link href={`/tro-chuyen/tin/?who=${person.uid}`} className="block">
                <RoomAvatar uid={person.uid} face={person.face} photo={person.photo} size={52} label={person.name} />
                <span className="mt-1 block truncate text-[11px] font-extrabold" translate="no" data-no-translate>{person.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      {svc ? (
        <ul className="mt-3 space-y-1 px-2" data-inbox>
          {chatHits.map((chat) => <InboxRow key={chat.other} svc={svc} chat={chat} person={personOf(chat.other)} />)}
          {newHits.map((person) => (
            <li key={person.uid}>
              <Link href={`/tro-chuyen/tin/?who=${person.uid}`} className="flex items-center gap-3 rounded-2xl px-2 py-2 hover:bg-white" data-inbox-new={person.uid}>
                <RoomAvatar uid={person.uid} face={person.face} photo={person.photo} size={52} label={person.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-extrabold" translate="no" data-no-translate>{person.name}</p>
                  <p className="truncate text-sm text-soft">{text("Bắt đầu trò chuyện")}</p>
                </div>
              </Link>
            </li>
          ))}
          {q && chatHits.length === 0 && newHits.length === 0 ? <li className="px-3 py-4 text-sm font-bold text-soft">{text("Không tìm thấy bạn nào.")}</li> : null}
          {!q && chats.length === 0 ? (
            <li className="card mx-2 p-4 text-sm leading-6 text-soft">
              {myFriends.length ? text("Chưa có tin nhắn. Chọn một người bạn để bắt đầu trò chuyện.") : text("Tin nhắn chỉ dành cho bạn bè. Kết bạn với người bạn gặp trong phòng nói chuyện hoặc Khoảnh khắc nhé.")}
            </li>
          ) : null}
        </ul>
      ) : null}

      {picking ? (
        <SocialSheet title={text("Tin nhắn mới")} onClose={() => setPicking(false)}>
          {myFriends.length === 0 ? <p className="text-sm font-bold text-soft">{text("Chưa có bạn bè. Vào phòng nói chuyện hoặc Khoảnh khắc, bấm vào một người rồi chọn Kết bạn nhé.")}</p> : null}
          {myFriends.map((person) => (
            <Link key={person.uid} href={`/tro-chuyen/tin/?who=${person.uid}`} className="flex h-14 items-center gap-3 rounded-full bg-[#f4f1ea] px-3 text-left font-extrabold">
              <RoomAvatar uid={person.uid} face={person.face} photo={person.photo} size={40} label={person.name} />
              <span className="truncate" translate="no" data-no-translate>{person.name}</span>
            </Link>
          ))}
        </SocialSheet>
      ) : null}
    </div>
  );
}

function InboxRow({ svc, chat, person }: { svc: SocialService; chat: Conversation; person: Person }) {
  const text = useText();
  const [myRead, setMyRead] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => svc.watchRead(chat.other, (mine) => setMyRead(mine)), [svc, chat.other]);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  const unread = myRead !== null && chat.from !== svc.uid && chat.at > myRead;
  return (
    <li>
      <Link href={`/tro-chuyen/tin/?who=${chat.other}`} className="flex items-center gap-3 rounded-2xl px-2 py-2 hover:bg-white" data-inbox-row={chat.other} data-unread={unread ? "1" : "0"}>
        <RoomAvatar uid={person.uid} face={person.face} photo={person.photo} size={52} label={person.name} />
        <div className="min-w-0 flex-1">
          <p className={`truncate ${unread ? "font-extrabold" : "font-bold"}`} translate="no" data-no-translate>{person.name}</p>
          <p className={`flex gap-1 text-sm ${unread ? "font-extrabold text-ink" : "text-soft"}`}>
            <span className="min-w-0 truncate">{chat.from === svc.uid ? `${text("Bạn")}: ` : ""}<span translate="no" data-no-translate>{chat.last}</span></span>
            <span className="shrink-0">· {shortTime(chat.at, now)}</span>
          </p>
        </div>
        {unread ? <span className="h-3 w-3 shrink-0 rounded-full bg-[#3b82f6]" aria-label={text("Chưa đọc")} /> : null}
      </Link>
    </li>
  );
}
