"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { useLocale, useText } from "@/i18n/locale";
import { NotificationSentence } from "./notification-text";
import { socialService } from "@/lib/live/client";
import type { SocialService } from "@/lib/live/social";
import { useRoomTermsAccepted } from "./live/room-terms";
import { RoomAvatar } from "./live/room-avatar";
import { ago, isMomentInteraction, notificationHref, notificationLine, notificationText, sortNotifications, unreadCount, type AppNotification } from "@/lib/live/social-logic";

const MOMENTS_PATH = "/tro-chuyen/khoanh-khac/";
/** v35: sent when a notification points at a post while the Moments page is already open, so it scrolls there right away. */
export const FOCUS_POST_EVENT = "sayhi-focus-post";

/** Tap on a notification: on the Moments page itself, scroll to the post instead of navigating to the same page. */
export function openNotificationTarget(item: Pick<AppNotification, "type" | "from" | "pid">, navigate: (href: string) => void) {
  const href = notificationHref(item);
  const here = typeof window !== "undefined" && window.location.pathname.replace(/\/?$/, "/") === MOMENTS_PATH;
  if (here && href.startsWith(MOMENTS_PATH) && item.pid) {
    window.history.replaceState(window.history.state, "", href);
    window.dispatchEvent(new CustomEvent(FOCUS_POST_EVENT, { detail: item.pid }));
    return;
  }
  navigate(href);
}

/* ---------------------------------------------------------------- sound: a soft temple-bell "boong" synthesized with WebAudio */
let ctx: AudioContext | null = null;
let unlocked = false;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  ctx ??= new Ctx();
  return ctx;
}

