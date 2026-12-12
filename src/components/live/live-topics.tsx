"use client";

import { roomAvatar } from "@/lib/avatar-photo";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Clock, Crown, Shuffle, Users } from "lucide-react";
import { useText } from "@/i18n/locale";
import { CHAT_TOPICS } from "@/lib/chat-script";
import { PACKAGES } from "@/lib/economy";
import { OWNER_ROOM_SIZE, TOPIC_ROOM_SIZE, TOPIC_ROOM_XU } from "@/lib/live/config";
import { roomService } from "@/lib/live/client";
import { faceFor, formatClock, hasRoomOwnerPerks, lobbyTimeLeft, pickTopic, type LobbyEntry, type RoomKind } from "@/lib/live/logic";
import { cleanText } from "@/lib/live/moderation";
import { loadPrices } from "@/lib/live/store";
import { useStorePrices } from "@/lib/use-store-prices";
import { ExitButton } from "../exit-button";
import { useLearning } from "../providers";
import { rememberRoom } from "../chat-hub";
import { Button } from "../ui/button";
import { GiftInbox } from "./gift-inbox";
import { RewardedAdButton } from "./rewarded-ad";
import { RoomGate } from "./room-terms";

export function LiveTopics() {
  return (
    <RoomGate>
      <LiveTopicsInner />
      <GiftInbox />
    </RoomGate>
  );
}

const TOPIC_MAX = 60;

