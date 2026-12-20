"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useLocale, useText } from "@/i18n/locale";
import { LIVE_ROOMS_READY } from "@/lib/live/config";
import { socialService } from "@/lib/live/client";
import type { SocialService } from "@/lib/live/social";
import { isMomentInteraction, notificationHref, notificationLine, sortNotifications, type AppNotification } from "@/lib/live/social-logic";
import { useRoomTermsAccepted } from "./live/room-terms";
import { openNotificationTarget } from "./temple-bell";
import { NotificationSentence } from "./notification-text";

const SHOW_MS = 5500;

/**
 * v35: floating banner at the top of the app when someone reacts to or comments on my Khoảnh khắc while I am using the app.
 * Only notifications that arrive after this banner started watching (and are newer than that moment) pop up,
 * so old unread notifications never spam on page load. Tap = mark read + open that post.
 */
export function MomentsToast() {
  const text = useText();
  const locale = useLocale();
  const router = useRouter();
  const accepted = useRoomTermsAccepted();
  const [svc, setSvc] = useState<SocialService | null>(null);
  const [queue, setQueue] = useState<AppNotification[]>([]);
  const known = useRef<Set<string> | null>(null);
  const hidden = useRef<Set<string>>(new Set());
  const since = useRef(0);

  useEffect(() => {
    if (!LIVE_ROOMS_READY || !accepted) return;
    let alive = true;
    const stops: (() => void)[] = [];
    since.current = Date.now();
    socialService().then((service) => {
      if (!alive) return;
      setSvc(service);
      stops.push(service.watchBlocks((mine, others) => { hidden.current = new Set([...mine, ...others]); }));
      stops.push(service.watchNotifications((list) => {
        const ids = new Set(list.map((item) => item.id));
        if (known.current === null) {
          known.current = ids; // first snapshot: remember what is already there, never pop it up
          return;
        }
        const fresh = sortNotifications(list.filter((item) =>
          !known.current!.has(item.id) && !item.read && isMomentInteraction(item) && !hidden.current.has(item.from) && item.at >= since.current - 60_000,
        )).reverse();
        known.current = ids;
        if (fresh.length) setQueue((current) => [...current, ...fresh.filter((item) => !current.some((q) => q.id === item.id))]);
      }));
    }).catch(() => undefined);
    return () => {
      alive = false;
      stops.forEach((stop) => stop());
    };
  }, [accepted]);

  const current = queue[0] ?? null;
  const currentId = current?.id ?? null;

  useEffect(() => {
    if (!currentId) return;
    const id = window.setTimeout(() => setQueue((q) => q.filter((item) => item.id !== currentId)), SHOW_MS);
    return () => window.clearTimeout(id);
  }, [currentId]);

  if (!current) return null;
  const line = notificationLine(current, "banner");
  const emoji = current.type === "comment" ? "💬" : line.reaction?.emoji ?? "👍";
  const close = () => setQueue((q) => q.filter((item) => item.id !== current.id));
  const open = () => {
    if (svc && !current.read) void svc.markNotificationRead(current.id).catch(() => undefined);
    close();
    openNotificationTarget(current, (href) => router.push(href));
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-3 pt-[max(0.6rem,env(safe-area-inset-top))]" aria-live="polite">
      <div
        key={current.id}
        data-moments-toast={current.type}
        data-toast-href={notificationHref(current)}
        role="status"
        className="moments-toast-pop pointer-events-auto flex w-full max-w-[440px] items-center gap-3 rounded-3xl border-2 border-[#f3a27f] bg-[#fff8f1] px-3 py-2.5 shadow-[0_10px_28px_rgba(150,70,40,0.18)]"
      >
        <button type="button" data-toast-open className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={open}>
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#ffe6d8] text-[26px] leading-none">{emoji}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] leading-5 font-bold text-ink">
              <NotificationSentence item={current} locale={locale} style="banner" />
            </span>
            <span className="mt-0.5 block text-xs font-bold text-[#b5764f]">{text("Vừa xong")} · {text("Chạm để xem bài viết")}</span>
          </span>
          <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-extrabold text-cinnabar shadow-sm ring-1 ring-[#f6d3c2]">{text("Xem →")}</span>
        </button>
        <button type="button" data-toast-close aria-label={text("Đóng thông báo")} className="-mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-soft" onClick={close}>
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
