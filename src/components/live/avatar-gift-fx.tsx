"use client";

import type { GiftKind } from "@/lib/live/logic";
import { useText } from "@/i18n/locale";

export type AvatarGiftBurst = { id: string; kind: GiftKind; to?: string; onAvatar?: boolean };

/**
 * v24: 💣 Quả bom and 🥚 Trứng gà play right on top of the recipient's seat avatar circle.
 * Pure SVG + CSS, pointer-events none, overflow visible so sparks / shells / drips are not clipped.
 */
export function AvatarGiftFx({ uid, bursts }: { uid: string; bursts: AvatarGiftBurst[] }) {
  const mine = bursts.filter((burst) => burst.onAvatar && burst.to === uid && (burst.kind === "bomb" || burst.kind === "egg"));
  if (mine.length === 0) return null;
  return (
    <>
      {mine.map((burst) => (burst.kind === "bomb" ? <BombFx key={burst.id} id={burst.id} /> : <EggFx key={burst.id} id={burst.id} />))}
    </>
  );
}

const SPARKS = Array.from({ length: 10 }, (_, i) => i);

function BombFx({ id }: { id: string }) {
  return (
    <span className="avatar-fx avatar-fx-bomb" data-avatar-fx="bomb" data-avatar-fx-id={id} aria-hidden>
      <svg viewBox="-60 -60 120 120" className="avatar-fx-svg" overflow="visible">
        {/* cartoon smoke puffs */}
        <g className="bomb-smoke">
          <circle cx="-26" cy="14" r="15" fill="#8d8a86" opacity="0.85" />
          <circle cx="26" cy="16" r="14" fill="#a19d98" opacity="0.85" />
          <circle cx="-8" cy="26" r="13" fill="#7a7773" opacity="0.8" />
          <circle cx="12" cy="-26" r="12" fill="#b3afaa" opacity="0.8" />
          <circle cx="-24" cy="-18" r="11" fill="#9a9691" opacity="0.8" />
        </g>
        {/* fiery burst */}
        <g className="bomb-burst">
          <path d="M0,-44 L9,-20 L30,-34 L22,-10 L46,-6 L24,6 L38,28 L14,18 L6,44 L-4,20 L-28,34 L-18,10 L-46,2 L-22,-8 L-36,-30 L-12,-20 Z" fill="#ff8a1f" stroke="#d9480f" strokeWidth="2" strokeLinejoin="round" />
          <path d="M0,-28 L6,-12 L20,-21 L14,-6 L29,-3 L15,4 L24,18 L9,11 L4,28 L-3,12 L-18,21 L-11,6 L-29,1 L-14,-5 L-23,-19 L-8,-12 Z" fill="#ffd23f" />
          <circle cx="0" cy="0" r="11" fill="#fff7d6" />
        </g>
        {/* flying sparks */}
        <g className="bomb-sparks">
          {SPARKS.map((i) => {
            const a = (Math.PI * 2 * i) / SPARKS.length;
            return <circle key={i} cx={Math.cos(a) * 50} cy={Math.sin(a) * 50} r={i % 2 ? 2.6 : 3.6} fill={i % 3 === 0 ? "#fff1a8" : "#ffb020"} style={{ ["--sx" as string]: `${Math.cos(a) * 50}px`, ["--sy" as string]: `${Math.sin(a) * 50}px` }} />;
          })}
        </g>
        {/* little stars */}
        <g className="bomb-stars" fill="#ffe066" stroke="#f59f00" strokeWidth="1">
          <path d="M-40,-34 l2,5 5,0 -4,3 1.5,5 -4.5,-3 -4.5,3 1.5,-5 -4,-3 5,0z" />
          <path d="M38,-30 l2,5 5,0 -4,3 1.5,5 -4.5,-3 -4.5,3 1.5,-5 -4,-3 5,0z" />
          <path d="M40,30 l2,5 5,0 -4,3 1.5,5 -4.5,-3 -4.5,3 1.5,-5 -4,-3 5,0z" />
        </g>
      </svg>
      <span className="avatar-fx-badge avatar-fx-badge-bomb">💥 BÙM!</span>
    </span>
  );
}

function EggFx({ id }: { id: string }) {
  const text = useText();
  return (
    <span className="avatar-fx avatar-fx-egg" data-avatar-fx="egg" data-avatar-fx-id={id} aria-hidden>
      <svg viewBox="-60 -60 120 120" className="avatar-fx-svg" overflow="visible">
        <defs>
          <radialGradient id={`yolk-${id}`} cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#ffe27a" />
            <stop offset="55%" stopColor="#ffb703" />
            <stop offset="100%" stopColor="#f08c00" />
          </radialGradient>
        </defs>
        {/* egg white splatter, glossy and translucent */}
        <g className="egg-white">
          <path d="M-40,-4 C-46,-22 -24,-34 -10,-28 C0,-40 22,-34 28,-22 C44,-22 48,-4 38,6 C44,18 30,30 18,24 C8,34 -12,32 -18,22 C-34,26 -46,12 -40,-4 Z" fill="#ffffff" opacity="0.72" stroke="#e9e2d6" strokeWidth="1.5" />
          <ellipse cx="-18" cy="-14" rx="9" ry="4" fill="#ffffff" opacity="0.9" transform="rotate(-25 -18 -14)" />
        </g>
        {/* runny golden yolk with drips */}
        <g className="egg-yolk">
          <ellipse cx="0" cy="-4" rx="17" ry="14" fill={`url(#yolk-${id})`} stroke="#e08a00" strokeWidth="1.2" />
          <ellipse cx="-6" cy="-9" rx="5" ry="3" fill="#fff4c2" opacity="0.9" />
          <path className="egg-drip egg-drip-1" d="M-8,8 C-9,18 -10,26 -8,34 C-7,38 -3,38 -3,34 C-2,26 -3,18 -2,9 Z" fill="#ffc21a" opacity="0.95" />
          <path className="egg-drip egg-drip-2" d="M6,9 C6,20 5,30 7,42 C8,46 12,46 12,42 C12,30 11,20 12,9 Z" fill="#ffb703" opacity="0.95" />
          <path className="egg-white-drip" d="M-24,14 C-26,24 -25,32 -23,40 C-22,43 -19,43 -19,40 C-19,32 -18,24 -18,15 Z" fill="#ffffff" opacity="0.7" />
        </g>
        {/* cracked shell halves flying off */}
        <g className="egg-shell egg-shell-left">
          <path d="M-44,-6 L-40,-14 L-36,-7 L-32,-15 L-28,-7 L-24,-13 L-22,-4 C-26,6 -40,6 -44,-6 Z" fill="#fbf6ec" stroke="#cdbfa8" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
        <g className="egg-shell egg-shell-right">
          <path d="M22,-4 L24,-13 L28,-7 L32,-15 L36,-7 L40,-14 L44,-6 C40,6 26,6 22,-4 Z" fill="#fbf6ec" stroke="#cdbfa8" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
        {/* droplets */}
        <g className="egg-drops" fill="#ffd43b">
          <circle cx="-46" cy="-30" r="3" />
          <circle cx="44" cy="-34" r="2.5" />
          <circle cx="34" cy="-44" r="2" />
        </g>
      </svg>
      <span className="avatar-fx-badge avatar-fx-badge-egg">{text("Bẹp!")}</span>
    </span>
  );
}
