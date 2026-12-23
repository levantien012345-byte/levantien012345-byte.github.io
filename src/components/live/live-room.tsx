"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Ban, Check, Clock, Flag, Gift, Headphones, Mic, MicOff, PlusCircle, Send, ShieldCheck, UserPlus, UserX, Volume2, X } from "lucide-react";
import { useText } from "@/i18n/locale";
import { CHAT_TOPICS } from "@/lib/chat-script";
import { MESSAGE_MAX, ROOM_MS } from "@/lib/live/config";
import { roomService, socialService } from "@/lib/live/client";
import { cleanText } from "@/lib/live/moderation";
import {
  GIFT_CATALOG,
  canExpandRandomRoom,
  faceFor,
  formatClock,
  giftSpecFor,
  isOwnerUnlimited,
  isRoomOver,
  ownerLeftUnlimited,
  rememberParticipants,
  remainingMs,
  seatedCount,
  summaryPeople,
  type ChatMessage,
  type GiftKind,
  type Listener,
  type Member,
  type Participant,
} from "@/lib/live/logic";
import type { Profile, RoomService, RoomState } from "@/lib/live/service";
import type { Person } from "@/lib/live/social-logic";
import { buy, confirmSimulatedPurchase, loadPrices, purchasesAvailable, simulatedCheckoutAvailable } from "@/lib/live/store";
import type { BuyResult, RoomIapKey } from "@/lib/live/store";
import { useStorePrices } from "@/lib/use-store-prices";
import { VoiceMesh, type VoiceHealth } from "@/lib/live/voice";
import { stopSpeaking } from "@/lib/speech";
import { RoomAvatar } from "./room-avatar";
import { shouldAnimateGift, type Box } from "@/lib/live/rose";
import { RoseFlights, type RoseTrip } from "./rose-flights";
import { AvatarGiftFx } from "./avatar-gift-fx";
import { roomAvatar } from "@/lib/avatar-photo";
import { ExitButton } from "../exit-button";
import { useLearning } from "../providers";
import { GiftInbox } from "./gift-inbox";
import { RoomGate } from "./room-terms";
import { SessionSummary } from "./session-summary";
import { FriendButton } from "../chat-social";
import { StudyRankPill, VipPill } from "../rank-badges";
import { studyLevelOf } from "@/lib/rank";
import { studyMinutesTotal } from "@/lib/learn";
import { useDiamonds } from "@/lib/diamonds";
import { useProfilePrivacy } from "@/lib/profile-privacy";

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
  const diamonds = useDiamonds();
  const privacy = useProfilePrivacy();
  const studyLevel = studyLevelOf(progress);
  const totalMinutes = studyMinutesTotal(progress);

  const [svc, setSvc] = useState<RoomService | null>(null);
  const [status, setStatus] = useState<"joining" | "waiting-approval" | "rejected" | "in" | "full" | "banned" | "ended" | "missing" | "error" | "kicked" | "summary">("joining");
  const [role, setRole] = useState<"speaker" | "listener">("speaker");
  const [room, setRoom] = useState<RoomState>({ meta: null, seats: {}, members: {}, listeners: {}, banned: {}, kicked: {}, joinRequests: {}, approved: {} });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [blocked, setBlocked] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<string | null>(null);
  const [pickedProfile, setPickedProfile] = useState<Person | null>(null);
  const [pickedPhotos, setPickedPhotos] = useState<string[]>([]);
  const [pickedLoading, setPickedLoading] = useState(false);
  const [sheet, setSheet] = useState<null | "person" | "report" | "leave" | "gift" | "listeners">(null);
  const [selectedGift, setSelectedGift] = useState<GiftKind>("rose");
  const [note, setNote] = useState("");
  const [micOn, setMicOn] = useState(false);
  const [voice, setVoice] = useState<Record<string, string>>({});
  const [voiceHealth, setVoiceHealth] = useState<VoiceHealth>({ playbackBlocked: false, networkBlocked: false });
  const [checkout, setCheckout] = useState<PendingCheckout | null>(null);
  const [paying, setPaying] = useState(false);
  const [bursts, setBursts] = useState<GiftBurst[]>([]);
  // v24: on-avatar bomb / egg effects clear themselves after ~3 s (the centre overlay clears its own).
  useEffect(() => {
    const pending = bursts.filter((item) => item.onAvatar);
    if (pending.length === 0) return;
    const timers = pending.map((item) => window.setTimeout(() => setBursts((list) => list.filter((b) => b.id !== item.id)), item.kind === "egg" ? 3100 : 3000));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [bursts]);
  const [busy, setBusy] = useState(false);
  const [roses, setRoses] = useState<RoseTrip[]>([]);
  const [seen, setSeen] = useState<Record<string, Participant>>({});
  const mesh = useRef<VoiceMesh | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const seatRef = useRef<string | null>(null);
  const roleRef = useRef<"speaker" | "listener">("speaker");
  const avatarRefs = useRef<Map<string, HTMLElement>>(new Map());
  const blockedRef = useRef<Set<string>>(new Set());
  const stayRef = useRef(true);
  const statusRef = useRef(status);
  const reseatRef = useRef<Promise<boolean> | null>(null);

  function myRoomProfile(uid: string): Profile {
    const face = faceFor(uid);
    return {
      name: progress.name,
      face,
      photo: roomAvatar(face),
      level: studyLevel,
      studyMin: totalMinutes,
      vip: diamonds.vip,
      hideLevel: privacy.hideLevel,
      hideStudy: privacy.hideStudy,
    };
  }

  // Join (speaker if seat open, otherwise audience listener; or wait for host approval when required), then watch the room.
  useEffect(() => {
    let alive = true;
    let stop: (() => void) | null = null;
    let stopDecision: (() => void) | null = null;
    let requested = false;

    async function enterRoom(service: RoomService, blocks: Set<string>): Promise<void> {
      const profile = myRoomProfile(service.uid);
      const result = await service.joinRoom(id, profile);
      if (!alive) return;
      if (result.ok) {
        seatRef.current = result.seat;
        roleRef.current = "speaker";
        setRole("speaker");
      } else if (result.reason === "need-approval") {
        requested = true;
        await service.requestJoin(id, profile);
        if (!alive) return;
        setStatus("waiting-approval");
        stopDecision = service.watchJoinDecision(id, (decision) => {
          stopDecision?.();
          stopDecision = null;
          requested = false;
          if (!alive) return;
          if (decision === "approved") {
            setStatus("joining");
            void enterRoom(service, blocks);
          } else {
            setStatus("rejected");
          }
        });
        return;
      } else if (result.reason === "full") {
        const listenResult = await service.joinAsListener(id, profile);
        if (!alive) return;
        if (!listenResult.ok) {
          setStatus(listenResult.reason);
          return;
        }
        seatRef.current = null;
        roleRef.current = "listener";
        setRole("listener");
      } else {
        setStatus(result.reason);
        return;
      }
      stayRef.current = true;
      setStatus("in");
      const joinedAt = service.now() - 2000;
      stop = service.watchRoom(
        id,
        (state) => {
          setRoom(state);
          setSeen((current) => rememberParticipants(current, state.members));
        },
        (message) => setMessages((list) => (list.some((item) => item.id === message.id) ? list : [...list, message].slice(-150))),
        (gift) => {
          if (!shouldAnimateGift(gift, joinedAt, service.now()) || blockedRef.current.has(gift.from)) return;
          const kind: GiftKind = gift.type === "bomb" || gift.type === "egg" ? gift.type : "rose";
          // v24: bomb / egg explode right on the recipient's seat avatar when they are seated.
          const onAvatar = kind !== "rose" && avatarRefs.current.has(gift.to);
          setRoses((list) => (list.some((item) => item.id === gift.id) ? list : [...list, { id: gift.id, from: gift.from, to: gift.to, type: kind }].slice(-12)));
          const toLabel = gift.to === service.uid ? "" : (gift.toName ?? "").slice(0, 20);
          setBursts((list) => (list.some((item) => item.id === gift.id) ? list : [...list, { id: gift.id, kind, toName: toLabel, toMe: gift.to === service.uid, to: gift.to, onAvatar }].slice(-4)));
        },
      );
      const voiceMesh = new VoiceMesh(service, id, setVoice, setVoiceHealth);
      for (const uid of blocks) voiceMesh.setPeerMuted(uid, true);
      voiceMesh.start();
      mesh.current = voiceMesh;
      void loadPrices();
    }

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
        await enterRoom(service, blocks);
      } catch {
        if (alive) setStatus("error");
      }
    })();
    return () => {
      alive = false;
      stop?.();
      stopDecision?.();
      mesh.current?.stop();
      mesh.current = null;
      stopSpeaking();
      stayRef.current = false;
      void roomService().then(async (service) => {
        if (requested) await service.cancelJoinRequest(id);
        await service.leaveRoom(id, seatRef.current);
      }).catch(() => undefined);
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

  const speakerIds = useMemo(() => Object.keys(room.members), [room.members]);
  const listenerIds = useMemo(() => Object.keys(room.listeners).filter((uid) => !room.members[uid]), [room.listeners, room.members]);
  const voiceIds = useMemo(() => {
    // Speakers connect with speakers + listeners (so listeners hear speakers); listeners connect with speakers.
    if (role === "listener") return speakerIds;
    return [...new Set([...speakerIds, ...listenerIds])];
  }, [role, speakerIds, listenerIds]);

  const seated = seatedCount(room.seats);
  const meta = room.meta;
  const left = meta ? remainingMs(meta, now) : null;
  // v46: a paid host's room has no time limit while the host is inside; the 10-minute countdown starts when the host leaves.
  const unlimited = isOwnerUnlimited(meta);
  const ownerLeftCounting = Boolean(meta && meta.kind === "owner" && meta.startAt > 0);
  const timeUp = Boolean(meta && isRoomOver(meta, now));
  const me = svc?.uid ?? "";
  const iAmOwner = Boolean(meta && meta.kind === "owner" && meta.owner === me);

  // Voice connections follow speaker/listener topology.
  useEffect(() => {
    if (status === "in") mesh.current?.sync(voiceIds);
  }, [voiceIds, status]);

  function reseat(): Promise<boolean> {
    if (!svc || !stayRef.current || statusRef.current !== "in") return Promise.resolve(false);
    if (room.banned[svc.uid]) return Promise.resolve(false);
    if (roleRef.current === "listener") {
      return svc.joinAsListener(id, myRoomProfile(svc.uid)).then((r) => r.ok).catch(() => false);
    }
    reseatRef.current ??= (async () => {
      try {
        const result = await svc.ensureSeated(id, seatRef.current, myRoomProfile(svc.uid));
        if (!stayRef.current) {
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
    roleRef.current = role;
    reseatFn.current = reseat;
  });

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

  // If my speaker seat vanished while I am seated, take it back.
  const seatLost = status === "in" && role === "speaker" && Boolean(svc && room.meta) && !Object.values(room.seats).includes(me);
  useEffect(() => {
    if (!seatLost) return;
    const timer = window.setTimeout(() => void reseatFn.current(), 400);
    return () => window.clearTimeout(timer);
  }, [seatLost, room.seats]);

  const kicked = status === "in" && Boolean(me && (room.banned[me] || room.kicked[me]));
  useEffect(() => {
    if (kicked) {
      stayRef.current = false;
      seatRef.current = null;
      mesh.current?.stop();
    }
  }, [kicked]);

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

  useEffect(() => {
    if (status === "in" && role === "speaker" && svc && meta && meta.status === "waiting") void svc.maybeStart(id, meta, seated);
  }, [status, role, svc, meta, seated, id]);

  // v46 fallback: unlimited owner room whose host is gone (closed the app / lost network without the server noticing)
  // -> a remaining person starts the 10-minute countdown. Waits a moment so a host who is only reconnecting is not cut off.
  const hostGone = unlimited && ownerLeftUnlimited(meta, room.members, room.listeners, room.seats);
  useEffect(() => {
    if (status !== "in" || !svc || !hostGone) return;
    const timer = window.setTimeout(() => void svc.startOwnerCountdown(id), 2500);
    return () => window.clearTimeout(timer);
  }, [status, svc, hostGone, id]);

  // v46: once the host has left, keep the lobby hint (startAt) in step so the lobby shows the countdown.
  const lobbyStart = meta?.startAt ?? 0;
  useEffect(() => {
    if (status !== "in" || !svc || !ownerLeftCounting || !lobbyStart) return;
    void svc.syncLobby(id);
  }, [status, svc, ownerLeftCounting, lobbyStart, id]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(""), 3500);
    return () => window.clearTimeout(timer);
  }, [note]);

  // Load full profile + Khoảnh khắc photos whenever a participant is tapped.
  useEffect(() => {
    if (sheet !== "person" || !picked) return;
    let alive = true;
    setPickedLoading(true);
    setPickedProfile(null);
    setPickedPhotos([]);
    void socialService().then(async (social) => {
      const [person, photos] = await Promise.all([
        social.person(picked).catch(() => null),
        social.userPhotos(picked, 6).catch(() => []),
      ]);
      if (!alive) return;
      setPickedProfile(person);
      setPickedPhotos(photos);
      setPickedLoading(false);
    }).catch(() => {
      if (alive) setPickedLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [sheet, picked]);

  const topic = CHAT_TOPICS.find((item) => item.id === meta?.topic) ?? CHAT_TOPICS[Math.abs(hashCode(id)) % CHAT_TOPICS.length];

  const shown = kicked ? "kicked" : status;
  if (shown === "summary" && svc) {
    return <SessionSummary svc={svc} title={meta?.title || text({ vi: topic.vi, th: topic.th })} people={summaryPeople(seen, svc.uid, blocked)} onDone={() => router.push("/tro-chuyen/chu-de/")} />;
  }
  if (shown !== "in") {
    const messagesFor: Record<string, string> = {
      joining: "Đang vào phòng...",
      "waiting-approval": "Đang chờ chủ phòng duyệt...",
      rejected: "Chủ phòng chưa duyệt yêu cầu vào phòng lần này.",
      full: "Phòng đã đủ người.",
      banned: "Bạn không vào được phòng này.",
      ended: "Phòng đã hết giờ.",
      missing: "Không thấy phòng này.",
      error: "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại nhé.",
      summary: "Phòng đã hết giờ.",
      kicked: "Bạn đã được chủ phòng mời ra khỏi phòng.",
    };
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#fff8f3] px-6 text-center">
        {shown === "waiting-approval" ? (
          <div className="mb-3 grid h-14 w-14 animate-pulse place-items-center rounded-full bg-[#fff1cc] text-[#c98412]">
            <ShieldCheck className="h-7 w-7" aria-hidden />
          </div>
        ) : null}
        <p className="text-lg font-extrabold">{text(messagesFor[shown])}</p>
        {shown === "waiting-approval" ? (
          <p className="mt-1.5 max-w-xs text-sm text-soft">{text("Chủ phòng sẽ thấy yêu cầu của bạn ngay. Bạn sẽ tự động vào phòng khi được cho phép.")}</p>
        ) : null}
        {shown !== "joining" ? (
          <button
            type="button"
            className="mt-5 h-12 rounded-full bg-cinnabar px-6 font-extrabold text-white"
            onClick={() => {
              if (shown === "waiting-approval" && svc) void svc.cancelJoinRequest(id);
              router.push("/tro-chuyen/chu-de/");
            }}
          >
            {shown === "waiting-approval" ? text("Hủy yêu cầu") : text("Quay lại")}
          </button>
        ) : null}
      </div>
    );
  }

  // Everyone else in the room (speakers + listeners) for gifting or viewing.
  const allOthers: [string, Member | Listener][] = [
    ...Object.entries(room.members).filter(([uid]) => uid !== me && !blocked.has(uid)),
    ...Object.entries(room.listeners).filter(([uid]) => uid !== me && !room.members[uid] && !blocked.has(uid)),
  ];

  const pickedRecord: (Member | Listener) | null = picked ? (room.members[picked] ?? room.listeners[picked] ?? null) : null;
  const pickedSeat: string | null = picked && room.members[picked] ? room.members[picked].seat : null;

  async function send() {
    if (!svc || !draft.trim()) return;
    const { masked } = cleanText(draft.trim());
    const sent = draft;
    setDraft("");
    try {
      await svc.sendMessage(id, progress.name, sent);
      if (masked) setNote(text("Một số từ đã bị che theo quy định phòng."));
    } catch {
      setNote(text("Chưa gửi được tin nhắn."));
    }
  }

  async function toggleMic() {
    if (!mesh.current || !svc || role !== "speaker") return;
    void mesh.current.unlockPlayback();
    const on = await mesh.current.setMic(!micOn);
    setMicOn(on);
    void svc.setMic(id, on);
    if (!on && !micOn) setNote(text("Chưa mở được micro. Bạn vẫn nhắn tin được."));
  }

  async function joinSeat() {
    if (!svc || busy || role === "speaker") return;
    setBusy(true);
    try {
      const result = await svc.takeSeatFromListener(id, myRoomProfile(svc.uid), blocked);
      if (result.ok) {
        seatRef.current = result.seat;
        roleRef.current = "speaker";
        setRole("speaker");
        setNote(text("Bạn đã lên ghế nói. Bấm nút micro để bật tiếng nhé."));
      } else {
        setNote(text("Ghế vừa có người ngồi rồi."));
      }
    } catch {
      setNote(text("Chưa lên ghế được. Bạn thử lại nhé."));
    }
    setBusy(false);
  }

  /** Web preview: ask in the simulated payment sheet first; native app: real store purchase. */
  async function purchase(key: RoomIapKey, pending: PendingCheckout, simulated: boolean): Promise<BuyResult | null> {
    if (simulated) return confirmSimulatedPurchase(key);
    if (!purchasesAvailable()) {
      if (simulatedCheckoutAvailable()) {
        setCheckout(pending);
        return null;
      }
      setNote(text("Chỉ mua được trong app trên điện thoại."));
      return null;
    }
    return buy(key);
  }

  async function expandAndJoinSeat(simulated = false) {
    if (!svc || busy || !canExpandRandomRoom(meta, seated)) return;
    setBusy(true);
    const result = await purchase("extend", { action: "expand" }, simulated);
    if (!result) {
      setBusy(false);
      return;
    }
    if (result.ok) {
      try {
        const expanded = await svc.expandRandomRoom(id);
        if (!expanded) {
          setNote(text("Phòng đã được mở rộng trước đó."));
        }
        const seatedRes = await svc.takeSeatFromListener(id, myRoomProfile(svc.uid), blocked);
        if (seatedRes.ok) {
          seatRef.current = seatedRes.seat;
          roleRef.current = "speaker";
          setRole("speaker");
          setNote(text("Đã mở rộng thêm ghế! Bạn đã lên ghế nói."));
        } else {
          setNote(text("Đã mở rộng ghế nhưng ghế vừa đầy."));
        }
      } catch {
        setNote(text("Chưa mở rộng được ghế. Bạn thử lại nhé."));
      }
    } else if (result.reason !== "cancelled") {
      setNote(text("Chưa mua được. Bạn thử lại sau nhé."));
    }
    setBusy(false);
  }

  async function stepDown() {
    if (!svc || busy || role !== "speaker") return;
    setBusy(true);
    try {
      if (micOn && mesh.current) {
        await mesh.current.setMic(false);
        setMicOn(false);
      }
      await svc.stepDownToListener(id, seatRef.current, myRoomProfile(svc.uid));
      seatRef.current = null;
      roleRef.current = "listener";
      setRole("listener");
      setSheet(null);
      setNote(text("Bạn đã chuyển sang chế độ người nghe."));
    } catch {
      setNote(text("Chưa chuyển được."));
    }
    setBusy(false);
  }

  async function extend(simulated = false) {
    if (!svc || busy) return;
    setBusy(true);
    const result = await purchase("extend", { action: "extend" }, simulated);
    if (!result) {
      setBusy(false);
      return;
    }
    if (result.ok) {
      try {
        if (!(await reseat())) throw new Error("not-seated");
        try {
          await svc.extendRoom(id);
        } catch {
          if (!(await reseat())) throw new Error("not-seated");
          await svc.extendRoom(id);
        }
        setSheet(null);
        setNote(text("Cả phòng được thêm 10 phút."));
      } catch {
        setNote(text("Đã mua nhưng chưa cộng được giờ. Bạn thử lại nhé."));
      }
    } else if (result.reason !== "cancelled") setNote(text("Chưa mua được. Bạn thử lại sau nhé."));
    setBusy(false);
  }

  async function sendGiftTo(to: string, kind: GiftKind, simulated = false) {
    if (!svc || busy) return;
    const spec = giftSpecFor(kind);
    setBusy(true);
    const toLabel = room.members[to]?.name ?? room.listeners[to]?.name ?? "";
    const result = await purchase(spec.priceKey, { action: "gift", to, kind, toName: toLabel }, simulated);
    if (!result) {
      setBusy(false);
      return;
    }
    if (result.ok) {
      try {
        if (!(await reseat())) throw new Error("not-seated");
        const toName = room.members[to]?.name ?? room.listeners[to]?.name ?? "";
        try {
          await svc.sendGift(id, to, progress.name, toName, kind);
        } catch {
          if (!(await reseat())) throw new Error("not-seated");
          await svc.sendGift(id, to, progress.name, toName, kind);
        }
        setNote(
          kind === "rose"
            ? text("Đã tặng một bông hoa hồng.")
            : kind === "bomb"
              ? text("Đã ném quả bom vui!")
              : text("Đã ném quả trứng gà vui!")
        );
      } catch {
        setNote(text("Đã mua nhưng chưa gửi được quà. Bạn thử lại nhé."));
      }
    } else if (result.reason !== "cancelled") setNote(text("Chưa mua được. Bạn thử lại sau nhé."));
    setBusy(false);
    setSheet(null);
  }

  async function confirmCheckout() {
    const pending = checkout;
    if (!pending || paying) return;
    setPaying(true);
    try {
      if (pending.action === "gift") await sendGiftTo(pending.to, pending.kind, true);
      else if (pending.action === "extend") await extend(true);
      else await expandAndJoinSeat(true);
    } finally {
      setPaying(false);
      setCheckout(null);
    }
  }

  const visibleMessages = messages.filter((message) => !blocked.has(message.uid));
  const rectOf = (uid: string): Box | null => {
    const el = avatarRefs.current.get(uid);
    if (!el || !el.isConnected) return null;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return null;
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  };

  const cap = meta?.cap ?? 4;
  const cols = cap > 4 ? "grid-cols-5" : "grid-cols-4";
  const hasOpenSeat = seated < cap;
  const canExpand = canExpandRandomRoom(meta, seated);

  const displayLevel = pickedProfile?.level ?? pickedRecord?.level ?? 1;
  const displayStudyMin = pickedProfile?.studyMin ?? pickedRecord?.studyMin ?? 0;
  const displayVip = pickedProfile?.vip ?? pickedRecord?.vip ?? 0;
  const hideLevel = Boolean((pickedProfile?.hideLevel ?? pickedRecord?.hideLevel) && picked !== me);
  const hideStudy = Boolean((pickedProfile?.hideStudy ?? pickedRecord?.hideStudy) && picked !== me);

  return (
    <div
      className="flex h-[100dvh] flex-col bg-[#fff8f3] px-4 pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      onPointerDownCapture={() => {
        if (voiceHealth.playbackBlocked) void mesh.current?.unlockPlayback();
      }}
    >
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <ExitButton icon="close" onClick={() => setSheet("leave")} />
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-sm font-extrabold" translate={meta?.title ? "no" : undefined} data-no-translate={meta?.title ? "" : undefined}>{meta?.title || text({ vi: topic.vi, th: topic.th })}</p>
          <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[11px] font-extrabold text-soft">
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 shadow-xs">
              <Clock className="h-3 w-3 text-cinnabar" aria-hidden />
              {unlimited ? text("Không giới hạn") : left === null ? formatClock(ROOM_MS) : formatClock(left)}
            </span>
            {ownerLeftCounting && !timeUp ? (
              <span data-owner-left-note className="inline-flex items-center rounded-full bg-[#fff1cc] px-2 py-0.5 text-[#a16207]">
                {text("Chủ phòng đã thoát · đếm ngược 10 phút")}
              </span>
            ) : null}
            <button
              type="button"
              data-listeners-pill
              onClick={() => setSheet("listeners")}
              className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 shadow-xs"
            >
              <Headphones className="h-3 w-3 text-[#2563eb]" aria-hidden />
              <span>{text("{n} người nghe", { n: listenerIds.length })}</span>
            </button>
            {iAmOwner ? (
              <button
                type="button"
                data-approval-toggle
                onClick={() => {
                  if (!svc) return;
                  const nextOn = !meta?.requireApproval;
                  void svc.setRequireApproval(id, nextOn).then(() => {
                    setNote(nextOn ? text("Đã bật duyệt người vào phòng.") : text("Đã tắt duyệt — mọi người có thể vào tự do."));
                  }).catch(() => undefined);
                }}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 shadow-xs ${meta?.requireApproval ? "bg-[#fff1cc] text-[#a16207]" : "bg-white text-soft"}`}
              >
                <ShieldCheck className="h-3 w-3" aria-hidden />
                <span>{meta?.requireApproval ? text("Duyệt: Bật") : text("Duyệt: Tắt")}</span>
              </button>
            ) : null}
          </div>
        </div>
        <div className="w-10 shrink-0 text-right text-[11px] font-extrabold text-soft">
          {seated}/{cap}
        </div>
      </header>

      {/* Host live pending join requests banner */}
      {iAmOwner && Object.keys(room.joinRequests).length > 0 ? (
        <div className="mt-2 space-y-1.5 rounded-2xl border border-[#f5d08a] bg-[#fff9eb] p-2.5 shadow-xs" role="region" aria-label={text("Yêu cầu vào phòng")}>
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#a16207]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            <span>{text("Yêu cầu vào phòng ({n})", { n: Object.keys(room.joinRequests).length })}</span>
          </p>
          {Object.entries(room.joinRequests).map(([reqUid, req]) => (
            <div key={reqUid} className="flex items-center gap-2 rounded-xl bg-white px-2.5 py-1.5 shadow-2xs">
              <RoomAvatar uid={reqUid} face={req.face} photo={req.photo} size={32} label={req.name} />
              <span className="min-w-0 flex-1 truncate text-xs font-extrabold" translate="no" data-no-translate>{req.name}</span>
              <button
                type="button"
                onClick={() => void svc?.approveJoin(id, reqUid).then(() => setNote(text("Đã cho {name} vào phòng.", { name: req.name }))).catch(() => undefined)}
                className="inline-flex h-7 items-center gap-1 rounded-full bg-jade px-2.5 text-xs font-extrabold text-white"
              >
                <Check className="h-3.5 w-3.5" aria-hidden />
                {text("Cho vào")}
              </button>
              <button
                type="button"
                onClick={() => void svc?.rejectJoin(id, reqUid).catch(() => undefined)}
                className="inline-flex h-7 items-center gap-1 rounded-full bg-[#f4f1ea] px-2.5 text-xs font-extrabold text-soft"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
                {text("Từ chối")}
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {/* Larger top-row speaker avatars with compact Rank & VIP pills */}
      <section className={`mt-3 grid gap-2 ${cols}`} aria-label={text("Ghế nói")}>
        {Array.from({ length: cap }, (_, i) => {
          const seatKey = `s${i}`;
          const uid = room.seats[seatKey];
          const member = uid ? room.members[uid] : null;
          const isMe = uid === me;
          const speaking = Boolean(member?.mic);
          const connected = uid && !isMe && voice[uid] === "connected";
          const showLevel = member && !(member.hideLevel && !isMe);
          return (
            <div key={seatKey} className="flex flex-col items-center text-center">
              {uid && member ? (
                <button
                  type="button"
                  data-speaker-seat={seatKey}
                  ref={(node) => {
                    if (node) avatarRefs.current.set(uid, node);
                    else avatarRefs.current.delete(uid);
                  }}
                  onClick={() => {
                    setPicked(uid);
                    setSheet("person");
                  }}
                  className="group flex flex-col items-center"
                >
                  <span data-seat-avatar={uid} className={`relative inline-block overflow-visible rounded-full p-0.5 transition-transform active:scale-95 ${speaking ? "ring-3 ring-[#22c55e]" : "ring-2 ring-white shadow-sm"}`}>
                    <RoomAvatar uid={uid} face={member.face} photo={member.photo} size={cap > 4 ? 56 : 68} label={member.name} />
                    <AvatarGiftFx uid={uid} bursts={bursts} />
                    {speaking ? (
                      <span className="absolute -right-0.5 -bottom-0.5 grid h-5 w-5 place-items-center rounded-full bg-[#22c55e] text-white shadow">
                        <Volume2 className="h-3 w-3" aria-hidden />
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-1 max-w-[76px] truncate text-xs font-extrabold">
                    {isMe ? text("Bạn") : <span translate="no" data-no-translate>{member.name}</span>}
                  </span>
                  <div className="mt-0.5 flex flex-wrap items-center justify-center gap-0.5">
                    {showLevel ? <StudyRankPill level={member.level ?? 1} compact /> : null}
                    <VipPill vip={member.vip} compact />
                  </div>
                  {connected ? <span className="mt-0.5 text-[9px] font-bold text-[#16a34a]">{text("Đã nối mic")}</span> : null}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={role === "speaker" || busy}
                  onClick={() => { if (role === "listener") void joinSeat(); }}
                  className="flex flex-col items-center opacity-70 disabled:opacity-50"
                >
                  <span className={`grid place-items-center rounded-full border-2 border-dashed border-[#e5d5c5] bg-white/70 text-soft ${cap > 4 ? "h-14 w-14" : "h-[68px] w-[68px]"}`}>
                    {role === "listener" ? <UserPlus className="h-5 w-5 text-cinnabar" aria-hidden /> : <span className="text-xs font-bold">+</span>}
                  </span>
                  <span className="mt-1 text-[11px] font-bold text-soft">{role === "listener" ? text("Tham gia") : text("Ghế trống")}</span>
                </button>
              )}
            </div>
          );
        })}
      </section>

      {/* Voice status: Safari autoplay blocked, or the two phones cannot connect directly (no relay server) */}
      {voiceHealth.playbackBlocked ? (
        <button
          type="button"
          data-voice-unlock
          onClick={() => void mesh.current?.unlockPlayback()}
          className="mt-2 w-full rounded-full bg-[#1f7a4d] px-3 py-2 text-center text-xs font-extrabold text-white shadow-sm"
        >
          🔊 {text("Chạm để bật tiếng phòng")}
        </button>
      ) : voiceHealth.networkBlocked ? (
        <p data-voice-network className="mt-2 rounded-full bg-[#fff4d8] px-3 py-1.5 text-center text-[11px] font-bold text-[#8a5a00]" role="status">
          {text("Kết nối giọng nói bị chặn bởi mạng (thử cùng Wi-Fi)")}
        </p>
      ) : null}

      {/* Toast */}
      {note ? (
        <p className="mt-2 rounded-2xl bg-ink px-3 py-2 text-center text-xs font-extrabold text-white" role="status">{note}</p>
      ) : null}

      {/* Spacious room chat messages (no Gợi ý câu nói box!) */}
      <div ref={listRef} className="mt-2 min-h-0 flex-1 space-y-2 overflow-y-auto rounded-3xl bg-white/75 p-3">
        {visibleMessages.length === 0 ? (
          <p className="py-6 text-center text-xs font-bold text-soft">
            {role === "listener"
              ? text("Bạn đang nghe trực tiếp. Nhắn tin cả phòng đều thấy, bấm Tham gia khi muốn lên ghế bật mic nói.")
              : text("Phòng nói trực tiếp đã mở. Bật mic để nói chuyện hoặc nhắn tin ở bên dưới.")}
          </p>
        ) : (
          visibleMessages.map((message) => {
            const mine = message.uid === me;
            const isListenerSender = Boolean(room.listeners[message.uid] && !room.members[message.uid]);
            return (
              <div key={message.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                <span className="mb-0.5 text-[11px] font-bold text-soft">
                  {mine ? text("Bạn") : <span translate="no" data-no-translate>{message.name}</span>}
                  {isListenerSender ? ` · ${text("Người nghe")}` : ""}
                </span>
                <p className={`max-w-[82%] break-words rounded-2xl px-3.5 py-2 text-sm leading-5 ${mine ? "bg-cinnabar text-white" : "bg-[#f4f1ea] text-ink"}`} translate="no" data-no-translate>
                  {message.text}
                </p>
              </div>
            );
          })
        )}
      </div>

      {/* Listener join / expand seat banner */}
      {role === "listener" ? (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl bg-[#fff1e4] px-3 py-2">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#9a4612]">{text("Bạn đang là người nghe")}</p>
            <p className="text-[11px] font-bold text-soft">{text("Nghe trực tiếp & nhắn tin cả phòng đều thấy")}</p>
          </div>
          {hasOpenSeat ? (
            <button
              type="button"
              data-join-seat
              disabled={busy}
              onClick={() => void joinSeat()}
              className="shrink-0 rounded-full bg-cinnabar px-4 py-2 text-xs font-extrabold text-white shadow-sm disabled:opacity-50"
            >
              {text("Tham gia")}
            </button>
          ) : canExpand ? (
            <button
              type="button"
              data-expand-seat
              disabled={busy}
              onClick={() => void expandAndJoinSeat()}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#b45309] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm disabled:opacity-50"
            >
              <PlusCircle className="h-3.5 w-3.5" aria-hidden />
              <span>{text("Mở rộng ghế")} · {price("extend")}</span>
            </button>
          ) : (
            <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-soft">{text("Đủ ghế")}</span>
          )}
        </div>
      ) : null}

      {/* Bottom bar: Mic (speakers only), Chat input, Quà (includes +10 phút inside!) */}
      <form
        className="mt-2 flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        {role === "speaker" ? (
          <Round label={micOn ? text("Tắt mic") : text("Bật mic")} onClick={() => void toggleMic()}>
            {micOn ? <Mic className="h-5 w-5 text-[#16a34a]" /> : <MicOff className="h-5 w-5 text-soft" />}
          </Round>
        ) : null}
        <input
          value={draft}
          maxLength={MESSAGE_MAX}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={text("Nhắn tin cho cả phòng...")}
          className="h-12 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-sm"
        />
        <Round label={text("Gửi")} onClick={() => void send()}>
          <Send className="h-5 w-5 text-cinnabar" />
        </Round>
        <button
          type="button"
          data-open-gift
          aria-label={text("Quà")}
          onClick={() => setSheet("gift")}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#ffe8d6] text-[#c83e2b] shadow-sm"
        >
          <Gift className="h-5 w-5" />
        </button>
      </form>

      {/* Flying gifts overlay */}
      <RoseFlights
        trips={roses}
        rectOf={rectOf}
        onDone={(doneId) => setRoses((list) => list.filter((item) => item.id !== doneId))}
      />
      <GiftBurstOverlay bursts={bursts.filter((item) => !item.onAvatar)} onDone={(doneId) => setBursts((list) => list.filter((item) => item.id !== doneId))} />

      {/* Simulated payment sheet (web preview only) */}
      {checkout ? (
        <MockPaymentSheet
          checkout={checkout}
          priceLabel={price(checkout.action === "gift" ? giftSpecFor(checkout.kind).priceKey : "extend")}
          paying={paying}
          onConfirm={() => void confirmCheckout()}
          onCancel={() => { if (!paying) setCheckout(null); }}
        />
      ) : null}

      {/* Leave sheet */}
      {sheet === "leave" ? (
        <Sheet title={text("Rời phòng?")} onClose={() => setSheet(null)}>
          <div className="space-y-2">
            {role === "speaker" ? (
              <SheetButton onClick={() => void stepDown()}>
                <Headphones className="h-5 w-5" />
                {text("Xuống làm người nghe")}
              </SheetButton>
            ) : null}
            <button
              type="button"
              className="h-12 w-full rounded-full bg-cinnabar font-extrabold text-white"
              onClick={() => {
                stayRef.current = false;
                setSheet(null);
                router.push("/tro-chuyen/chu-de/");
              }}
            >
              {text("Rời phòng")}
            </button>
          </div>
        </Sheet>
      ) : null}

      {/* Listeners list sheet */}
      {sheet === "listeners" ? (
        <Sheet title={text("Người nghe ({n})", { n: listenerIds.length })} onClose={() => setSheet(null)}>
          {listenerIds.length === 0 ? (
            <p className="py-3 text-sm text-soft">{text("Chưa có người nghe bên ngoài.")}</p>
          ) : (
            <div className="max-h-64 space-y-2 overflow-y-auto text-left">
              {listenerIds.map((uid) => {
                const l = room.listeners[uid];
                if (!l) return null;
                return (
                  <button
                    key={uid}
                    type="button"
                    onClick={() => {
                      setPicked(uid);
                      setSheet("person");
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl bg-[#fff8f3] px-3 py-2"
                  >
                    <RoomAvatar uid={uid} face={l.face} photo={l.photo} size={40} label={l.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold">{uid === me ? text("Bạn") : <span translate="no" data-no-translate>{l.name}</span>}</p>
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        {!(l.hideLevel && uid !== me) ? <StudyRankPill level={l.level ?? 1} compact /> : null}
                        <VipPill vip={l.vip} compact />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Sheet>
      ) : null}

      {/* Quà sheet: 3 throwable gifts + +10 phút inside (usable even when alone!) */}
      {sheet === "gift" ? (
        <Sheet title={text("Quà & Gia hạn")} onClose={() => setSheet(null)}>
          <div className="space-y-3 text-left">
            {/* 3 gifts */}
            <div className="grid grid-cols-3 gap-2">
              {GIFT_CATALOG.map((item) => {
                const active = selectedGift === item.kind;
                return (
                  <button
                    key={item.kind}
                    type="button"
                    data-gift-kind={item.kind}
                    onClick={() => setSelectedGift(item.kind)}
                    className={`flex flex-col items-center rounded-2xl border-2 px-2 py-2.5 text-center transition ${active ? "border-cinnabar bg-[#fff3e8]" : "border-transparent bg-[#f4f1ea]"}`}
                  >
                    <span className="text-2xl leading-none">{item.emoji}</span>
                    <span className="mt-1 text-xs font-extrabold">{text(item.label)}</span>
                    <span className="mt-0.5 text-[11px] font-extrabold text-cinnabar">{price(item.priceKey)}</span>
                    <span className="mt-0.5 text-[10px] font-bold text-soft">{text(item.note)}</span>
                  </button>
                );
              })}
            </div>

            {/* Recipient picker */}
            <div>
              <p className="mb-1.5 text-xs font-extrabold text-soft">{text("Chọn người nhận")}</p>
              {allOthers.length === 0 ? (
                <p className="rounded-2xl bg-[#f8f5ef] px-3 py-2.5 text-center text-xs font-bold text-soft">
                  {text("Chưa có người khác trong phòng để tặng quà. Bạn vẫn bấm +10 phút bên dưới được.")}
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {allOthers.map(([uid, person]) => (
                    <button
                      key={uid}
                      type="button"
                      disabled={busy}
                      onClick={() => void sendGiftTo(uid, selectedGift)}
                      className="flex items-center gap-2 rounded-2xl bg-[#fff8f3] px-2.5 py-2 text-left ring-1 ring-line disabled:opacity-50"
                    >
                      <RoomAvatar uid={uid} face={person.face} photo={person.photo} size={34} label={person.name} />
                      <span className="min-w-0 flex-1 truncate text-xs font-extrabold" translate="no" data-no-translate>{person.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* +10 phút moved inside Quà. v46: hidden while a host room is unlimited (nothing to add yet). */}
            {unlimited ? (
              <p data-unlimited-note className="border-t border-line pt-3 text-center text-xs font-bold text-soft">
                {text("Phòng không giới hạn thời gian khi chủ phòng còn trong phòng. Khi chủ phòng thoát, phòng đếm ngược 10 phút.")}
              </p>
            ) : (
            <div className="border-t border-line pt-3">
              <button
                type="button"
                data-extend-in-gift
                disabled={busy}
                onClick={() => void extend()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-cinnabar font-extrabold text-white shadow-sm disabled:opacity-50"
              >
                <Clock className="h-4 w-4" aria-hidden />
                <span>{text("+10 phút")} · {price("extend")}</span>
              </button>
            </div>
            )}
          </div>
        </Sheet>
      ) : null}

      {/* Rich participant profile sheet */}
      {sheet === "person" && picked && pickedRecord ? (
        <Sheet title={picked === me ? text("Hồ sơ của bạn") : pickedRecord.name} noTranslateTitle={picked !== me} onClose={() => setSheet(null)}>
          <div className="space-y-3">
            <div className="flex flex-col items-center">
              <RoomAvatar uid={picked} face={pickedRecord.face} photo={pickedProfile?.photo ?? pickedRecord.photo} size={76} label={pickedRecord.name} />
              <p className="mt-2 text-base font-extrabold">{picked === me ? text("Bạn") : <span translate="no" data-no-translate>{pickedRecord.name}</span>}</p>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
                {!hideLevel ? <StudyRankPill level={displayLevel} /> : null}
                <VipPill vip={displayVip} />
              </div>
            </div>

            {/* Level & Study Time stats (honoring privacy settings) */}
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-2xl bg-[#fff8f3] px-3 py-2">
                <p className="text-[11px] font-bold text-soft">{text("Cấp độ")}</p>
                <p className="mt-0.5 text-sm font-extrabold">
                  {hideLevel ? text("Đã ẩn") : text("Cấp {n}", { n: displayLevel })}
                </p>
              </div>
              <div className="rounded-2xl bg-[#fff8f3] px-3 py-2">
                <p className="text-[11px] font-bold text-soft">{text("Thời gian học")}</p>
                <p className="mt-0.5 text-sm font-extrabold">
                  {hideStudy ? text("Đã ẩn") : studyTimeLabel(text, displayStudyMin)}
                </p>
              </div>
            </div>

            {/* Posted Khoảnh khắc photos */}
            <div className="text-left">
              <p className="text-xs font-extrabold text-soft">{text("Hình ảnh đã đăng")}</p>
              {pickedLoading ? (
                <p className="mt-1.5 text-xs text-soft">{text("Đang tải...")}</p>
              ) : pickedPhotos.length > 0 ? (
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {pickedPhotos.map((src, idx) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={idx} src={src} alt="" className="h-20 w-full rounded-xl object-cover" />
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-xs text-soft">{text("Chưa đăng hình ảnh công khai.")}</p>
              )}
            </div>

            {/* Actions */}
            {picked !== me ? (
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <FriendButton uid={picked} name={pickedRecord.name} onNote={setNote} />
                  <button
                    type="button"
                    onClick={() => setSheet("gift")}
                    className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#ffe8d6] px-3 text-sm font-extrabold text-[#c83e2b]"
                  >
                    <Gift className="h-4 w-4" aria-hidden />
                    {text("Tặng quà")}
                  </button>
                </div>
                {iAmOwner ? (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!svc) return;
                      await svc.kick(id, picked, pickedSeat).catch(() => undefined);
                      setSheet(null);
                      setNote(text("Đã kích khỏi phòng."));
                    }}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#dc2626] text-sm font-extrabold text-white shadow-xs"
                  >
                    <UserX className="h-4 w-4" />
                    {text("Kích khỏi phòng")}
                  </button>
                ) : null}
                <div className="grid grid-cols-2 gap-2">
                  <SheetButton onClick={() => setSheet("report")}>
                    <Flag className="h-4 w-4" />
                    {text("Báo cáo")}
                  </SheetButton>
                  <SheetButton onClick={async () => {
                    if (!svc) return;
                    await svc.block(picked, id, pickedRecord.name).catch(() => undefined);
                    setBlocked((set) => new Set([...set, picked]));
                    mesh.current?.setPeerMuted(picked, true);
                    setSheet(null);
                    setNote(text("Đã chặn người này."));
                  }}>
                    <Ban className="h-4 w-4" />
                    {text("Chặn")}
                  </SheetButton>
                </div>
              </div>
            ) : null}
          </div>
        </Sheet>
      ) : null}

      {/* Report sheet */}
      {sheet === "report" && picked && pickedRecord ? (
        <Sheet title={text("Báo cáo")} onClose={() => setSheet(null)}>
          <div className="space-y-2">
            {REPORT_REASONS.map((reason) => (
              <SheetButton key={reason} onClick={async () => {
                if (!svc) return;
                const recent = messages.filter((message) => message.uid === picked).slice(-5).map((message) => message.text).join(" | ");
                await svc.report(id, picked, reason, pickedRecord.name ?? "", recent).catch(() => undefined);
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

type PendingCheckout =
  | { action: "gift"; to: string; kind: GiftKind; toName: string }
  | { action: "extend" }
  | { action: "expand" };

type GiftBurst = { id: string; kind: GiftKind; toName: string; toMe: boolean; to?: string; onAvatar?: boolean };
export type { GiftBurst };

const BURST_MS = 2800;

/** Big, unmistakable gift effect in the middle of the room (rose petals + "+4 xu", bomb blast, egg splat). Clears itself after ~2.8 s. */
/** v29: study time on a room profile, in the interface language (was always "12 phút" / "1g 5p" / "2 giờ"). */
function studyTimeLabel(text: ReturnType<typeof useText>, minutes: number | null | undefined) {
  const total = Math.max(0, Math.floor(Number(minutes) || 0));
  if (total < 60) return text("{n} phút học", { n: total });
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m > 0 ? text("{h} giờ {m} phút học", { h, m }) : text("{h} giờ học", { h });
}

function GiftBurstOverlay({ bursts, onDone }: { bursts: GiftBurst[]; onDone: (id: string) => void }) {
  if (bursts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden>
      {bursts.map((burst, index) => <GiftBurstView key={burst.id} burst={burst} index={index} onDone={onDone} />)}
    </div>
  );
}

function GiftBurstView({ burst, index, onDone }: { burst: GiftBurst; index: number; onDone: (id: string) => void }) {
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    const timer = window.setTimeout(() => doneRef.current(burst.id), BURST_MS);
    return () => window.clearTimeout(timer);
  }, [burst.id]);
  const { kind } = burst;
  const pieces = kind === "rose" ? ["🌹", "🌸", "❤️", "🌺", "💗", "🌹", "✨", "🌸", "💖", "🌹", "❤️", "🌺"]
    : kind === "bomb" ? ["💥", "🔥", "💨", "⭐", "✨", "💥", "🔥", "💫", "⭐", "💨", "✨", "🔥"]
      : ["🥚", "🍳", "💧", "💦", "🥚", "🍳", "💧", "🥚", "💦", "🍳", "💧", "🥚"];
  const text = useText();
  const title = kind === "rose" ? text("Hoa hồng") : kind === "bomb" ? "BÙM!" : text("Bẹp!");
  const sub = kind === "rose" ? text("🌹 Tặng hoa") : kind === "bomb" ? text("💣 Quả bom") : text("🥚 Trứng gà");
  const who = burst.toMe ? text("cho bạn") : burst.toName ? text("cho {name}", { name: burst.toName }) : "";
  return (
    <div className={`gift-burst gift-burst-${kind}`} data-gift-burst={kind} style={{ top: `${44 + index * 4}%` }}>
      {kind === "bomb" ? <span className="gift-burst-flash" /> : null}
      <span className="gift-burst-ring" />
      {pieces.map((piece, i) => {
        const angle = (Math.PI * 2 * i) / pieces.length - Math.PI / 2;
        const dist = 92 + (i % 3) * 26;
        return (
          <span
            key={i}
            className="gift-burst-piece"
            style={{ "--dx": `${Math.round(Math.cos(angle) * dist)}px`, "--dy": `${Math.round(Math.sin(angle) * dist + (kind === "egg" ? 40 : 0))}px`, "--rot": `${(i % 2 ? 1 : -1) * (120 + i * 25)}deg`, animationDelay: `${900 + (i % 4) * 40}ms`  } as unknown as CSSProperties}
          >
            {piece}
          </span>
        );
      })}
      <span className="gift-burst-main">{kind === "rose" ? "🌹" : kind === "bomb" ? "💣" : "🥚"}</span>
      <span className="gift-burst-label">
        <b>{title}</b> <span>{sub}</span>
        {who ? <small>{who}</small> : null}
      </span>
    </div>
  );
}

function MockPaymentSheet({ checkout, priceLabel, paying, onConfirm, onCancel }: { checkout: PendingCheckout; priceLabel: string; paying: boolean; onConfirm: () => void; onCancel: () => void }) {
  const text = useText();
  const gift = checkout.action === "gift" ? giftSpecFor(checkout.kind) : null;
  const emoji = gift ? gift.emoji : checkout.action === "extend" ? "⏱️" : "🪑";
  const name = gift ? text(gift.label) : checkout.action === "extend" ? text("+10 phút") : text("Mở rộng ghế");
  return (
    <div className="fixed inset-0 z-[80] grid place-items-end bg-ink/45 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" role="dialog" aria-modal="true" aria-label={text("Thanh toán giả lập")} data-mock-checkout onClick={onCancel}>
      <div className="mx-auto w-full max-w-sm rounded-[28px] bg-[#f7f7fa] p-5 text-ink shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#d1d1d6]" />
        <div className="flex items-center justify-between gap-2">
          <p className="shrink-0 text-base font-extrabold">{text("Thanh toán")}</p>
          <span className="rounded-2xl bg-[#fff1c2] px-2.5 py-1 text-right text-[11px] leading-tight font-extrabold text-[#8a5a00]">{text("Bản xem thử · Thanh toán giả lập (0đ)")}</span>
        </div>
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#fff3e8] text-3xl">{emoji}</span>
          <div className="min-w-0 flex-1 text-left">
            <p className="truncate text-base font-extrabold">{name}</p>
            {checkout.action === "gift" && checkout.toName ? <p className="truncate text-xs font-bold text-soft">{text("Tặng cho")} {checkout.toName}</p> : null}
            {checkout.action === "extend" ? <p className="text-xs font-bold text-soft">{text("Cả phòng được thêm 10 phút.")}</p> : null}
            <p className="text-xs font-bold text-soft">Chinese SayHi</p>
          </div>
          <p className="shrink-0 text-base font-extrabold" data-mock-price>{priceLabel}</p>
        </div>
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-white px-3 py-2.5 text-sm shadow-sm">
          <span className="font-bold text-soft">{text("Tổng thanh toán")}</span>
          <span className="font-extrabold">{priceLabel}</span>
        </div>
        <p className="mt-2 text-center text-[11px] font-bold text-soft">{text("Bản xem thử: bấm xác nhận không bị trừ tiền.")}</p>
        <button
          type="button"
          data-mock-confirm
          disabled={paying}
          onClick={onConfirm}
          className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0a84ff] text-base font-extrabold text-white shadow-sm disabled:opacity-60"
        >
          {paying ? text("Đang xử lý…") : text("Xác nhận thanh toán (Thử)")}
        </button>
        <button type="button" data-mock-cancel disabled={paying} onClick={onCancel} className="mt-1 h-11 w-full font-extrabold text-[#0a84ff] disabled:opacity-60">
          {text("Hủy")}
        </button>
      </div>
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
    <button type="button" className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#f4f1ea] text-sm font-extrabold" onClick={onClick}>
      {children}
    </button>
  );
}

function Sheet({ title, onClose, children, noTranslateTitle = false }: { title: string; onClose?: () => void; children: ReactNode; noTranslateTitle?: boolean }) {
  const text = useText();
  return (
    <div className="fixed inset-0 z-40 grid place-items-end bg-ink/40 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]" role="dialog" aria-modal="true" aria-label={title} translate={noTranslateTitle ? "no" : undefined} data-no-translate={noTranslateTitle ? "" : undefined}>
      <div className="mx-auto max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-5 text-center">
        <h2 className="text-lg font-extrabold" translate={noTranslateTitle ? "no" : undefined} data-no-translate={noTranslateTitle ? "" : undefined}>{title}</h2>
        <div className="mt-3">{children}</div>
        {onClose ? <button type="button" className="mt-2 h-11 w-full font-extrabold text-soft" onClick={onClose}>{text("Đóng")}</button> : null}
      </div>
    </div>
  );
}
