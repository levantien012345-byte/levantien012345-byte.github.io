"use client";

import { useLayoutEffect, useRef } from "react";
import { ROSE_FLIGHT_MS, ROSE_FLY_END, ROSE_IMAGE, ROSE_SIZE, resolveRoseFlight, roseFrames, type Box } from "@/lib/live/rose";

export type RoseTrip = { id: string; from: string; to: string };

const SPARKLES = [0, 1, 2, 3, 4, 5];

/** Every rose in the air: flies from the sender's avatar to the recipient's avatar (all roses at once if several are sent). */
export function RoseFlights({ trips, rectOf, onDone }: { trips: RoseTrip[]; rectOf: (uid: string) => Box | null; onDone: (id: string) => void }) {
  if (trips.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden>
      {trips.map((trip) => <RoseFlightView key={trip.id} trip={trip} rectOf={rectOf} onDone={onDone} />)}
    </div>
  );
}

function RoseFlightView({ trip, rectOf, onDone }: { trip: RoseTrip; rectOf: (uid: string) => Box | null; onDone: (id: string) => void }) {
  const rose = useRef<HTMLImageElement | null>(null);
  const glow = useRef<HTMLSpanElement | null>(null);
  const sparkles = useRef<(HTMLSpanElement | null)[]>([]);
  const finished = useRef(false);

  useLayoutEffect(() => {
    const done = () => {
      if (finished.current) return;
      finished.current = true;
      onDone(trip.id);
    };
    const el = rose.current;
    // No Web Animations support: skip the animation, never block the room.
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
    const roseAnimation = el.animate(
      frames.map((f) => ({ offset: f.offset, opacity: f.opacity, transform: `translate(${f.x - half}px, ${f.y - half}px) rotate(${f.rotate}deg) scale(${f.scale})` })),
      { duration: ROSE_FLIGHT_MS, easing: "linear", fill: "both" },
    );
    animations.push(roseAnimation);
    roseAnimation.onfinish = done;
    roseAnimation.oncancel = done;

    // Bloom on arrival: a soft red-pink glow and a few sparkles above the recipient.
    const glowSize = ROSE_SIZE * 2.4;
    const g = glow.current;
    if (g) {
      const at = `translate(${flight.end.x - glowSize / 2}px, ${flight.end.y - glowSize / 2}px)`;
      animations.push(g.animate(
        [
          { offset: 0, opacity: 0, transform: `${at} scale(0.3)` },
          { offset: ROSE_FLY_END - 0.04, opacity: 0, transform: `${at} scale(0.3)` },
          { offset: 0.88, opacity: 0.95, transform: `${at} scale(1)` },
          { offset: 1, opacity: 0, transform: `${at} scale(1.4)` },
        ],
        { duration: ROSE_FLIGHT_MS, easing: "ease-out", fill: "both" },
      ));
    }
    sparkles.current.forEach((node, i) => {
      if (!node) return;
      const angle = (Math.PI * 2 * i) / SPARKLES.length - Math.PI / 2;
      const dx = Math.cos(angle) * ROSE_SIZE * 0.8;
      const dy = Math.sin(angle) * ROSE_SIZE * 0.8;
      const base = `translate(${flight.end.x - 6}px, ${flight.end.y - 6}px)`;
      animations.push(node.animate(
        [
          { offset: 0, opacity: 0, transform: `${base} scale(0)` },
          { offset: ROSE_FLY_END - 0.02, opacity: 0, transform: `${base} scale(0)` },
          { offset: 0.88, opacity: 1, transform: `${base} translate(${dx * 0.6}px, ${dy * 0.6}px) scale(1.1)` },
          { offset: 1, opacity: 0, transform: `${base} translate(${dx}px, ${dy}px) scale(0.4)` },
        ],
        { duration: ROSE_FLIGHT_MS, easing: "ease-out", fill: "both" },
      ));
    });
    const guard = window.setTimeout(done, ROSE_FLIGHT_MS + 600);
    return () => {
      window.clearTimeout(guard);
      animations.forEach((animation) => { animation.oncancel = null; animation.onfinish = null; animation.cancel(); });
    };
    // The trip is fixed for its whole life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const glowSize = ROSE_SIZE * 2.4;
  return (
    <>
      <span ref={glow} className="absolute top-0 left-0 rounded-full opacity-0" style={{ width: glowSize, height: glowSize, background: "radial-gradient(circle, rgba(255,120,150,0.85) 0%, rgba(230,40,70,0.35) 45%, rgba(230,40,70,0) 70%)" }} />
      {SPARKLES.map((i) => (
        <span key={i} ref={(node) => { sparkles.current[i] = node; }} className="absolute top-0 left-0 text-[12px] leading-none opacity-0" style={{ width: 12, height: 12, color: i % 2 ? "#ffd86b" : "#ff8fb0" }}>✦</span>
      ))}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={rose} src={ROSE_IMAGE} alt="" width={ROSE_SIZE} height={ROSE_SIZE} draggable={false} className="absolute top-0 left-0 opacity-0 drop-shadow-[0_4px_6px_rgba(120,0,20,0.35)] will-change-transform" style={{ width: ROSE_SIZE, height: ROSE_SIZE }} />
    </>
  );
}