function LiveTopicsInner() {
  const text = useText();
  const price = useStorePrices();
  const router = useRouter();
  const { progress, entitlement, spendXu, grantXu, restore } = useLearning();
  const owner = hasRoomOwnerPerks(entitlement);
  const [rooms, setRooms] = useState<[string, LobbyEntry][] | null>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [svcNow, setSvcNow] = useState<(() => number) | null>(null);
  const [, setPricesLoaded] = useState(0);

  useEffect(() => {
    let stop: (() => void) | null = null;
    let alive = true;
    void roomService().then((svc) => {
      if (!alive) return;
      stop = svc.watchLobby(setRooms);
      setSvcNow(() => () => svc.now());
    }).catch(() => setRooms([]));
    void loadPrices().then(() => setPricesLoaded((n) => n + 1));
    return () => {
      alive = false;
      stop?.();
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(svcNow ? svcNow() : Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [svcNow]);

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(""), 4000);
    return () => window.clearTimeout(timer);
  }, [note]);

  async function create(kind: RoomKind, customTopic = "") {
    if (busy) return;
    let topicId = pickTopic(CHAT_TOPICS).id;
    let title = "";
    if (kind === "owner") {
      const typed = customTopic.trim().slice(0, TOPIC_MAX);
      if (typed) {
        const cleaned = cleanText(typed);
        if (cleaned.masked) {
          setNote(text("Chủ đề có từ không phù hợp. Bạn đổi chủ đề khác nhé."));
          return;
        }
        title = cleaned.text;
        topicId = "tu-chon";
      }
    }
    if (kind === "topic" && !spendXu(TOPIC_ROOM_XU)) {
      setNote(text("Cần {n} xu để mở phòng chủ đề. Bạn có {have} xu.", { n: TOPIC_ROOM_XU, have: progress.xu }));
      return;
    }
    setBusy(true);
    try {
      const svc = await roomService();
      const result = await svc.createRoom(kind, topicId, title, { name: progress.name, face: faceFor(svc.uid), photo: roomAvatar(faceFor(svc.uid)) });
      if (!result.ok) throw new Error("create");
      const chosen = CHAT_TOPICS.find((item) => item.id === topicId);
      rememberRoom(result.rid, title || (chosen ? text({ vi: chosen.vi, th: chosen.th }) : ""));
      router.push(`/tro-chuyen/phong/?id=${result.rid}`);
    } catch {
      if (kind === "topic") grantXu(TOPIC_ROOM_XU);
      setNote(text("Chưa tạo được phòng. Bạn thử lại nhé."));
      setBusy(false);
    }
  }

  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-36">
      <div className="flex items-center gap-3">
        <ExitButton href="/tro-chuyen/" />
        <h1 className="text-2xl font-extrabold">{text("Phòng đang mở")}</h1>
        <span className="ml-auto rounded-full bg-white px-3 py-1 text-sm font-extrabold shadow-sm">{text("{n} xu", { n: progress.xu })}</span>
      </div>
      <p className="mt-1 text-sm text-soft">{text("Tất cả phòng có người thật đang mở. Mỗi phòng có một chủ đề, bấm để vào nói chuyện.")}</p>

      <ul className="mt-4 space-y-3">
        {rooms === null ? <li className="text-sm font-bold text-soft">{text("Đang mở…")}</li> : null}
        {rooms?.length === 0 ? <li className="card p-4 text-sm font-bold text-soft">{text("Chưa có phòng nào đang mở. Bạn mở phòng đầu tiên nhé!")}</li> : null}
        {rooms?.map(([rid, entry]) => {
          const base = CHAT_TOPICS.find((item) => item.id === entry.topic);
          const title = cleanText(entry.title || "").text || (base ? text({ vi: base.vi, th: base.th }) : text("Trò chuyện tự do"));
          const full = entry.n >= entry.cap;
          const left = lobbyTimeLeft(entry, now);
          const body = (
            <>
              <div className="flex items-center gap-2">
                {entry.kind === "owner" ? <Crown className="h-4 w-4 shrink-0 text-[#f0b429]" aria-label={text("Phòng của chủ phòng")} /> : null}
                {entry.kind === "match" ? <Shuffle className="h-4 w-4 shrink-0 text-[#3b82f6]" aria-label={text("Ghép nhóm")} /> : null}
                <p className="min-w-0 flex-1 truncate font-extrabold">{title}</p>
              </div>
              {base && !entry.title ? <p className="hanzi mt-1 truncate text-lg">{base.hanzi}</p> : null}
              <div className="mt-2 flex items-center gap-3 text-xs font-extrabold text-soft">
                <span className="flex items-center gap-1"><Users className="h-4 w-4" aria-hidden />{entry.n}/{entry.cap}</span>
                <span className={`flex items-center gap-1 ${left < 60_000 ? "text-cinnabar" : ""}`} aria-label={text("Thời gian còn lại")}><Clock className="h-4 w-4" aria-hidden />{formatClock(left)}</span>
                {full ? <span className="ml-auto rounded-full bg-[#efe4d6] px-2 py-0.5">{text("Đủ người")}</span> : <span className="ml-auto text-cinnabar">{text("Vào phòng")}</span>}
              </div>
            </>
          );
          return (
            <li key={rid}>
              {full ? (
                <div className="card block p-4 opacity-60" aria-disabled="true">{body}</div>
              ) : (
                <Link href={`/tro-chuyen/phong/?id=${rid}`} onClick={() => rememberRoom(rid, title)} className="card block p-4">{body}</Link>
              )}
            </li>
          );
        })}
      </ul>

      {owner ? (
        <section className="card mt-5 p-4">
          <h2 className="flex items-center gap-2 font-extrabold"><Crown className="h-5 w-5 text-[#f0b429]" aria-hidden />{text("Bạn có quyền chủ phòng")}</h2>
          <p className="mt-1 text-sm text-soft">{text("Gói học của bạn đang còn hạn: mở phòng miễn phí tối đa {n} người, tự đặt chủ đề và mời người gây rối ra khỏi phòng.", { n: OWNER_ROOM_SIZE })}</p>
          {open ? (
            <form className="mt-3" onSubmit={(event) => { event.preventDefault(); void create("owner", draft); }}>
              <label className="block text-sm font-extrabold" htmlFor="topic-draft">{text("Chủ đề phòng của bạn")}</label>
              <input id="topic-draft" value={draft} maxLength={TOPIC_MAX} placeholder={text("Ví dụ: Luyện phỏng vấn tiếng Trung")} onChange={(event) => setDraft(event.target.value)} className="mt-2 h-12 w-full rounded-2xl border border-line bg-white px-3" />
              <p className="mt-1 text-xs text-soft">{text("Để trống thì hệ thống chọn ngẫu nhiên một chủ đề. Chủ đề có lời tục sẽ bị chặn.")}</p>
              <div className="mt-3 flex gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>{text("Hủy")}</Button>
                <Button type="submit" className="flex-1" disabled={busy}>{text("Tạo phòng {n} người", { n: OWNER_ROOM_SIZE })}</Button>
              </div>
            </form>
          ) : (
            <Button className="mt-3 w-full" onClick={() => setOpen(true)}>{text("Tạo phòng {n} người · miễn phí", { n: OWNER_ROOM_SIZE })}</Button>
          )}
        </section>
      ) : (
        <section className="card mt-5 p-4">
          <h2 className="flex items-center gap-2 font-extrabold"><Crown className="h-5 w-5 text-[#f0b429]" aria-hidden />{text("Quyền chủ phòng có trong gói học")}</h2>
          <p className="mt-1 text-sm text-soft">{text("Mua gói học 1 tháng, 1 năm hoặc trọn đời để mở toàn bộ bài học và có quyền chủ phòng trong thời hạn gói: mở phòng miễn phí tối đa {n} người, tự đặt chủ đề, mời người gây rối ra khỏi phòng.", { n: OWNER_ROOM_SIZE })}</p>
          <ul className="mt-2 grid grid-cols-3 gap-2 text-center text-xs font-extrabold">
            {PACKAGES.map((pack) => (
              <li key={pack.id} className="rounded-2xl bg-[#fff1e6] px-1 py-2">{text(pack.title)}<span className="block text-cinnabar">{price(pack.id)}</span></li>
            ))}
          </ul>
          <div className="mt-3 grid gap-2">
            <Button asChild><Link href="/mua-goi/">{text("Xem gói học")}</Link></Button>
            <button type="button" disabled={busy} className="h-10 text-sm font-extrabold text-cinnabar" onClick={async () => {
              setBusy(true);
              setNote(text(await restore()));
              setBusy(false);
            }}>{text("Khôi phục giao dịch")}</button>
          </div>
        </section>
      )}

      <RewardedAdButton className="mt-4" />

      {owner ? null : (
        <button type="button" disabled={busy} className="fixed bottom-6 left-1/2 z-20 h-12 -translate-x-1/2 rounded-full bg-[#3b82f6] px-5 text-sm font-extrabold text-white shadow-lg disabled:opacity-60" onClick={() => void create("topic")}>
          {text("+ Tạo phòng {n} người · {xu} xu", { n: TOPIC_ROOM_SIZE, xu: TOPIC_ROOM_XU })}
        </button>
      )}
      {owner ? null : <p className="mt-3 text-center text-xs text-soft">{text("Phòng mở bằng xu được hệ thống chọn ngẫu nhiên một chủ đề.")}</p>}
      {note ? <p className="fixed inset-x-4 bottom-20 z-30 mx-auto max-w-sm rounded-2xl bg-ink px-4 py-3 text-center text-sm font-bold text-white" role="status">{note}</p> : null}
    </div>
  );
}
