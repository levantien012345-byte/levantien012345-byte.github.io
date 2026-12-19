"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Ban, Check, Clock, UserCheck, UserPlus, X } from "lucide-react";
import { useText } from "@/i18n/locale";
import { readAvatarPhoto } from "@/lib/avatar-photo";
import { socialService } from "@/lib/live/client";
import { faceFor } from "@/lib/live/logic";
import type { MyProfile, SocialService } from "@/lib/live/social";
import { friendStatus, type FriendRequest, type FriendStatus } from "@/lib/live/social-logic";
import { useLearning } from "./providers";
import { studyMinutesTotal } from "@/lib/learn";
import { studyLevelOf } from "@/lib/rank";
import { useDiamonds } from "@/lib/diamonds";
import { useProfilePrivacy } from "@/lib/profile-privacy";

export const REPORT_REASONS = ["Chửi tục, xúc phạm", "Quấy rối", "Nội dung tình dục", "Lừa đảo, quảng cáo", "Khác"];

export function useMyProfile(uid: string | null): MyProfile {
  const { progress } = useLearning();
  const diamonds = useDiamonds();
  const privacy = useProfilePrivacy();
  return {
    name: progress.name,
    face: uid ? faceFor(uid) : "panda",
    photo: readAvatarPhoto(),
    level: studyLevelOf(progress),
    studyMin: studyMinutesTotal(progress),
    vip: diamonds.vip,
    hideLevel: privacy.hideLevel,
    hideStudy: privacy.hideStudy,
  };
}

export type SocialState = {
  svc: SocialService | null;
  failed: boolean;
  friends: Set<string>;
  requests: FriendRequest[];
  blocked: Set<string>;
  blockedBy: Set<string>;
  /** People whose content is hidden here: blocked by me or blocking me. */
  hidden: Set<string>;
  me: MyProfile;
};