/** iOS only lets audio start inside a tap: unlock the context on the first touch anywhere (same idea as primeAudio). */
function installUnlock() {
  if (unlocked || typeof window === "undefined") return;
  unlocked = true;
  const unlock = () => {
    const c = audio();
    if (c && c.state !== "running") void c.resume().catch(() => undefined);
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("touchend", unlock, { passive: true });
  window.addEventListener("keydown", unlock);
}

/** Returns false when the sound could not play (audio still locked before the first tap). */
export function playBellSound(): boolean {
  const c = audio();
  if (!c || c.state !== "running") {
    if (c) void c.resume().catch(() => undefined);
    if (!c || c.state !== "running") return false;
  }
  try {
    const t0 = c.currentTime + 0.32; // when the log meets the bell
    const master = c.createGain();
    master.gain.value = 0.55;
    master.connect(c.destination);
    // hum, prime, tierce (slightly flat), quint, nominal: partials of a large cast bell
    const f0 = 196;
    const partials: [number, number, number][] = [
      [0.5, 0.22, 4.2],
      [1, 0.3, 3.6],
      [1.19, 0.16, 2.8],
      [1.5, 0.1, 2.2],
      [2, 0.08, 1.6],
      [2.74, 0.035, 0.9],
    ];
    for (const [ratio, level, decay] of partials) {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "sine";
      osc.frequency.value = f0 * ratio;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(level, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + decay + 0.05);
    }
    // soft wooden "thock" of the log
    const len = Math.floor(c.sampleRate * 0.08);
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
    const noise = c.createBufferSource();
    noise.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    const ng = c.createGain();
    ng.gain.value = 0.35;
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(master);
    noise.start(t0);
    return true;
  } catch {
    return false;
  }
}

/* ---------------------------------------------------------------- art: the owner's photo, background removed, split into two layers */
/** Canvas of both layers: 136x128 px (2x), displayed 68x64 CSS px. */
export function TempleBellArt({ ringing }: { ringing: boolean }) {
  return (
    <span aria-hidden data-ringing={ringing ? "1" : "0"} className={`temple-bell relative block h-16 w-[68px] ${ringing ? "is-ringing" : ""}`}>
      <img src="/bell/chuong-bell.webp" alt="" width={68} height={64} draggable={false} className="tb-bell absolute inset-0 h-full w-full" />
      <img src="/bell/chuong-log.webp" alt="" width={68} height={64} draggable={false} className="tb-log absolute inset-0 h-full w-full" />
    </span>
  );
}

const CSS = `
.temple-bell .tb-bell { transform-origin: 73.5% 0%; }
.temple-bell .tb-log { transform-origin: 25.5% 0%; }
.temple-bell:not(.is-ringing) .tb-log { animation: tb-idle 5s ease-in-out infinite; }
.temple-bell.is-ringing .tb-log { animation: tb-swing 1.5s cubic-bezier(.4,0,.6,1) 1; }
.temple-bell.is-ringing .tb-bell { animation: tb-shake 2.2s ease-out 0.36s 1; }
@keyframes tb-idle {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(1.2deg); }
}
/* back swing, strike at ~24% (0.36 s, when the boong starts), small rebound, settle */
@keyframes tb-swing {
  0% { transform: rotate(0deg); animation-timing-function: ease-out; }
  16% { transform: rotate(20deg); animation-timing-function: ease-in; }
  24% { transform: rotate(-1.5deg); animation-timing-function: ease-out; }
  34% { transform: rotate(9deg); animation-timing-function: ease-in-out; }
  46% { transform: rotate(2deg); }
  58% { transform: rotate(5deg); }
  72% { transform: rotate(1deg); }
  100% { transform: rotate(0deg); }
}
@keyframes tb-shake {
  0% { transform: rotate(0deg); }
  7% { transform: rotate(-5deg); }
  18% { transform: rotate(4deg); }
  31% { transform: rotate(-3deg); }
  45% { transform: rotate(2.2deg); }
  60% { transform: rotate(-1.4deg); }
  76% { transform: rotate(0.8deg); }
  90% { transform: rotate(-0.3deg); }
  100% { transform: rotate(0deg); }
}
@media (prefers-reduced-motion: reduce) {
  .temple-bell .tb-log, .temple-bell.is-ringing .tb-log, .temple-bell.is-ringing .tb-bell { animation: none; }
}
`;

/* ---------------------------------------------------------------- bell + list */
/**
 * Temple bell: unread badge, rings on new notifications, opens the notification list.
 * Top-left of the Trò chuyện page; v35: also top-right of the Khoảnh khắc page (compact).
 */
export function TempleBell({ compact = false, momentsTitle = false }: { compact?: boolean; momentsTitle?: boolean }) {
  const router = useRouter();
  const text = useText();
  const locale = useLocale();
  const accepted = useRoomTermsAccepted();
  const [svc, setSvc] = useState<SocialService | null>(null);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);
  const [ringing, setRinging] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const known = useRef<Set<string> | null>(null);
  const ringTimer = useRef<number | null>(null);
  const lastRing = useRef(0);

  useEffect(() => installUnlock(), []);

  useEffect(() => {
    if (!accepted) return;
    let alive = true;
    const stops: (() => void)[] = [];
    socialService().then((service) => {
      if (!alive) return;
      setSvc(service);
      stops.push(service.watchNotifications(setItems));
      stops.push(service.watchBlocks((mine, others) => setHidden(new Set([...mine, ...others]))));
    }).catch(() => undefined);
    return () => {
      alive = false;
      stops.forEach((stop) => stop());
    };
  }, [accepted]);

  const visible = sortNotifications(items.filter((item) => !hidden.has(item.from)));
  const unread = unreadCount(visible);
  const ids = visible.map((item) => item.id).join(",");

  const ring = useCallback(() => {
    const t = Date.now();
    if (t - lastRing.current < 1500) return;
    lastRing.current = t;
    setRinging(true);
    playBellSound();
    if (ringTimer.current) window.clearTimeout(ringTimer.current);
    ringTimer.current = window.setTimeout(() => setRinging(false), 2700);
  }, []);

  useEffect(() => {
    if (!svc) return;
    const current = new Set(ids ? ids.split(",") : []);
    if (known.current === null) {
      known.current = current; // first load: old notifications never ring
      return;
    }
    let fresh = false;
    for (const id of current) {
      if (!known.current.has(id)) {
        const item = visible.find((n) => n.id === id);
        if (item && !item.read) fresh = true;
      }
    }
    known.current = current;
    if (fresh) ring();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, svc]);

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, [open]);

  const label = unread ? text("Thông báo, {n} chưa đọc", { n: unread }) : text("Thông báo");

  return (
    <>
      <style>{CSS}</style>
      <button
        type="button"
        data-temple-bell
        data-ringing={ringing ? "1" : "0"}
        data-unread={unread}
        aria-label={label}
        aria-haspopup="dialog"
        className={`relative grid shrink-0 place-items-center rounded-2xl active:scale-95 ${compact ? "h-12 w-[52px]" : "h-16 w-[68px]"}`}
        onClick={() => { audio()?.resume?.().catch(() => undefined); setNow(Date.now()); setOpen(true); }}
      >
        {compact ? <span className="block origin-center scale-[0.72]"><TempleBellArt ringing={ringing} /></span> : <TempleBellArt ringing={ringing} />}
        {unread ? (
          <span data-bell-badge className={`absolute grid h-5 min-w-5 place-items-center ${compact ? "-top-0.5 right-0" : "-top-1.5 -right-1.5"} rounded-full bg-[#e23d2b] px-1 text-[11px] font-extrabold text-white shadow`}>
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className={`fixed inset-0 z-50 flex items-start ${compact ? "justify-end" : "justify-start"} bg-ink/40 px-3 pt-[max(0.8rem,env(safe-area-inset-top))]`} role="dialog" aria-modal="true" aria-label={text("Thông báo")} onClick={() => setOpen(false)}>
          <div className="max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-4 shadow-xl" onClick={(event) => event.stopPropagation()} data-notif-list>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold">{text(momentsTitle ? "Thông báo tương tác" : "Thông báo")}</h2>
              <button type="button" data-mark-all className="text-sm font-extrabold text-cinnabar disabled:opacity-40" disabled={!svc || unread === 0} onClick={() => svc && void svc.markAllNotificationsRead(visible.filter((n) => !n.read).map((n) => n.id)).catch(() => undefined)}>
                {text("Đánh dấu đã đọc")}
              </button>
            </div>
            <ul className="mt-3 space-y-2">
              {visible.length === 0 ? <li className="py-6 text-center text-sm font-bold text-soft">{text("Chưa có thông báo mới.")}</li> : null}
              {visible.map((item) => {
                const when = ago(item.at, now);
                const moment = isMomentInteraction(item);
                const line = notificationLine(item);
                const icon = item.type === "comment" ? "💬" : line.reaction?.emoji;
                const href = notificationHref(item);
                const onTap = (event: MouseEvent<HTMLAnchorElement>) => {
                  if (svc && !item.read) void svc.markNotificationRead(item.id).catch(() => undefined);
                  setOpen(false);
                  if (moment) {
                    event.preventDefault();
                    openNotificationTarget(item, (to) => router.push(to));
                  }
                };
                return (
                  <li key={item.id}>
                    <Link
                      href={href}
                      data-notif={item.type}
                      data-notif-read={item.read ? "1" : "0"}
                      data-notif-reaction={item.type === "like" ? (item.reaction ?? "like") : undefined}
                      className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${item.read ? "bg-[#f8f5ef]" : moment ? "bg-[#fff1e6]" : "bg-[#e8f1ff]"}`}
                      onClick={onTap}
                    >
                      <span className="relative shrink-0">
                        <RoomAvatar uid={item.from} face={item.face} size={40} label={item.name} />
                        {moment && icon ? (
                          <span aria-hidden data-notif-emoji className="absolute -right-1.5 -bottom-1 grid h-5 w-5 place-items-center rounded-full bg-white text-[12px] leading-none shadow ring-1 ring-[#f1e0d0]">{icon}</span>
                        ) : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm leading-5 ${item.read ? "font-bold" : "font-extrabold"}`}>
                          {moment ? <NotificationSentence item={item} locale={locale} /> : text(notificationText(item.type), { name: item.name })}
                        </span>
                        <span className="block text-xs font-bold text-soft">{when.unit === "vừa xong" ? text("vừa xong") : `${when.n} ${text(when.unit)}`}</span>
                      </span>
                      {item.read ? null : <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${moment ? "bg-[#e23d2b]" : "bg-[#3b82f6]"}`} aria-hidden />}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <button type="button" className="mt-3 h-11 w-full font-extrabold text-soft" onClick={() => setOpen(false)}>{text("Đóng")}</button>
          </div>
        </div>
      ) : null}
    </>
  );
}
