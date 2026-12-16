"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useText } from "@/i18n/locale";
import { socialService } from "@/lib/live/client";
import type { SocialService } from "@/lib/live/social";
import { ago, notificationHref, notificationText, sortNotifications, unreadCount, type AppNotification } from "@/lib/live/social-logic";
import { useRoomTermsAccepted } from "./live/room-terms";
import { RoomAvatar } from "./live/room-avatar";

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

/* ---------------------------------------------------------------- art */
/** Vietnamese temple bell (chuông chùa) hanging from a beam, with the wooden log striker on ropes. */
export function TempleBellArt({ ringing, size = 44 }: { ringing: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden data-ringing={ringing ? "1" : "0"} className={`temple-bell ${ringing ? "is-ringing" : ""}`}>
      <defs>
        <linearGradient id="tb-bronze" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#2b2118" />
          <stop offset="0.28" stopColor="#6b5136" />
          <stop offset="0.5" stopColor="#4a3826" />
          <stop offset="0.8" stopColor="#2a2017" />
          <stop offset="1" stopColor="#1a140e" />
        </linearGradient>
        <linearGradient id="tb-wood" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#d8b98a" />
          <stop offset="0.5" stopColor="#b08a55" />
          <stop offset="1" stopColor="#7d5c34" />
        </linearGradient>
        <linearGradient id="tb-beam" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#7a4a26" />
          <stop offset="1" stopColor="#4a2a14" />
        </linearGradient>
      </defs>
      {/* beam and carved brackets */}
      <rect x="0" y="1" width="48" height="4.2" rx="1" fill="url(#tb-beam)" />
      <path d="M0 5.2h48v1.2H0z" fill="#c8952e" opacity="0.75" />
      <path d="M4 1.5c1.5 2 3 2 4.5 0M39.5 1.5c1.5 2 3 2 4.5 0" stroke="#e0b04a" strokeWidth="0.6" fill="none" opacity="0.8" />
      {/* bell */}
      <g className="tb-bell">
        <rect x="29.6" y="5" width="2.2" height="3.4" rx="1" fill="#3a2c1e" />
        <path d="M30.7 7.2c-6.2 0-8.6 3.4-9 9.2c-0.3 5.2-0.8 9.4-2.6 12.6c-0.5 0.9 0 1.8 1 1.8h21.2c1 0 1.5-0.9 1-1.8c-1.8-3.2-2.3-7.4-2.6-12.6c-0.4-5.8-2.8-9.2-9-9.2z" fill="url(#tb-bronze)" stroke="#1a130c" strokeWidth="0.5" />
        {/* gold bands and bosses */}
        <path d="M22.2 12.4c5.6 1.4 11.4 1.4 17 0" stroke="#d9a83c" strokeWidth="0.7" fill="none" />
        <path d="M21.7 16.2c6 1.3 12 1.3 18 0" stroke="#d9a83c" strokeWidth="0.6" fill="none" opacity="0.9" />
        {[24.6, 27.1, 29.6, 32.1, 34.6, 37.1].map((x) => <circle key={x} cx={x} cy={14.3} r="0.55" fill="#e6bb55" />)}
        <circle cx="30.7" cy="21.6" r="2.6" fill="none" stroke="#d9a83c" strokeWidth="0.7" />
        <path d="M30.7 19.9v3.4M29 21.6h3.4" stroke="#d9a83c" strokeWidth="0.5" />
        <path d="M21.4 25.8c6.2 1.2 12.4 1.2 18.6 0" stroke="#d9a83c" strokeWidth="0.6" fill="none" opacity="0.9" />
        <path d="M19.6 29.6c7.4 1.2 14.8 1.2 22.2 0" stroke="#d9a83c" strokeWidth="0.8" fill="none" />
        <path d="M26.2 10.4c-1 1.6-1.4 3.6-1.5 6" stroke="#a88a5e" strokeWidth="0.6" fill="none" opacity="0.45" />
      </g>
      {/* wooden log striker on two ropes */}
      <g className="tb-log">
        <path d="M6.5 5.2L9.2 22.5M20.5 5.2L17.6 22.5" stroke="#c9b18a" strokeWidth="0.7" />
        <rect x="6.4" y="21.4" width="14" height="4.2" rx="2.1" fill="url(#tb-wood)" stroke="#5e4322" strokeWidth="0.5" />
        <path d="M9 23.5h9" stroke="#8a6738" strokeWidth="0.4" opacity="0.7" />
        <ellipse cx="19.6" cy="23.5" rx="0.9" ry="2.1" fill="#caa674" stroke="#5e4322" strokeWidth="0.4" />
      </g>
    </svg>
  );
}

