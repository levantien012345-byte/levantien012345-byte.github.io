"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight, X } from "lucide-react";
import { useLocale, useText } from "@/i18n/locale";
import { LIVE_ROOMS_READY } from "@/lib/live/config";
import { socialService } from "@/lib/live/client";
import type { SocialService } from "@/lib/live/social";
import { ago, isMomentInteraction, mergeToastQueue, notificationHref, notificationLine, sortNotifications, type AppNotification } from "@/lib/live/social-logic";
import { useRoomTermsAccepted } from "./live/room-terms";
import { openNotificationTarget } from "./temple-bell";
import { NotificationSentence } from "./notification-text";

export const TOAST_SHOW_MS = 5500;

function emojiOf(item: AppNotification) {
  return item.type === "comment" ? "💬" : notificationLine(item, "banner").reaction?.emoji ?? "👍";
}

/**
 * v35 compact: ONE slim single-line bar at the top when someone reacts to or comments on my Khoảnh khắc while I use the app.
 * One new notification: tap = mark read + open that post. Two or more: the bar shows the newest + "+N" and expands
 * into a small dropdown list. Only notifications that arrive after watching started pop up (old unread ones never spam).
 */
export function MomentsToast() {
  const text = useText();
  const locale = useLocale();
  const router = useRouter();
  const accepted = useRoomTermsAccepted();
  const [svc, setSvc] = useState<SocialService | null>(null);
  const [queue, setQueue] = useState<AppNotification[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [timerKey, setTimerKey] = useState(0);
  const [now, setNow] = useState(() => Date.now());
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
        ));
        // a notification read or deleted elsewhere leaves the bar too
        const byId = new Map(list.map((item) => [item.id, item]));
        known.current = ids;
        setQueue((current) => {
          const kept = current.filter((item) => { const live = byId.get(item.id); return live && !live.read; });
          return fresh.length ? mergeToastQueue(kept, fresh) : kept.length === current.length ? current : kept;
        });
        if (fresh.length) setTimerKey((k) => k + 1);
      }));
    }).catch(() => undefined);
    return () => {
      alive = false;
      stops.forEach((stop) => stop());
    };
  }, [accepted]);

  const count = queue.length;
  const newest = queue[0] ?? null;
  const newestId = newest?.id ?? null;
  const multi = count >= 2;
  const open = expanded && multi;

  // Collapsed: hide the whole bar ~5.5 s after the latest arrival. Expanded: paused until the user closes it or picks an item.
  useEffect(() => {
    if (!newestId || open) return;
    const id = window.setTimeout(() => { setQueue([]); setExpanded(false); }, TOAST_SHOW_MS);
    return () => window.clearTimeout(id);
  }, [newestId, timerKey, open]);

  useEffect(() => {
    if (count < 2 && expanded) setExpanded(false);
  }, [count, expanded]);

  useEffect(() => {
    if (open) setNow(Date.now());
  }, [open]);

  if (!newest) return null;

  const dismissAll = () => { setQueue([]); setExpanded(false); };
  const goTo = (item: AppNotification) => {
    if (svc && !item.read) void svc.markNotificationRead(item.id).catch(() => undefined);
    setQueue((q) => q.filter((x) => x.id !== item.id));
    setExpanded(false);
    openNotificationTarget(item, (href) => router.push(href));
  };
  const markAll = () => {
    if (svc) void svc.markAllNotificationsRead(queue.map((item) => item.id)).catch(() => undefined);
    dismissAll();
  };
  const onBarTap = () => {
    if (multi) setExpanded((v) => !v);
    else goTo(newest);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-3 pt-[max(0.5rem,env(safe-area-inset-top))]" aria-live="polite">
      <div className="pointer-events-auto w-full max-w-[440px]">
        <div
          data-moments-toast={newest.type}
          data-toast-count={count}
          data-toast-expanded={open ? "1" : "0"}
          data-toast-href={notificationHref(newest)}
          role="status"
          className="moments-toast-pop flex h-12 items-center gap-2 rounded-full border border-[#f3a27f] bg-[#fff8f1] pl-1.5 pr-1 shadow-[0_6px_18px_rgba(150,70,40,0.16)]"
        >
          <button
            type="button"
            data-toast-open
            aria-expanded={multi ? open : undefined}
            aria-label={multi ? text("{n} thông báo mới", { n: count }) : undefined}
            className="flex h-full min-w-0 flex-1 items-center gap-2 text-left"
            onClick={onBarTap}
          >
            <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#ffe6d8] text-[19px] leading-none">{emojiOf(newest)}</span>
            <span className="block min-w-0 flex-1 truncate text-[13px] leading-5 font-bold text-ink">
              <NotificationSentence item={newest} locale={locale} style="banner" />
            </span>
            {multi ? (
              <>
                <span data-toast-more className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-cinnabar px-1.5 text-xs font-extrabold text-white">+{count - 1}</span>
                <ChevronDown aria-hidden className={"h-4 w-4 shrink-0 text-cinnabar transition-transform " + (open ? "rotate-180" : "")} />
              </>
            ) : (
              <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-white py-1 pl-2.5 pr-1.5 text-xs font-extrabold text-cinnabar shadow-sm ring-1 ring-[#f6d3c2]">
                {text("Xem")}<ChevronRight aria-hidden className="h-3.5 w-3.5 rtl:rotate-180" />
              </span>
            )}
          </button>
          <button type="button" data-toast-close aria-label={text("Đóng thông báo")} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-soft" onClick={dismissAll}>
            <X className="h-4 w-4" />
          </button>
        </div>

        {open ? (
          <div data-toast-list className="moments-toast-pop mt-1.5 overflow-hidden rounded-3xl border border-[#f3d3bf] bg-white shadow-[0_10px_28px_rgba(150,70,40,0.18)]">
            <div className="flex items-center justify-between gap-2 px-3.5 pt-2.5 pb-1">
              <span className="text-sm font-extrabold">{text("{n} thông báo mới", { n: count })}</span>
              <button type="button" data-toast-mark-all className="flex items-center gap-1 text-xs font-extrabold text-cinnabar" onClick={markAll}>
                <Check className="h-3.5 w-3.5" aria-hidden />{text("Đánh dấu đã đọc")}
              </button>
            </div>
            <ul className="max-h-[55vh] space-y-1.5 overflow-y-auto px-2 pb-2">
              {queue.map((item) => {
                const when = ago(item.at, now);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      data-toast-item={item.type}
                      data-toast-item-href={notificationHref(item)}
                      className="flex w-full items-center gap-2.5 rounded-2xl bg-[#fff1e6] px-2.5 py-2 text-left"
                      onClick={() => goTo(item)}
                    >
                      <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[17px] leading-none shadow-sm">{emojiOf(item)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] leading-[18px] font-bold text-ink"><NotificationSentence item={item} locale={locale} /></span>
                        <span className="block text-[11px] font-bold text-soft">{when.unit === "vừa xong" ? text("Vừa xong") : when.n + " " + text(when.unit)}</span>
                      </span>
                      <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-soft rtl:rotate-180" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
