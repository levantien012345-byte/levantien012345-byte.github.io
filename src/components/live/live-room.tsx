"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Ban, Clock, Flag, Gift, Lightbulb, Mic, MicOff, Send, UserX, Volume2 } from "lucide-react";
import { useText } from "@/i18n/locale";
import { CHAT_TOPICS } from "@/lib/chat-script";
import { FLOWER_XU, MESSAGE_MAX, ROOM_MS } from "@/lib/live/config";
import { roomService } from "@/lib/live/client";
import { cleanText } from "@/lib/live/moderation";
import { faceFor, formatClock, isRoomOver, rememberParticipants, remainingMs, seatedCount, summaryPeople, type ChatMessage, type Participant } from "@/lib/live/logic";
import type { Gift as RoomGift, RoomService, RoomState } from "@/lib/live/service";
import { buy, loadPrices, purchasesAvailable } from "@/lib/live/store";
import { useStorePrices } from "@/lib/use-store-prices";
import { VoiceMesh } from "@/lib/live/voice";
import { listenMandarinV2 } from "@/lib/mic-v2";
import { marksFromTranscript, scoreFromMarks } from "@/lib/pronunciation";
import { stopSpeaking } from "@/lib/speech";
import { speakClip } from "@/lib/vocab-clip";
import { RoomAvatar } from "./room-avatar";
import { shouldAnimateRose, type Box } from "@/lib/live/rose";
import { RoseFlights, type RoseTrip } from "./rose-flights";
import { roomAvatar } from "@/lib/avatar-photo";
import { ExitButton } from "../exit-button";
import { useLearning } from "../providers";
import { GiftInbox } from "./gift-inbox";
import { RoomGate } from "./room-terms";
import { SessionSummary } from "./session-summary";
import { FriendButton } from "../chat-social";

const REPORT_REASONS = ["Chửi tục, xúc phạm", "Quấy rối", "Nội dung tình dục", "Lừa đảo, quảng cáo", "Khác"];

export function LiveRoom({ id }: { id: string }) {
  return (
    <RoomGate>
      <LiveRoomInner id={id} />
      <GiftInbox />
    </RoomGate>
  );
}

