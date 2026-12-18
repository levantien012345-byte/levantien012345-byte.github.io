"use client";

import { useLayoutEffect, useRef } from "react";
import { ROSE_FLIGHT_MS, ROSE_FLY_END, ROSE_IMAGE, ROSE_SIZE, resolveRoseFlight, roseFrames, type Box } from "@/lib/live/rose";
import type { GiftKind } from "@/lib/live/logic";

export type RoseTrip = { id: string; from: string; to: string; type?: GiftKind };

const SPARKLES = [0, 1, 2, 3, 4, 5];

/** Every flying gift in the air (rose, bomb, egg): arcs from sender avatar to recipient avatar with a custom impact effect. */
export function RoseFlights({ trips, rectOf, onDone }: { trips: RoseTrip[]; rectOf: (uid: string) => Box | null; onDone: (id: string) => void }) {
  if (trips.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden>
      {trips.map((trip) => <GiftFlightView key={trip.id} trip={trip} rectOf={rectOf} onDone={onDone} />)}
    </div>
  );
}

function GiftFlightView({ trip, rectOf, onDone }: { trip: RoseTrip; rectOf: (uid: string) => Box | null; onDone: (id: string) => void }) {
  const kind: GiftKind = trip.type === "bomb" || trip.type === "egg" ? trip.type : "rose";
  const projectile = useRef<HTMLDivElement | null>(null);
  const glow = useRef<HTMLSpanElement | null>(null);
  const impact = useRef<HTMLSpanElement | null>(null);
  const sparkles = useRef<(HTMLSpanElement | null)[]>([]);
  const finished = useRef(false);

  useLayoutEffect(() => {
    const done = () => {
      if (finished.current) return;
      finished.current = true;
      onDone(trip.id);
    };
    const el = projectile.current;
    if (!el || typeof el.animate !== "function") {
      done();
      return;
    }
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    let flight;
    try {
      flight = resolveRoseFlight(rectOf(trip.from), rectOf(trip.to), viewport);
    } catch {
      flight = resolveRoseFlight(null, null, viewport);
    }
    const half = ROSE_SIZE / 2;
    const frames = roseFrames(flight);
    const animations: Animation[] = [];
    const mainAnim = el.animate(
      frames.map((f) => ({ offset: f.offset, opacity: f.opacity, transform: `translate(${f.x - half}px, ${f.y - half}px) rotate(${f.rotate}deg) scale(${f.scale})` })),
      { duration: ROSE_FLIGHT_MS, easing: "linear", fill: "both" },
    );
    animations.push(mainAnim);
    mainAnim.onfinish = done;
    mainAnim.oncancel = done;

    const glowSize = ROSE_SIZE * 2.4;
    const g = glow.current;
    if (g) {
      const at = `translate(${flight.end.x - glowSize / 2}px, ${flight.end.y - glowSize / 2}px)`;
      animations.push(g.animate(
        [
          { offset: 0, opacity: 0, transform: `${at} scale(0.3)` },
          { offset: ROSE_FLY_END - 0.04, opacity: 0, transform: `${at} scale(0.3)` },
          { offset: 0.86, opacity: 0.95, transform: `${at} scale(1.08)` },
          { offset: 1, opacity: 0, transform: `${at} scale(1.45)` },
        ],
        { duration: ROSE_FLIGHT_MS, easing: "ease-out", fill: "both" },
      ));
    }

    const imp = impact.current;
    if (imp) {
      const at = `translate(${flight.end.x - 22}px, ${flight.end.y - 22}px)`;
      const endDrop = kind === "egg" ? " translateY(18px)" : "";
      animations.push(imp.animate(
        [
          { offset: 0, opacity: 0, transform: `${at} scale(0.2)` },
          { offset: ROSE_FLY_END - 0.03, opacity: 0, transform: `${at} scale(0.2)` },
          { offset: 0.84, opacity: 1, transform: `${at} scale(1.25)` },
          { offset: 1, opacity: 0, transform: `${at}${endDrop} scale(1.05)` },
        ],
        { duration: ROSE_FLIGHT_MS, easing: "ease-out", fill: "both" },
      ));
    }

    sparkles.current.forEach((node, i) => {
      if (!node) return;
      const angle = (Math.PI * 2 * i) / SPARKLES.length - Math.PI / 2;
      const dx = Math.cos(angle) * ROSE_SIZE * (kind === "bomb" ? 1.05 : 0.85);
      const dy = Math.sin(angle) * ROSE_SIZE * (kind === "bomb" ? 1.05 : 0.85) + (kind === "egg" ? 16 : 0);
      const base = `translate(${flight.end.x - 8}px, ${flight.end.y - 8}px)`;
      animations.push(node.animate(
        [
          { offset: 0, opacity: 0, transform: `${base} scale(0)` },
          { offset: ROSE_FLY_END - 0.02, opacity: 0, transform: `${base} scale(0)` },
          { offset: 0.87, opacity: 1, transform: `${base} translate(${dx * 0.65}px, ${dy * 0.65}px) scale(1.15)` },
          { offset: 1, opacity: 0, transform: `${base} translate(${dx}px, ${dy}px) scale(0.45)` },
        ],
        { duration: ROSE_FLIGHT_MS, easing: "ease-out", fill: "both" },
      ));
    });
    const guard = window.setTimeout(done, ROSE_FLIGHT_MS + 600);
    return () => {
      window.clearTimeout(guard);
      animations.forEach((animation) => { animation.oncancel = null; animation.onfinish = null; animation.cancel(); });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const glowSize = ROSE_SIZE * 2.4;
  const glowBg =
    kind === "bomb"
      ? "radial-gradient(circle, rgba(255,140,40,0.85) 0%, rgba(120,115,110,0.5) 48%, rgba(80,80,80,0) 74%)"
      : kind === "egg"
        ? "radial-gradient(circle, rgba(255,212,59,0.92) 0%, rgba(255,243,191,0.6) 48%, rgba(255,212,59,0) 74%)"
        : "radial-gradient(circle, rgba(255,120,150,0.85) 0%, rgba(230,40,70,0.35) 45%, rgba(230,40,70,0) 70%)";

  const particleFor = (i: number) => {
    if (kind === "bomb") return i % 3 === 0 ? "💨" : i % 3 === 1 ? "⭐" : "✨";
    if (kind === "egg") return i % 2 === 0 ? "💧" : "🥚";
    return i % 2 ? "❤️" : "✦";
  };

  return (
    <>
      <span ref={glow} className="absolute top-0 left-0 rounded-full opacity-0" style={{ width: glowSize, height: glowSize, background: glowBg }} />
      {kind !== "rose" ? (
        <span ref={impact} className="absolute top-0 left-0 grid h-11 w-11 place-items-center text-[34px] leading-none opacity-0">
          {kind === "bomb" ? "💥" : "🍳"}
        </span>
      ) : null}
      {SPARKLES.map((i) => (
        <span key={i} ref={(node) => { sparkles.current[i] = node; }} className="absolute top-0 left-0 text-[14px] leading-none opacity-0" style={{ width: 16, height: 16, color: kind === "rose" ? (i % 2 ? "#ffd86b" : "#ff8fb0") : undefined }}>
          {particleFor(i)}
        </span>
      ))}
      <div ref={projectile} className="absolute top-0 left-0 grid place-items-center opacity-0 will-change-transform" style={{ width: ROSE_SIZE, height: ROSE_SIZE }}>
        {kind === "rose" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ROSE_IMAGE} alt="" width={ROSE_SIZE} height={ROSE_SIZE} draggable={false} className="drop-shadow-[0_4px_6px_rgba(120,0,20,0.35)]" style={{ width: ROSE_SIZE, height: ROSE_SIZE }} />
        ) : (
          <span className="text-[32px] leading-none drop-shadow-[0_4px_6px_rgba(0,0,0,0.25)]">{kind === "bomb" ? "💣" : "🥚"}</span>
        )}
      </div>
    </>
  );
}
