"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Ban, Check, Flag, MessageCircle, MoreHorizontal, UserMinus, Users } from "lucide-react";
import { useText } from "@/i18n/locale";
import type { Person } from "@/lib/live/social-logic";
import { useQueryParam } from "@/lib/query";
import { ScreenHeader } from "./providers";
import { RoomAvatar } from "./live/room-avatar";
import { RoomGate } from "./live/room-terms";
import { DeclineIcon, ReportSheet, SheetAction, SocialSheet, Toast, useSocial } from "./chat-social";

type Tab = "friends" | "requests";

export function FriendsScreen() {
  return (
    <RoomGate>
      <Friends />
    </RoomGate>
  );
}

function Friends() {
  const text = useText();
  const social = useSocial();
  const { svc, friends, requests, blocked } = social;
  const [tabChoice, setTab] = useState<Tab | null>(null);
  const tabParam = useQueryParam("tab");
  const tab: Tab = tabChoice ?? (tabParam === "requests" ? "requests" : "friends");
  const [people, setPeople] = useState<Record<string, Person>>({});
  const [menu, setMenu] = useState<Person | null>(null);
  const [reporting, setReporting] = useState<Person | null>(null);
  const [note, setNote] = useState("");

  const wanted = useMemo(() => [...new Set([...friends, ...blocked])].sort().join(","), [friends, blocked]);
  useEffect(() => {
    if (!svc || !wanted) return;
    let alive = true;
    const ids = wanted.split(",").filter((uid) => uid && !people[uid]);
    void Promise.all(ids.map((uid) => svc.person(uid))).then((list) => {
      if (alive && list.length) setPeople((all) => ({ ...all, ...Object.fromEntries(list.map((person) => [person.uid, person])) }));
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [svc, wanted]);

  const hidden = social.hidden;
  const friendList = [...friends].filter((uid) => !hidden.has(uid)).map((uid) => people[uid] ?? { uid, name: "…", face: "panda" }).sort((a, b) => a.name.localeCompare(b.name));

  if (social.failed) return <Offline />;

  return (
    <div className="pb-10">
      <ScreenHeader title={text("Bạn bè")} back="/tro-chuyen/" />
      <div className="mx-4 grid grid-cols-2 gap-2 rounded-full bg-white p-1 shadow-sm" role="tablist">
        {([
          ["friends", text("Bạn bè"), friendList.length],
          ["requests", text("Lời mời"), requests.length],
        ] as const).map(([key, label, count]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={`h-10 rounded-full text-sm font-extrabold ${tab === key ? "bg-cinnabar text-white" : "text-soft"}`} onClick={() => setTab(key)}>
            {label}{count ? ` (${count})` : ""}
          </button>
        ))}
      </div>

      {!svc ? <p className="mt-6 text-center text-sm font-bold text-soft">{text("Đang kết nối…")}</p> : null}

      {svc && tab === "friends" ? (
        <ul className="mt-4 space-y-3 px-4">
          {friendList.length === 0 ? (
            <li className="card p-4 text-sm leading-6 text-soft">
              <Users className="mb-2 h-6 w-6 text-cinnabar" aria-hidden />
              {text("Chưa có bạn bè. Vào phòng nói chuyện hoặc Khoảnh khắc, bấm vào một người rồi chọn Kết bạn nhé.")}
            </li>
          ) : null}
          {friendList.map((person) => (
            <li key={person.uid} className="card flex items-center gap-3 p-3" data-friend={person.uid}>
              <RoomAvatar uid={person.uid} face={person.face} photo={person.photo} size={44} label={person.name} />
              <p className="min-w-0 flex-1 truncate font-extrabold" translate="no" data-no-translate>{person.name}</p>
              <Link href={`/tro-chuyen/tin/?who=${person.uid}`} className="flex h-10 items-center gap-1 rounded-full bg-[#3b82f6] px-3 text-xs font-extrabold text-white"><MessageCircle className="h-4 w-4" aria-hidden />{text("Nhắn tin")}</Link>
              <button type="button" className="grid h-10 w-10 place-items-center rounded-full bg-[#f4f1ea]" aria-label={text("Thêm")} onClick={() => setMenu(person)}><MoreHorizontal className="h-5 w-5" /></button>
            </li>
          ))}
        </ul>
      ) : null}

      {svc && tab === "requests" ? (
        <ul className="mt-4 space-y-3 px-4">
          {requests.length === 0 ? <li className="card p-4 text-sm font-bold text-soft">{text("Chưa có lời mời kết bạn nào.")}</li> : null}
          {requests.map((request) => (
            <li key={request.from} className="card flex items-center gap-3 p-3" data-request={request.from}>
              <RoomAvatar uid={request.from} face={request.face} size={44} label={request.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-extrabold" translate="no" data-no-translate>{request.name}</p>
                <p className="text-xs font-bold text-soft">{text("muốn kết bạn với bạn")}</p>
              </div>
              <button type="button" className="flex h-10 items-center gap-1 rounded-full bg-jade px-3 text-xs font-extrabold text-white" onClick={() => void svc.acceptRequest(request.from).then(() => setNote(text("Bạn và {name} đã là bạn bè.", { name: request.name }))).catch(() => setNote(text("Chưa gửi được. Kiểm tra mạng rồi thử lại nhé.")))}>
                <Check className="h-4 w-4" aria-hidden />{text("Đồng ý")}
              </button>
              <button type="button" className="grid h-10 w-10 place-items-center rounded-full bg-[#f4f1ea]" aria-label={text("Từ chối")} onClick={() => void svc.declineRequest(request.from).catch(() => undefined)}><DeclineIcon /></button>
            </li>
          ))}
        </ul>
      ) : null}

      {svc ? <p className="mt-3 px-4 text-center text-sm font-bold"><Link href="/tro-chuyen/tin-nhan/" className="text-cinnabar">{text("Mở Tin nhắn")}</Link></p> : null}

      {svc && blocked.size ? (
        <section className="mt-6 px-4">
          <h2 className="text-sm font-extrabold text-soft">{text("Đã chặn")}</h2>
          <ul className="mt-2 space-y-2">
            {[...blocked].map((uid) => (
              <li key={uid} className="flex items-center justify-between rounded-2xl bg-white px-3 py-2 text-sm shadow-sm">
                <span className="truncate font-bold" translate="no" data-no-translate>{people[uid]?.name ?? "…"}</span>
                <button type="button" className="font-extrabold text-cinnabar" onClick={() => void svc.unblock(uid).catch(() => undefined)}>{text("Bỏ chặn")}</button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {menu && svc ? (
        <SocialSheet title={menu.name} noTranslateTitle onClose={() => setMenu(null)}>
          <SheetAction onClick={() => { const person = menu; setMenu(null); void svc.unfriend(person.uid).then(() => setNote(text("Đã hủy kết bạn với {name}.", { name: person.name }))).catch(() => undefined); }}><UserMinus className="h-5 w-5" />{text("Hủy kết bạn")}</SheetAction>
          <SheetAction onClick={() => { setReporting(menu); setMenu(null); }}><Flag className="h-5 w-5" />{text("Báo cáo")}</SheetAction>
          <SheetAction danger onClick={() => { const person = menu; setMenu(null); void svc.block(person.uid, person.name).then(() => setNote(text("Đã chặn. Hai bạn sẽ không thấy bài, bình luận và tin nhắn của nhau nữa."))).catch(() => undefined); }}><Ban className="h-5 w-5" />{text("Chặn người này")}</SheetAction>
        </SocialSheet>
      ) : null}
      {reporting && svc ? (
        <ReportSheet title={text("Báo cáo {name}", { name: reporting.name })} onClose={() => setReporting(null)} onReport={async (reason) => {
          await svc.report(reason, reporting.uid, `user:${reporting.uid}`, reporting.name).catch(() => undefined);
          setReporting(null);
          setNote(text("Cảm ơn bạn. Chúng tôi sẽ xem báo cáo trong vòng 24 giờ."));
        }} />
      ) : null}
      <Toast note={note} onDone={() => setNote("")} />
    </div>
  );
}

export function Offline() {
  const text = useText();
  return (
    <div>
      <ScreenHeader title={text("Trò chuyện")} back="/tro-chuyen/" />
      <p className="card mx-4 p-4 text-sm font-bold text-soft">{text("Chưa kết nối được máy chủ. Kiểm tra mạng rồi mở lại nhé.")}</p>
    </div>
  );
}