/** Signs in (anonymous Firebase user), saves my public profile and follows friends, requests and blocks. */
export function useSocial(): SocialState {
  const [svc, setSvc] = useState<SocialService | null>(null);
  const [failed, setFailed] = useState(false);
  const [friends, setFriends] = useState<Set<string>>(new Set());
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [blocked, setBlocked] = useState<Set<string>>(new Set());
  const [blockedBy, setBlockedBy] = useState<Set<string>>(new Set());
  const me = useMyProfile(svc?.uid ?? null);

  useEffect(() => {
    let alive = true;
    const stops: (() => void)[] = [];
    socialService().then((service) => {
      if (!alive) return;
      setSvc(service);
      stops.push(service.watchFriends(setFriends));
      stops.push(service.watchRequests(setRequests));
      stops.push(service.watchBlocks((mine, others) => {
        setBlocked(new Set(mine));
        setBlockedBy(new Set(others));
      }));
    }).catch(() => setFailed(true));
    return () => {
      alive = false;
      stops.forEach((stop) => stop());
    };
  }, []);

  useEffect(() => {
    if (svc) void svc.saveProfile(me).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [svc, me.name, me.photo, me.level, me.studyMin, me.vip, me.hideLevel, me.hideStudy]);

  return { svc, failed, friends, requests, blocked, blockedBy, hidden: new Set([...blocked, ...blockedBy]), me };
}

/**
 * Kết bạn button for a real person met in a room or on a public Khoảnh khắc post.
 * Reads the current state itself (friend / request sent / request received / blocked).
 */
export function FriendButton({ uid, name, compact = false, onNote }: { uid: string; name: string; compact?: boolean; onNote?: (note: string) => void }) {
  const text = useText();
  const [svc, setSvc] = useState<SocialService | null>(null);
  const [status, setStatus] = useState<FriendStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const me = useMyProfile(svc?.uid ?? null);

  useEffect(() => {
    let alive = true;
    let stopFriends = () => {};
    let stopReqs = () => {};
    let stopBlocks = () => {};
    socialService().then(async (service) => {
      if (!alive) return;
      setSvc(service);
      let friends = new Set<string>();
      let incoming = new Set<string>();
      let blocked = new Set<string>();
      const refresh = async () => {
        const sent = (await service.requestSent(uid)) ? new Set([uid]) : new Set<string>();
        if (alive) setStatus(friendStatus(service.uid, uid, { friends, sent, incoming, blocked }));
      };
      stopFriends = service.watchFriends((next) => { friends = next; void refresh(); });
      stopReqs = service.watchRequests((list) => { incoming = new Set(list.map((item) => item.from)); void refresh(); });
      stopBlocks = service.watchBlocks((mine, others) => { blocked = new Set([...mine, ...others]); void refresh(); });
    }).catch(() => setStatus(null));
    return () => {
      alive = false;
      stopFriends();
      stopReqs();
      stopBlocks();
    };
  }, [uid]);

  if (!svc || !status || status === "self") return null;

  async function act() {
    if (!svc || busy) return;
    setBusy(true);
    try {
      if (status === "none") {
        await svc.sendRequest(uid, me);
        setStatus("sent");
        onNote?.(text("Đã gửi lời mời kết bạn tới {name}.", { name }));
      } else if (status === "sent") {
        await svc.cancelRequest(uid);
        setStatus("none");
      } else if (status === "incoming") {
        await svc.acceptRequest(uid);
        setStatus("friend");
        onNote?.(text("Bạn và {name} đã là bạn bè.", { name }));
      }
    } catch {
      onNote?.(text("Chưa gửi được. Kiểm tra mạng rồi thử lại nhé."));
    }
    setBusy(false);
  }

  const look = {
    none: { Icon: UserPlus, label: "Kết bạn", tone: "bg-[#3b82f6] text-white" },
    sent: { Icon: Clock, label: "Đã gửi lời mời", tone: "bg-[#f4f1ea]" },
    incoming: { Icon: Check, label: "Đồng ý kết bạn", tone: "bg-jade text-white" },
    friend: { Icon: UserCheck, label: "Bạn bè", tone: "bg-[#e8f8ef] text-jade" },
    blocked: { Icon: Ban, label: "Đã chặn", tone: "bg-[#f4f1ea] text-soft" },
  }[status];
  const disabled = busy || status === "friend" || status === "blocked";
  return (
    <button type="button" data-friend-status={status} disabled={disabled} className={`flex ${compact ? "h-10 px-3 text-xs" : "h-12 w-full justify-center"} items-center gap-1 rounded-full font-extrabold disabled:opacity-80 ${look.tone}`} onClick={() => void act()}>
      <look.Icon className="h-4 w-4" aria-hidden />{text(look.label)}
    </button>
  );
}

export function SocialSheet({ title, onClose, children, noTranslateTitle = false }: { title: string; onClose?: () => void; children: ReactNode; noTranslateTitle?: boolean }) {
  const text = useText();
  return (
    <div className="fixed inset-0 z-40 grid place-items-end bg-ink/40 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]" role="dialog" aria-modal="true" aria-label={title} translate={noTranslateTitle ? "no" : undefined} data-no-translate={noTranslateTitle ? "" : undefined}>
      <div className="mx-auto max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-5 text-center">
        <h2 className="text-lg font-extrabold" translate={noTranslateTitle ? "no" : undefined} data-no-translate={noTranslateTitle ? "" : undefined}>{title}</h2>
        <div className="mt-3 grid gap-2">{children}</div>
        {onClose ? <button type="button" className="mt-2 h-11 w-full font-extrabold text-soft" onClick={onClose}>{text("Đóng")}</button> : null}
      </div>
    </div>
  );
}

export function SheetAction({ onClick, children, danger = false }: { onClick: () => void; children: ReactNode; danger?: boolean }) {
  return (
    <button type="button" className={`flex h-12 w-full items-center justify-center gap-2 rounded-full font-extrabold ${danger ? "bg-[#ffe9e4] text-cinnabar" : "bg-[#f4f1ea]"}`} onClick={onClick}>
      {children}
    </button>
  );
}

/** Report reasons (Apple guideline 1.2): the report is saved in Firebase and reviewed within 24 hours. */
export function ReportSheet({ title, onReport, onClose }: { title: string; onReport: (reason: string) => Promise<void>; onClose: () => void }) {
  const text = useText();
  return (
    <SocialSheet title={title} onClose={onClose}>
      {REPORT_REASONS.map((reason) => (
        <SheetAction key={reason} onClick={() => void onReport(reason)}>{text(reason)}</SheetAction>
      ))}
    </SocialSheet>
  );
}

export function Toast({ note, onDone }: { note: string; onDone: () => void }) {
  useEffect(() => {
    if (!note) return;
    const id = window.setTimeout(onDone, 3200);
    return () => window.clearTimeout(id);
  }, [note, onDone]);
  if (!note) return null;
  return <p className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm rounded-2xl bg-ink px-4 py-3 text-center text-sm font-bold text-white" role="status">{note}</p>;
}

export function DeclineIcon() {
  return <X className="h-4 w-4" aria-hidden />;
}