function LiveRoomInner({ id }: { id: string }) {
  const text = useText();
  const price = useStorePrices();
  const router = useRouter();
  const { progress } = useLearning();
  const [svc, setSvc] = useState<RoomService | null>(null);
  const [status, setStatus] = useState<"joining" | "in" | "full" | "banned" | "ended" | "missing" | "error" | "kicked" | "summary">("joining");
  const [room, setRoom] = useState<RoomState>({ meta: null, seats: {}, members: {}, banned: {} });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [gifts, setGifts] = useState<RoomGift[]>([]);
  const [draft, setDraft] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [blocked, setBlocked] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "person" | "report" | "leave" | "gift">(null);
  const [note, setNote] = useState("");
  const [micOn, setMicOn] = useState(false);
  const [voice, setVoice] = useState<Record<string, string>>({});
  const [hintAt, setHintAt] = useState(0);
  const [score, setScore] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [roses, setRoses] = useState<RoseTrip[]>([]);
  const [seen, setSeen] = useState<Record<string, Participant>>({});
  const mesh = useRef<VoiceMesh | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const seatRef = useRef<string | null>(null);
  // Avatar elements of the top row by participant id (the rose flies between their on-screen positions).
  const avatarRefs = useRef<Map<string, HTMLElement>>(new Map());
  const blockedRef = useRef<Set<string>>(new Set());
  // False once I leave on purpose, get kicked, or the room ends: then the seat is never re-taken automatically.
  const stayRef = useRef(true);
  const statusRef = useRef(status);
  const reseatRef = useRef<Promise<boolean> | null>(null);

  // Join, then watch the room.
  useEffect(() => {
    let alive = true;
    let stop: (() => void) | null = null;
    void (async () => {
      try {
        const service = await roomService();
        if (!alive) return;
        setSvc(service);
        if (await service.isBanned()) {
          setStatus("banned");
          return;
        }
        const blocks = await service.loadBlocks();
        setBlocked(blocks);
        blockedRef.current = blocks;
        const result = await service.joinRoom(id, { name: progress.name, face: faceFor(service.uid), photo: roomAvatar(faceFor(service.uid)) });
        if (!alive) return;
        if (!result.ok) {
          setStatus(result.reason);
          return;
        }
        seatRef.current = result.seat;
        stayRef.current = true;
        setStatus("in");
        // Roses sent before this moment (server clock) are history: they appear in the chat but do not fly again.
        const joinedAt = service.now() - 2000;
        // Everyone seen in the room during this session goes on the summary at the end (people who left early stay listed).
        stop = service.watchRoom(id, (state) => { setRoom(state); setSeen((current) => rememberParticipants(current, state.members)); }, (message) => setMessages((list) => (list.some((item) => item.id === message.id) ? list : [...list, message].slice(-150))), (gift) => {
          setGifts((list) => (list.some((item) => item.id === gift.id) ? list : [...list, gift].slice(-30)));
          if (!shouldAnimateRose(gift, joinedAt, service.now()) || blockedRef.current.has(gift.from)) return;
          setRoses((list) => (list.some((item) => item.id === gift.id) ? list : [...list, { id: gift.id, from: gift.from, to: gift.to }].slice(-12)));
        });
        const voiceMesh = new VoiceMesh(service, id, setVoice);
        for (const uid of blocks) voiceMesh.setPeerMuted(uid, true);
        voiceMesh.start();
        mesh.current = voiceMesh;
        void loadPrices();
      } catch {
        if (alive) setStatus("error");
      }
    })();
    return () => {
      alive = false;
      stop?.();
      mesh.current?.stop();
      mesh.current = null;
      stopSpeaking();
      stayRef.current = false;
      void roomService().then((service) => service.leaveRoom(id, seatRef.current)).catch(() => undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(svc ? svc.now() : Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [svc]);

  useEffect(() => {
    blockedRef.current = blocked;
  }, [blocked]);

  const memberIds = useMemo(() => Object.keys(room.members), [room.members]);
  const seated = seatedCount(room.seats);
  const meta = room.meta;
  const left = meta ? remainingMs(meta, now) : null;
  const timeUp = Boolean(meta && isRoomOver(meta, now));
  const me = svc?.uid ?? "";
  const iAmOwner = Boolean(meta && meta.kind === "owner" && meta.owner === me);

  // Voice connections follow the member list.
  useEffect(() => {
    if (status === "in") mesh.current?.sync(memberIds);
  }, [memberIds, status]);

  /**
   * Take my seat back if the server dropped it (connection lost while the payment sheet or the background
   * removed it through onDisconnect). Returns true when I am seated. Never re-joins after leaving/kick/end.
   */
  function reseat(): Promise<boolean> {
    if (!svc || !stayRef.current || statusRef.current !== "in") return Promise.resolve(false);
    if (room.banned[svc.uid]) return Promise.resolve(false);
    reseatRef.current ??= (async () => {
      try {
        const face = faceFor(svc.uid);
        const result = await svc.ensureSeated(id, seatRef.current, { name: progress.name, face, photo: roomAvatar(face) });
        if (!stayRef.current) {
          // Left while re-taking the seat: give it back.
          if (result.ok) void svc.leaveRoom(id, result.seat);
          return false;
        }
        if (result.ok) {
          seatRef.current = result.seat;
          return true;
        }
        if (result.reason === "banned" || result.reason === "ended" || result.reason === "missing") stayRef.current = false;
        return false;
      } catch {
        return false;
      } finally {
        reseatRef.current = null;
      }
    })();
    return reseatRef.current;
  }
  const reseatFn = useRef(reseat);
  useEffect(() => {
    statusRef.current = status;
    reseatFn.current = reseat;
  });

  // Reconnect or return to the app (after the StoreKit sheet / background): make sure I still have my seat.
  useEffect(() => {
    if (status !== "in" || !svc) return;
    let wasConnected: boolean | null = null;
    const stop = svc.watchConnected((connected) => {
      if (connected && wasConnected === false) void reseatFn.current();
      wasConnected = connected;
    });
    const onVisible = () => {
      if (document.visibilityState === "visible") void reseatFn.current();
    };
    const onFocus = () => void reseatFn.current();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pageshow", onFocus);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pageshow", onFocus);
    };
  }, [status, svc, id]);

  // My seat vanished from the room while I am still on the room screen: take it back.
  const seatLost = status === "in" && Boolean(svc && room.meta) && !Object.values(room.seats).includes(me);
  useEffect(() => {
    if (!seatLost) return;
    const timer = window.setTimeout(() => void reseatFn.current(), 400);
    return () => window.clearTimeout(timer);
  }, [seatLost, room.seats]);

  // Kicked by the owner: I am on the room's banned list.
  const kicked = status === "in" && Boolean(me && room.banned[me]);
  useEffect(() => {
    if (kicked) {
      stayRef.current = false;
      seatRef.current = null;
      mesh.current?.stop();
    }
  }, [kicked]);

  // 00:00: the room closes. Everyone leaves it automatically and sees the session summary.
  useEffect(() => {
    if (status !== "in" || !timeUp) return;
    const timer = window.setTimeout(() => {
      stayRef.current = false;
      const seat = seatRef.current;
      seatRef.current = null;
      mesh.current?.stop();
      mesh.current = null;
      setMicOn(false);
      setSheet(null);
      stopSpeaking();
      setStatus("summary");
      void roomService().then((service) => service.leaveRoom(id, seat)).catch(() => undefined);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [status, timeUp, id]);

  // Start the 10-minute clock as soon as someone is in the room.
  useEffect(() => {
    if (status === "in" && svc && meta && meta.status === "waiting") void svc.maybeStart(id, meta, seated);
  }, [status, svc, meta, seated, id]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(""), 3500);
    return () => window.clearTimeout(timer);
  }, [note]);

  const topic = CHAT_TOPICS.find((item) => item.id === meta?.topic) ?? CHAT_TOPICS[Math.abs(hashCode(id)) % CHAT_TOPICS.length];
  const hint = topic.hints[hintAt % topic.hints.length];

  const shown = kicked ? "kicked" : status;
  if (shown === "summary" && svc) {
    return <SessionSummary svc={svc} title={meta?.title || text({ vi: topic.vi, th: topic.th })} people={summaryPeople(seen, svc.uid, blocked)} onDone={() => router.push("/tro-chuyen/chu-de/")} />;
  }
  if (shown !== "in") {
    const messagesFor: Record<string, string> = {
      joining: "Đang vào phòng...",
      full: "Phòng đã đủ người.",
      banned: "Bạn không vào được phòng này.",
      ended: "Phòng đã hết giờ.",
      missing: "Không thấy phòng này.",
      error: "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại nhé.",
      summary: "Phòng đã hết giờ.",
      kicked: "Chủ phòng đã mời bạn ra khỏi phòng.",
    };
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-[#fff8f3] px-6 text-center">
        <p className="font-extrabold" role="status">{text(messagesFor[shown])}</p>
        {shown !== "joining" ? <button type="button" className="h-12 rounded-full bg-cinnabar px-6 font-extrabold text-white" onClick={() => router.push("/tro-chuyen/")}>{text("Về sảnh")}</button> : null}
      </div>
    );
  }

  const people = Object.entries(room.seats)
    .sort(([a], [b]) => Number(a.slice(1)) - Number(b.slice(1)))
    .map(([seatId, uid]) => ({ seatId, uid, member: room.members[uid] }));
  const pickedPerson = people.find((person) => person.uid === picked);

  async function send() {
    if (!svc || !draft.trim()) return;
    const { masked } = cleanText(draft);
    const value = draft.slice(0, MESSAGE_MAX);
    setDraft("");
    try {
      await svc.sendMessage(id, progress.name, value);
      if (masked) setNote(text("Một số từ đã bị che theo quy định phòng."));
    } catch {
      setNote(text("Chưa gửi được tin nhắn."));
    }
  }

  async function toggleMic() {
    if (!mesh.current || !svc) return;
    const on = await mesh.current.setMic(!micOn);
    setMicOn(on);
    void svc.setMic(id, on);
    if (!on && !micOn) setNote(text("Chưa mở được micro. Bạn vẫn nhắn tin được."));
  }

  async function practice() {
    setListening(true);
    setScore(null);
    const resume = (await mesh.current?.pauseMic()) ?? false;
    try {
      const heard = await listenMandarinV2();
      if (heard.ok && heard.alternatives.length) setScore(scoreFromMarks(marksFromTranscript(hint.hanzi, heard.alternatives.join(" "))));
      else setNote(text("Chưa nghe rõ. Bạn nói lại nhé."));
    } catch {
      setNote(text("Chưa nghe rõ. Bạn nói lại nhé."));
    } finally {
      setListening(false);
      if (resume && mesh.current) setMicOn(await mesh.current.setMic(true));
    }
  }

  async function extend() {
    if (!svc || busy) return;
    if (!purchasesAvailable()) {
      setNote(text("Chỉ mua được trong app trên điện thoại."));
      return;
    }
    setBusy(true);
    const result = await buy("extend");
    if (result.ok) {
      try {
        // The payment sheet may have dropped my seat; the +10 rule only lets seated members extend.
        if (!(await reseat())) throw new Error("not-seated");
        try {
          await svc.extendRoom(id);
        } catch {
          if (!(await reseat())) throw new Error("not-seated");
          await svc.extendRoom(id);
        }
        setNote(text("Cả phòng được thêm 10 phút."));
      } catch {
        setNote(text("Đã mua nhưng chưa cộng được giờ. Bạn thử lại nhé."));
      }
    } else if (result.reason !== "cancelled") setNote(text("Chưa mua được. Bạn thử lại sau nhé."));
    setBusy(false);
  }

  async function sendFlower(to: string) {
    if (!svc || busy) return;
    if (!purchasesAvailable()) {
      setNote(text("Chỉ mua được trong app trên điện thoại."));
      return;
    }
    setBusy(true);
    const result = await buy("flower");
    if (result.ok) {
      try {
        // Same as +10 phút: take my seat back first if the payment sheet dropped it.
        if (!(await reseat())) throw new Error("not-seated");
        try {
          await svc.sendGift(id, to, progress.name, room.members[to]?.name ?? "");
        } catch {
          if (!(await reseat())) throw new Error("not-seated");
          await svc.sendGift(id, to, progress.name, room.members[to]?.name ?? "");
        }
        setNote(text("Đã tặng một bông hoa."));
      } catch {
        setNote(text("Đã mua nhưng chưa gửi được hoa. Bạn thử lại nhé."));
      }
    } else if (result.reason !== "cancelled") setNote(text("Chưa mua được. Bạn thử lại sau nhé."));
    setBusy(false);
    setSheet(null);
  }

  const visibleMessages = messages.filter((message) => !blocked.has(message.uid));
  const giftLines = gifts.slice(-3).map((gift) => ({
    ...gift,
    fromName: gift.from === me ? text("Bạn") : room.members[gift.from]?.name ?? gift.fromName?.slice(0, 20) ?? "…",
    toName: gift.to === me ? text("bạn") : room.members[gift.to]?.name ?? gift.toName?.slice(0, 20) ?? "…",
  }));
  const rectOf = (uid: string): Box | null => {
    const el = avatarRefs.current.get(uid);
    if (!el || !el.isConnected) return null;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return null;
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  };
  const cols = (meta?.cap ?? 4) > 4 ? "grid-cols-5" : "grid-cols-4";

  return (
    <div className="flex h-[100dvh] flex-col bg-[#fff8f3] px-4 pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-between gap-2">
        <ExitButton icon="close" onClick={() => setSheet("leave")} />
        <div className="min-w-0 text-center">
          <p className="truncate text-sm font-extrabold">{meta?.title || text({ vi: topic.vi, th: topic.th })}</p>
          <p className="text-xs font-bold text-soft">{text("Người thật · {n}/{cap} người", { n: seated, cap: meta?.cap ?? 4 })}</p>
        </div>
        <span className={`flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-extrabold ${left != null && left < 60_000 ? "bg-cinnabar text-white" : "bg-white shadow-sm"}`} aria-label={text("Thời gian còn lại")}>
          <Clock className="h-4 w-4" aria-hidden />
          {formatClock(left ?? ROOM_MS)}
        </span>
      </div>

      <ul className={`mt-3 grid ${cols} gap-2`}>
        {people.map(({ seatId, uid, member }) => {
          const mine = uid === me;
           const connected = mine || voice[uid] === "connected";
          return (
            <li key={seatId} data-participant-id={uid}>
              <button type="button" disabled={mine} className="flex w-full flex-col items-center rounded-2xl text-center" onClick={() => { setPicked(uid); setSheet("person"); }}>
                <span ref={(node) => { if (node) avatarRefs.current.set(uid, node); else avatarRefs.current.delete(uid); }} data-avatar-of={uid} className="inline-grid">
                  <RoomAvatar uid={uid} face={member?.face} photo={member?.photo} size={(meta?.cap ?? 4) > 4 ? 44 : 56} crown={meta?.owner === uid} label={member?.name} />
                </span>
                <span className="mt-1 max-w-full truncate text-[11px] font-extrabold">{mine ? text("Bạn") : blocked.has(uid) ? text("Đã chặn") : member?.name ?? "…"}</span>
                <span className="text-[10px] font-bold text-soft" aria-hidden>{member?.mic ? (connected ? "🎙️" : "…") : ""}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <section className="card mt-3 px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-[#7c5cbf]">{text("Gợi ý câu nói")}</p>
          <button type="button" className="text-xs font-extrabold text-cinnabar" onClick={() => { setHintAt((value) => value + 1); setScore(null); }}>{text("Câu khác")}</button>
        </div>
        <p className="hanzi mt-1 text-lg leading-7">{hint.hanzi}</p>
        <p className="text-xs font-bold text-jade">{hint.pinyin}</p>
        <p className="text-xs text-soft">{text({ vi: hint.vi, th: hint.th })}</p>
        <div className="mt-1 flex items-center gap-3">
          <button type="button" className="flex items-center gap-1 text-xs font-extrabold" onClick={() => speakClip(hint.hanzi)}><Volume2 className="h-4 w-4" aria-hidden />{text("Nghe câu này")}</button>
          <button type="button" disabled={listening} className="flex items-center gap-1 text-xs font-extrabold text-cinnabar disabled:opacity-50" onClick={() => void practice()}><Lightbulb className="h-4 w-4" aria-hidden />{listening ? text("Đang nghe...") : text("Chấm phát âm")}</button>
          {score != null ? <span className="text-xs font-extrabold text-jade">{text("Điểm phát âm: {n}", { n: score })}</span> : null}
        </div>
      </section>

      <div ref={listRef} className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto rounded-3xl bg-white/70 p-3" aria-live="polite">
        {visibleMessages.length === 0 ? <p className="text-center text-sm font-bold text-soft">{text("Chào mọi người bằng tiếng Trung nhé! 你好！")}</p> : null}
        {visibleMessages.map((message) => (
          <div key={message.id} className={`flex ${message.uid === me ? "justify-end" : "justify-start"}`}>
            <button
              type="button"
              className={`max-w-[80%] rounded-2xl px-3 py-2 text-left text-sm ${message.uid === me ? "bg-[#3b82f6] text-white" : "bg-[#f1ede7]"}`}
              onClick={() => { if (message.uid !== me) { setPicked(message.uid); setSheet("person"); } }}
            >
              {message.uid !== me ? <span className="block text-[11px] font-extrabold opacity-70">{message.name}</span> : null}
              <span className="whitespace-pre-wrap break-words">{message.text}</span>
            </button>
          </div>
        ))}
        {giftLines.map((gift) => (
          <p key={gift.id} className="text-center text-xs font-extrabold text-[#d9468f]">{text("{from} vừa tặng hoa hồng cho {to} 🌹", { from: gift.fromName, to: gift.toName })}</p>
        ))}
      </div>

      <form className="mt-2 flex items-center gap-2" onSubmit={(event) => { event.preventDefault(); void send(); }}>
        <input value={draft} maxLength={MESSAGE_MAX} disabled={timeUp} onChange={(event) => setDraft(event.target.value)} placeholder={text("Nhắn tin...")} aria-label={text("Nhắn tin")} className="h-12 min-w-0 flex-1 rounded-full border border-line bg-white px-4" />
        <button type="submit" disabled={!draft.trim() || timeUp} className="grid h-12 w-12 place-items-center rounded-full bg-[#3b82f6] text-white disabled:opacity-40" aria-label={text("Gửi")}><Send className="h-5 w-5" /></button>
      </form>

      <div className="mt-2 flex items-center justify-between gap-2">
        <Round label={text("Tặng hoa")} onClick={() => { setPicked(null); setSheet("gift"); }}><Gift className="h-5 w-5" /></Round>
        {VoiceMesh.supported() ? (
          <button type="button" disabled={timeUp} className={`flex h-14 flex-1 items-center justify-center gap-2 rounded-full font-extrabold shadow-md disabled:opacity-50 ${micOn ? "bg-cinnabar text-white" : "bg-white"}`} onClick={() => void toggleMic()}>
            {micOn ? <Mic className="h-6 w-6" /> : <MicOff className="h-6 w-6" />}
            {micOn ? text("Đang mở mic") : text("Bật mic để nói")}
          </button>
        ) : <p className="flex-1 text-center text-xs font-bold text-soft">{text("Máy này chưa hỗ trợ nói bằng giọng. Bạn nhắn tin nhé.")}</p>}
        <button type="button" disabled={busy} className="h-12 rounded-full bg-white px-3 text-xs font-extrabold shadow-sm disabled:opacity-50" onClick={() => void extend()}>{text("+10 phút · {price}", { price: price("extend") })}</button>
      </div>
      {note ? <p className="fixed inset-x-4 bottom-28 z-30 mx-auto max-w-sm rounded-2xl bg-ink px-4 py-3 text-center text-sm font-bold text-white" role="status">{note}</p> : null}

      <RoseFlights trips={roses} rectOf={rectOf} onDone={(rid) => setRoses((list) => list.filter((item) => item.id !== rid))} />

      {sheet === "leave" ? (
        <Sheet title={text("Xác nhận thoát ra?")} onClose={() => setSheet(null)}>
          <button type="button" className="h-12 w-full rounded-full bg-[#3b82f6] font-extrabold text-white" onClick={() => setSheet(null)}>{text("Tiếp tục trò chuyện")}</button>
          <button type="button" className="mt-2 h-12 w-full rounded-full font-extrabold text-soft" onClick={() => router.push("/tro-chuyen/")}>{text("Thoát")}</button>
        </Sheet>
      ) : null}

      {sheet === "gift" ? (
        <Sheet title={text("Tặng hoa · {price}", { price: price("flower") })} onClose={() => setSheet(null)}>
          <p className="text-sm text-soft">{text("Người nhận được {n} xu để mở phòng chủ đề.", { n: FLOWER_XU })}</p>
          <div className="mt-3 grid gap-2">
            {people.filter((person) => person.uid !== me && !blocked.has(person.uid)).map((person) => (
              <button key={person.uid} type="button" disabled={busy} className="h-12 rounded-full bg-[#ffe4f1] font-extrabold disabled:opacity-50" onClick={() => void sendFlower(person.uid)}>🌹 {person.member?.name ?? "…"}</button>
            ))}
            {people.length < 2 ? <p className="text-sm font-bold text-soft">{text("Chưa có ai khác trong phòng.")}</p> : null}
          </div>
        </Sheet>
      ) : null}

      {sheet === "person" && pickedPerson ? (
        <Sheet title={pickedPerson.member?.name ?? "…"} onClose={() => setSheet(null)}>
          <div className="grid gap-2">
            <SheetButton onClick={() => void sendFlower(pickedPerson.uid)}><Gift className="h-5 w-5" />{text("Tặng hoa · {price}", { price: price("flower") })}</SheetButton>
            {blocked.has(pickedPerson.uid) ? null : <FriendButton uid={pickedPerson.uid} name={pickedPerson.member?.name ?? "…"} onNote={setNote} />}
            <SheetButton onClick={() => setSheet("report")}><Flag className="h-5 w-5" />{text("Báo cáo")}</SheetButton>
            <SheetButton onClick={async () => {
              if (!svc) return;
              const next = new Set(blocked);
              next.add(pickedPerson.uid);
              setBlocked(next);
              mesh.current?.setPeerMuted(pickedPerson.uid, true);
              await svc.block(pickedPerson.uid, id, pickedPerson.member?.name ?? "").catch(() => undefined);
              setSheet(null);
              setNote(text("Đã chặn. Bạn sẽ không thấy tin nhắn và không nghe giọng người này nữa."));
            }}><Ban className="h-5 w-5" />{blocked.has(pickedPerson.uid) ? text("Đã chặn") : text("Chặn người này")}</SheetButton>
            {iAmOwner ? (
              <SheetButton onClick={async () => {
                if (!svc) return;
                await svc.kick(id, pickedPerson.uid, pickedPerson.seatId).catch(() => setNote(text("Chưa mời ra được.")));
                setSheet(null);
              }}><UserX className="h-5 w-5" />{text("Mời ra khỏi phòng")}</SheetButton>
            ) : null}
          </div>
        </Sheet>
      ) : null}

      {sheet === "report" && pickedPerson ? (
        <Sheet title={text("Báo cáo {name}", { name: pickedPerson.member?.name ?? "…" })} onClose={() => setSheet(null)}>
          <div className="grid gap-2">
            {REPORT_REASONS.map((reason) => (
              <SheetButton key={reason} onClick={async () => {
                if (!svc) return;
                const recent = messages.filter((message) => message.uid === pickedPerson.uid).slice(-5).map((message) => message.text).join(" | ");
                await svc.report(id, pickedPerson.uid, reason, pickedPerson.member?.name ?? "", recent).catch(() => undefined);
                setSheet(null);
                setNote(text("Cảm ơn bạn. Chúng tôi sẽ xem báo cáo trong vòng 24 giờ."));
              }}>{text(reason)}</SheetButton>
            ))}
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}

function hashCode(value: string) {
  let hash = 0;
  for (const ch of value) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return hash;
}

function Round({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white shadow-sm" aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}

function SheetButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#f4f1ea] font-extrabold" onClick={onClick}>
      {children}
    </button>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose?: () => void; children: ReactNode }) {
  const text = useText();
  return (
    <div className="fixed inset-0 z-40 grid place-items-end bg-ink/40 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="mx-auto w-full max-w-sm rounded-3xl bg-white p-5 text-center">
        <h2 className="text-lg font-extrabold">{title}</h2>
        <div className="mt-3">{children}</div>
        {onClose ? <button type="button" className="mt-2 h-11 w-full font-extrabold text-soft" onClick={onClose}>{text("Đóng")}</button> : null}
      </div>
    </div>
  );
}