const CSS = `
.temple-bell .tb-bell { transform-box: fill-box; transform-origin: 50% 0%; }
.temple-bell .tb-log { transform-box: fill-box; transform-origin: 50% 0%; }
.temple-bell.is-ringing .tb-log { animation: tb-swing 1.3s cubic-bezier(.45,0,.55,1) 1; }
.temple-bell.is-ringing .tb-bell { animation: tb-shake 1.9s ease-out 0.32s 1; }
@keyframes tb-swing {
  0% { transform: rotate(0deg); }
  18% { transform: rotate(-16deg); }
  32% { transform: rotate(9deg); }
  46% { transform: rotate(-4deg); }
  62% { transform: rotate(2deg); }
  100% { transform: rotate(0deg); }
}
@keyframes tb-shake {
  0% { transform: rotate(0deg); }
  8% { transform: rotate(-7deg); }
  20% { transform: rotate(6deg); }
  34% { transform: rotate(-4.5deg); }
  50% { transform: rotate(3deg); }
  66% { transform: rotate(-2deg); }
  82% { transform: rotate(1deg); }
  100% { transform: rotate(0deg); }
}
@media (prefers-reduced-motion: reduce) {
  .temple-bell.is-ringing .tb-log, .temple-bell.is-ringing .tb-bell { animation: none; }
}
`;

/* ---------------------------------------------------------------- bell + list */
/** Top-left temple bell on the Trò chuyện page: unread badge, rings on new notifications, opens the notification list. */
export function TempleBell() {
  const text = useText();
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
    ringTimer.current = window.setTimeout(() => setRinging(false), 2400);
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
        className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-[#3a2a1c] to-[#221810] shadow-md active:scale-95"
        onClick={() => { audio()?.resume?.().catch(() => undefined); setNow(Date.now()); setOpen(true); }}
      >
        <TempleBellArt ringing={ringing} size={44} />
        {unread ? (
          <span data-bell-badge className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#e23d2b] px-1 text-[11px] font-extrabold text-white shadow">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-start bg-ink/40 px-3 pt-[max(0.8rem,env(safe-area-inset-top))]" role="dialog" aria-modal="true" aria-label={text("Thông báo")} onClick={() => setOpen(false)}>
          <div className="max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-4 shadow-xl" onClick={(event) => event.stopPropagation()} data-notif-list>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold">{text("Thông báo")}</h2>
              <button type="button" data-mark-all className="text-sm font-extrabold text-cinnabar disabled:opacity-40" disabled={!svc || unread === 0} onClick={() => svc && void svc.markAllNotificationsRead(visible.filter((n) => !n.read).map((n) => n.id)).catch(() => undefined)}>
                {text("Đánh dấu đã đọc")}
              </button>
            </div>
            <ul className="mt-3 space-y-2">
              {visible.length === 0 ? <li className="py-6 text-center text-sm font-bold text-soft">{text("Chưa có thông báo mới.")}</li> : null}
              {visible.map((item) => {
                const when = ago(item.at, now);
                return (
                  <li key={item.id}>
                    <Link
                      href={notificationHref(item)}
                      data-notif={item.type}
                      data-notif-read={item.read ? "1" : "0"}
                      className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${item.read ? "bg-[#f8f5ef]" : "bg-[#e8f1ff]"}`}
                      onClick={() => { if (svc && !item.read) void svc.markNotificationRead(item.id).catch(() => undefined); setOpen(false); }}
                    >
                      <RoomAvatar uid={item.from} face={item.face} size={40} label={item.name} />
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm leading-5 ${item.read ? "font-bold" : "font-extrabold"}`}>{text(notificationText(item.type), { name: item.name })}</span>
                        <span className="block text-xs font-bold text-soft">{when.unit === "vừa xong" ? text("vừa xong") : `${when.n} ${text(when.unit)}`}</span>
                      </span>
                      {item.read ? null : <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#3b82f6]" aria-hidden />}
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
