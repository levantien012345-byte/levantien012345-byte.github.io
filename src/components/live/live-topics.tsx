"use client";

import { roomAvatar } from "@/lib/avatar-photo";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Clock, Crown, Plus, ShieldCheck, Shuffle, Users, X } from "lucide-react";
import { useLocale, useText } from "@/i18n/locale";
import { CHAT_TOPICS } from "@/lib/chat-script";
import { OWNER_ROOM_SIZE } from "@/lib/live/config";
import { roomService } from "@/lib/live/client";
import { faceFor, formatClock, hasRoomOwnerPerks, isOwnerUnlimited, lobbyTimeLeft, pickTopic, type LobbyEntry } from "@/lib/live/logic";
import { cleanText } from "@/lib/live/moderation";
import { loadPrices } from "@/lib/live/store";
import { ExitButton } from "../exit-button";
import { PassOffer } from "../pass-offer";
import { UnsubscribedPackageNote } from "../package-sheet";
import { useLearning } from "../providers";
import { rememberRoom } from "../chat-hub";
import { Button } from "../ui/button";
import { GiftInbox } from "./gift-inbox";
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

/** v25: default room topic, translated into every interface language. */
export const DEFAULT_ROOM_TOPIC = "Phòng luyện nói tiếng Trung";

function LiveTopicsInner() {
  const text = useText();
  const locale = useLocale();
  const router = useRouter();
  const { progress, entitlement } = useLearning();
  const owner = hasRoomOwnerPerks(entitlement);
  const [rooms, setRooms] = useState<[string, LobbyEntry][] | null>(null);
  const [sheet, setSheet] = useState<"create" | "packages" | null>(null);
  const [draft, setDraft] = useState("");
  const draftEdited = useRef(false);
  const [requireApproval, setRequireApproval] = useState(true);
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

  // If the user buys a package while the packages sheet is open, switch directly to create-room sheet!
  useEffect(() => {
    if (owner && sheet === "packages") {
      setSheet("create");
    }
  }, [owner, sheet]);

  useEffect(() => {
    if (sheet !== "create") {
      draftEdited.current = false;
      return;
    }
    if (!draftEdited.current) setDraft(text(DEFAULT_ROOM_TOPIC));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet, locale]);

  async function createOwnerRoom() {
    if (busy || !owner) return;
    let topicId = pickTopic(CHAT_TOPICS).id;
    let title = "";
    const typed = draft.trim().slice(0, TOPIC_MAX);
    if (typed) {
      const cleaned = cleanText(typed);
      if (cleaned.masked) {
        setNote(text("Chủ đề có từ không phù hợp. Bạn đổi chủ đề khác nhé."));
        return;
      }
      title = cleaned.text;
      topicId = "tu-chon";
    }
    setBusy(true);
    try {
      const svc = await roomService();
      const result = await svc.createRoom(
        "owner",
        topicId,
        title,
        { name: progress.name, face: faceFor(svc.uid), photo: roomAvatar(faceFor(svc.uid)) },
        requireApproval,
      );
      if (!result.ok) throw new Error("create");
      const chosen = CHAT_TOPICS.find((item) => item.id === topicId);
      rememberRoom(result.rid, title || (chosen ? text({ vi: chosen.vi, th: chosen.th }) : ""));
      setSheet(null);
      router.push(`/tro-chuyen/phong/?id=${result.rid}`);
    } catch {
      setNote(text("Chưa tạo được phòng. Bạn thử lại nhé."));
      setBusy(false);
    }
  }

  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-32">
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
                <p className="min-w-0 flex-1 truncate font-extrabold" translate={entry.title ? "no" : undefined} data-no-translate={entry.title ? "" : undefined}>{title}</p>
              </div>
              {base && !entry.title ? <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-1 truncate text-lg">{base.hanzi}</p> : null}
              <div className="mt-2 flex items-center gap-3 text-xs font-extrabold text-soft">
                <span className="flex items-center gap-1"><Users className="h-4 w-4" aria-hidden />{entry.n}/{entry.cap}</span>
                {isOwnerUnlimited(entry) ? (
                  <span data-lobby-unlimited className="flex items-center gap-1" aria-label={text("Thời gian còn lại")}><Clock className="h-4 w-4" aria-hidden />{text("Không giới hạn")}</span>
                ) : (
                  <span className={`flex items-center gap-1 ${left < 60_000 ? "text-cinnabar" : ""}`} aria-label={text("Thời gian còn lại")}><Clock className="h-4 w-4" aria-hidden />{formatClock(left)}</span>
                )}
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

      {note ? <p className="mt-4 rounded-2xl bg-[#fff4d8] px-3 py-2 text-center text-sm font-bold text-ink" role="status">{note}</p> : null}

      {/* Clean single bottom CTA: "+ Tạo phòng" (host-only, opens packages modal if not subscribed) */}
      <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md bg-gradient-to-t from-[#faf5ec] via-[#faf5ec] to-transparent px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button
          type="button"
          className="h-12 w-full rounded-full shadow-md"
          onClick={() => setSheet(owner ? "create" : "packages")}
        >
          <Plus className="mr-1.5 h-5 w-5" aria-hidden />
          {text("Tạo phòng")}
        </Button>
      </div>

      {/* Create room sheet (active learning package holders only) */}
      {sheet === "create" && owner ? (
        <div className="fixed inset-0 z-40 grid place-items-end bg-ink/40 px-4 pb-[max(1.2rem,env(safe-area-inset-bottom))]" role="dialog" aria-modal="true" aria-label={text("Tạo phòng")}>
          <div className="mx-auto w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <Crown className="h-5 w-5 text-[#f0b429]" aria-hidden />
                {text("Tạo phòng mới")}
              </h2>
              <button type="button" onClick={() => setSheet(null)} aria-label={text("Đóng")} className="grid h-8 w-8 place-items-center rounded-full bg-[#f4f1ea] text-soft">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs font-bold text-soft">
              {text("Phòng chủ phòng tối đa {n} người, tự đặt chủ đề, duyệt người vào và kích người khỏi phòng.", { n: OWNER_ROOM_SIZE })}{" "}
              {text("Phòng không giới hạn thời gian khi chủ phòng còn trong phòng. Khi chủ phòng thoát, phòng đếm ngược 10 phút.")}
            </p>
            <form
              className="mt-4 space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                void createOwnerRoom();
              }}
            >
              <div>
                <label className="block text-sm font-extrabold" htmlFor="topic-draft">{text("Chủ đề phòng của bạn")}</label>
                <div className="relative mt-1.5">
                  <input
                    id="topic-draft"
                    value={draft}
                    maxLength={TOPIC_MAX}
                    onChange={(event) => { draftEdited.current = true; setDraft(event.target.value); }}
                    placeholder={text("Ví dụ: Luyện giao tiếp đi du lịch...")}
                    className="h-12 w-full rounded-2xl border border-line bg-[#fffbf5] pr-12 pl-3 text-sm"
                  />
                  {draft ? (
                    <button
                      type="button"
                      data-clear-topic
                      aria-label={text("Xóa chủ đề")}
                      onClick={() => { draftEdited.current = true; setDraft(""); document.getElementById("topic-draft")?.focus(); }}
                      className="absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-[#efe4d6] text-soft"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </div>
              <label className="flex items-center justify-between gap-3 rounded-2xl bg-[#fff8f3] px-3.5 py-3">
                <span className="flex items-center gap-2 text-sm font-extrabold">
                  <ShieldCheck className="h-4 w-4 text-cinnabar" aria-hidden />
                  <span>{text("Cần chủ phòng duyệt trước khi vào")}</span>
                </span>
                <input
                  type="checkbox"
                  checked={requireApproval}
                  onChange={(event) => setRequireApproval(event.target.checked)}
                  className="h-5 w-5 accent-cinnabar"
                />
              </label>
              <Button type="submit" disabled={busy} className="h-12 w-full rounded-full">
                {busy ? text("Đang tạo phòng...") : text("Tạo phòng ngay")}
              </Button>
            </form>
          </div>
        </div>
      ) : null}

      {/* Learning package sheet (shown ONLY when non-subscriber taps "+ Tạo phòng") */}
      {sheet === "packages" && !owner ? (
        <div className="fixed inset-0 z-40 grid place-items-end bg-ink/40 px-3 pb-[max(1rem,env(safe-area-inset-bottom))]" role="dialog" aria-modal="true" aria-label={text("Gói học")}>
          <div className="mx-auto max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-[#faf5ec] p-3 shadow-xl">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-sm font-extrabold text-ink">{text("Tạo phòng dành cho gói học")}</p>
              <button type="button" onClick={() => setSheet(null)} aria-label={text("Đóng")} className="grid h-8 w-8 place-items-center rounded-full bg-white text-soft shadow-xs">
                <X className="h-4 w-4" />
              </button>
            </div>
            <UnsubscribedPackageNote compact />
            <div className="mt-2">
              <PassOffer
                compact
                blurb={text("Tạo phòng tự ghi chủ đề (tối đa {n} người) và quyền chủ phòng đi theo đúng thời hạn gói học bạn chọn.", { n: OWNER_ROOM_SIZE }) + " " + text("Phòng không giới hạn thời gian khi chủ phòng còn trong phòng. Khi chủ phòng thoát, phòng đếm ngược 10 phút.")}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
