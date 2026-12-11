"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Crown, Users } from "lucide-react";
import { useText } from "@/i18n/locale";
import { CHAT_TOPICS } from "@/lib/chat-script";
import { OWNER_ROOM_SIZE, TOPIC_ROOM_SIZE, TOPIC_ROOM_XU } from "@/lib/live/config";
import { roomService } from "@/lib/live/client";
import { faceFor, type LobbyEntry, type RoomKind } from "@/lib/live/logic";
import { cleanText } from "@/lib/live/moderation";
import { buy, loadPrices, priceLabel, purchasesAvailable, restoreOwner, useOwnerPack } from "@/lib/live/store";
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

function LiveTopicsInner() {
  const text = useText();
  const router = useRouter();
  const { progress, spendXu, grantXu } = useLearning();
  const owner = useOwnerPack();
  const [rooms, setRooms] = useState<[string, LobbyEntry][] | null>(null);
  const [open, setOpen] = useState<null | "topic" | "owner">(null);
  const [topic, setTopic] = useState(CHAT_TOPICS[0].id);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [, setPricesLoaded] = useState(0);

  useEffect(() => {
    let stop: (() => void) | null = null;
    let alive = true;
    void roomService().then((svc) => {
      if (alive) stop = svc.watchTopicRooms(setRooms);
    }).catch(() => setRooms([]));
    void loadPrices().then(() => setPricesLoaded((n) => n + 1));
    void restoreOwner(false);
    return () => {
      alive = false;
      stop?.();
    };
  }, []);

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(""), 4000);
    return () => window.clearTimeout(timer);
  }, [note]);

  async function create(kind: RoomKind) {
    if (busy) return;
    const chosen = CHAT_TOPICS.find((item) => item.id === topic) ?? CHAT_TOPICS[0];
    const title = cleanText(draft.trim()).text || text({ vi: chosen.vi, th: chosen.th });
    if (kind === "topic" && !spendXu(TOPIC_ROOM_XU)) {
      setNote(text("Cần {n} xu để mở phòng chủ đề. Bạn có {have} xu.", { n: TOPIC_ROOM_XU, have: progress.xu }));
      return;
    }
    setBusy(true);
    try {
      const svc = await roomService();
      const result = await svc.createRoom(kind, chosen.id, title, { name: progress.name, face: faceFor(svc.uid) });
      if (!result.ok) throw new Error("create");
      rememberRoom(result.rid, title);
      router.push(`/tro-chuyen/phong/?id=${result.rid}`);
    } catch {
      if (kind === "topic") grantXu(TOPIC_ROOM_XU);
      setNote(text("Chưa tạo được phòng. Bạn thử lại nhé."));
      setBusy(false);
    }
  }

  async function buyOwner() {
    if (!purchasesAvailable()) {
      setNote(text("Chỉ mua được trong app trên điện thoại."));
      return;
    }
    setBusy(true);
    const result = await buy("owner");
    setBusy(false);
    if (result.ok) setNote(text("Bạn đã có gói chủ phòng trọn đời."));
    else if (result.reason !== "cancelled") setNote(text("Chưa mua được. Bạn thử lại sau nhé."));
  }

  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-36">
      <div className="flex items-center gap-3">
        <ExitButton href="/tro-chuyen/" />
        <h1 className="text-2xl font-extrabold">{text("Chủ đề")}</h1>
        <span className="ml-auto rounded-full bg-white px-3 py-1 text-sm font-extrabold shadow-sm">{text("{n} xu", { n: progress.xu })}</span>
      </div>
      <p className="mt-1 text-sm text-soft">{text("Phòng có người thật đang mở. Bấm để vào nói chuyện.")}</p>

      <ul className="mt-4 space-y-3">
        {rooms === null ? <li className="text-sm font-bold text-soft">{text("Đang mở…")}</li> : null}
        {rooms?.length === 0 ? <li className="card p-4 text-sm font-bold text-soft">{text("Chưa có phòng nào đang mở. Bạn mở phòng đầu tiên nhé!")}</li> : null}
        {rooms?.map(([rid, entry]) => {
          const base = CHAT_TOPICS.find((item) => item.id === entry.topic);
          return (
            <li key={rid}>
              <Link href={`/tro-chuyen/phong/?id=${rid}`} onClick={() => rememberRoom(rid, entry.title || "")} className="card block p-4">
                <div className="flex items-center gap-2">
                  {entry.kind === "owner" ? <Crown className="h-4 w-4 text-[#f0b429]" aria-label={text("Phòng của chủ phòng")} /> : null}
                  <p className="min-w-0 flex-1 truncate font-extrabold">{cleanText(entry.title || "").text || (base ? text({ vi: base.vi, th: base.th }) : "")}</p>
                  <span className="flex items-center gap-1 text-xs font-extrabold text-soft"><Users className="h-4 w-4" aria-hidden />{entry.n}/{entry.cap}</span>
                </div>
                {base ? <p className="hanzi mt-1 text-lg">{base.hanzi}</p> : null}
              </Link>
            </li>
          );
        })}
      </ul>

      <section className="card mt-5 p-4">
        <h2 className="flex items-center gap-2 font-extrabold"><Crown className="h-5 w-5 text-[#f0b429]" aria-hidden />{text("Gói chủ phòng trọn đời")}</h2>
        <p className="mt-1 text-sm text-soft">{text("Mở phòng tối đa {n} người, không tốn xu, và mời người khác ra khỏi phòng của bạn. Mua một lần, dùng mãi.", { n: OWNER_ROOM_SIZE })}</p>
        {owner ? (
          <Button className="mt-3 w-full" onClick={() => setOpen("owner")}>{text("Tạo phòng {n} người", { n: OWNER_ROOM_SIZE })}</Button>
        ) : (
          <div className="mt-3 grid gap-2">
            <Button disabled={busy} onClick={() => void buyOwner()}>{text("Mua gói chủ phòng · {price}", { price: priceLabel("owner") })}</Button>
            <button type="button" className="h-10 text-sm font-extrabold text-cinnabar" onClick={async () => setNote((await restoreOwner(true)) ? text("Đã khôi phục gói chủ phòng.") : text("Chưa thấy gói chủ phòng trên tài khoản này."))}>{text("Khôi phục giao dịch")}</button>
          </div>
        )}
      </section>

      <RewardedAdButton className="mt-4" />

      {open ? (
        <form className="card mt-4 p-4" onSubmit={(event) => { event.preventDefault(); void create(open); }}>
          <p className="text-sm font-extrabold">{text("Chọn chủ đề")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {CHAT_TOPICS.map((item) => (
              <button key={item.id} type="button" className={`rounded-full px-3 py-2 text-xs font-extrabold ${topic === item.id ? "bg-cinnabar text-white" : "bg-[#fff1e6]"}`} onClick={() => setTopic(item.id)}>
                {text({ vi: item.vi, th: item.th })}
              </button>
            ))}
          </div>
          <label className="mt-3 block text-sm font-extrabold" htmlFor="topic-draft">{text("Tên phòng (không bắt buộc)")}</label>
          <input id="topic-draft" value={draft} maxLength={80} onChange={(event) => setDraft(event.target.value)} className="mt-2 h-12 w-full rounded-2xl border border-line bg-white px-3" />
          <div className="mt-3 flex gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(null)}>{text("Hủy")}</Button>
            <Button type="submit" disabled={busy}>{open === "owner" ? text("Tạo phòng") : text("Tạo phòng · {n} xu", { n: TOPIC_ROOM_XU })}</Button>
          </div>
        </form>
      ) : (
        <button type="button" className="fixed bottom-6 left-1/2 z-20 h-12 -translate-x-1/2 rounded-full bg-[#3b82f6] px-5 text-sm font-extrabold text-white shadow-lg" onClick={() => setOpen("topic")}>
          {text("+ Tạo phòng {n} người · {xu} xu", { n: TOPIC_ROOM_SIZE, xu: TOPIC_ROOM_XU })}
        </button>
      )}
      {note ? <p className="fixed inset-x-4 bottom-20 z-30 mx-auto max-w-sm rounded-2xl bg-ink px-4 py-3 text-center text-sm font-bold text-white" role="status">{note}</p> : null}
    </div>
  );
}
