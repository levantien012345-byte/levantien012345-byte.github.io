"use client";

import type { LevelTheme } from "@/lib/home-themes";

const SPARKLES = [
  { x: 12, y: 15, s: 3, o: 0.62 },
  { x: 84, y: 13, s: 2.5, o: 0.52 },
  { x: 26, y: 31, s: 2, o: 0.45 },
  { x: 88, y: 38, s: 3, o: 0.55 },
  { x: 10, y: 54, s: 2.5, o: 0.48 },
  { x: 76, y: 60, s: 2, o: 0.42 },
  { x: 18, y: 76, s: 3, o: 0.52 },
  { x: 90, y: 80, s: 2.5, o: 0.48 },
  { x: 62, y: 22, s: 2, o: 0.38 },
  { x: 44, y: 68, s: 2, o: 0.36 },
  { x: 52, y: 11, s: 2.5, o: 0.50 },
  { x: 34, y: 86, s: 2, o: 0.40 },
];

/**
 * Rich, lightweight GPU-composited per-level atmospheric backdrop (L1–L7).
 * Layered vector scenery silhouettes + glowing horizon bloom stay behind the 3D S-curve
 * with clean contrast so the white lesson titles, pedestals, and Mở pill pop razor-sharp.
 */
export function HomeLevelBackdrop({ level, theme }: { level: number; theme: LevelTheme }) {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ transform: "translateZ(0)" }}
      data-level-bg={level}
      aria-hidden
    >
      {/* Multi-stop atmospheric sky gradient */}
      <div className="absolute inset-0" style={{ background: theme.bg }} />

      {/* Soft horizon atmospheric bloom */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(95% 48% at 50% 24%, ${theme.horizonGlow} 0%, rgba(255,255,255,0) 72%)`,
        }}
      />

      {/* Volumetric glowing orbs */}
      {theme.orbs.map((orb, idx) => (
        <span
          key={idx}
          className="absolute rounded-full"
          style={{
            left: orb.x,
            top: orb.y,
            width: orb.size,
            height: orb.size,
            transform: "translate(-50%, -50%)",
            background: `radial-gradient(circle, ${orb.color} 0%, rgba(255,255,255,0) 68%)`,
          }}
        />
      ))}

      {/* Soft diagonal volumetric light beams */}
      <div
        className="absolute inset-0 opacity-85"
        style={{
          background: `linear-gradient(116deg, rgba(255,255,255,0) 26%, ${theme.ray} 39%, rgba(255,255,255,0) 50%), linear-gradient(116deg, rgba(255,255,255,0) 54%, ${theme.ray} 64%, rgba(255,255,255,0) 75%)`,
        }}
      />

      {/* Level-unique layered vector scenery */}
      <LevelScenerySvg level={level} />

      {/* Soft edge vignette for high contrast on white text */}
      <div
        className="absolute inset-0"
        style={{
          background: "radial-gradient(118% 82% at 50% 46%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.34) 100%)",
        }}
      />

      {/* Ambient starlight / sunlit dust motes */}
      {SPARKLES.map((st, idx) => (
        <span
          key={idx}
          className="absolute rounded-full bg-white"
          style={{
            left: `${st.x}%`,
            top: `${st.y}%`,
            width: st.s,
            height: st.s,
            opacity: level === 7 ? Math.min(0.9, st.o + 0.25) : st.o,
            boxShadow: "0 0 7px 1.5px rgba(255,255,255,0.48)",
          }}
        />
      ))}
    </div>
  );
}

function LevelScenerySvg({ level }: { level: number }) {
  switch (level) {
    case 1:
      // L1: Sunlit Jade Meadow — soft drifting clouds, misty layered bamboo hills & delicate bamboo shoots
      return (
        <svg viewBox="0 0 430 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" data-level-scenery="1">
          <defs>
            <radialGradient id="l1-sun" cx="78%" cy="18%" r="28%">
              <stop offset="0%" stopColor="#fff8cc" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#9effdf" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#9effdf" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="l1-hill1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#28d4b5" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#063e42" stopOpacity="0.34" />
            </linearGradient>
            <linearGradient id="l1-hill2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#149684" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#042930" stopOpacity="0.42" />
            </linearGradient>
          </defs>
          <rect width="430" height="900" fill="url(#l1-sun)" />
          {/* Soft clouds */}
          <g fill="#ffffff" fillOpacity="0.13">
            <ellipse cx="92" cy="158" rx="74" ry="18" />
            <ellipse cx="122" cy="148" rx="44" ry="16" />
            <ellipse cx="348" cy="212" rx="68" ry="15" />
            <ellipse cx="318" cy="204" rx="40" ry="13" />
          </g>
          {/* Layered misty emerald hills */}
          <path d="M-20 620 Q95 510 215 568 T450 535 L450 920 L-20 920 Z" fill="url(#l1-hill1)" />
          <path d="M-20 710 Q130 620 265 680 T450 640 L450 920 L-20 920 Z" fill="url(#l1-hill2)" />
          {/* Subtle bamboo silhouettes framing the edges */}
          <g stroke="#a8ffea" strokeOpacity="0.14" strokeWidth="3.5" strokeLinecap="round" fill="none">
            <path d="M22 900 Q30 760 18 620" />
            <path d="M40 900 Q46 790 36 680" />
            <path d="M406 900 Q398 750 412 600" />
          </g>
          <g fill="#c4fff0" fillOpacity="0.14">
            <ellipse cx="30" cy="665" rx="14" ry="4" transform="rotate(-24 30 665)" />
            <ellipse cx="48" cy="720" rx="12" ry="3.5" transform="rotate(18 48 720)" />
            <ellipse cx="394" cy="655" rx="14" ry="4" transform="rotate(24 394 655)" />
          </g>
        </svg>
      );

    case 2:
      // L2: Royal Violet & Moonlit Lotus Twilight — glowing crescent moon, ripples & floating lotus silhouettes
      return (
        <svg viewBox="0 0 430 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" data-level-scenery="2">
          <defs>
            <radialGradient id="l2-moon-glow" cx="76%" cy="17%" r="24%">
              <stop offset="0%" stopColor="#ffe8ff" stopOpacity="0.46" />
              <stop offset="50%" stopColor="#c48cff" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#c48cff" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="l2-water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7a4cf0" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#140742" stopOpacity="0.48" />
            </linearGradient>
          </defs>
          <rect width="430" height="900" fill="url(#l2-moon-glow)" />
          {/* Glowing crescent moon */}
          <path d="M336 118 A30 30 0 1 0 364 158 A23 23 0 1 1 336 118 Z" fill="#fff4ff" fillOpacity="0.34" />
          {/* Distant twilight hill & moonlit pond */}
          <path d="M-20 600 Q110 540 240 582 T450 562 L450 920 L-20 920 Z" fill="url(#l2-water)" />
          {/* Shimmering water reflection arcs */}
          <g stroke="#e8c8ff" strokeOpacity="0.16" strokeWidth="2" fill="none" strokeLinecap="round">
            <path d="M40 690 Q115 678 190 690" />
            <path d="M230 742 Q315 730 395 742" />
            <path d="M70 806 Q165 794 260 806" />
          </g>
          {/* Stylized lotus silhouettes */}
          <g fill="#f5c4ff" fillOpacity="0.15">
            <ellipse cx="64" cy="762" rx="44" ry="11" />
            <path d="M64 736 Q52 752 64 760 Q76 752 64 736 Z" />
            <path d="M52 744 Q42 756 58 760 Q56 750 52 744 Z" />
            <path d="M76 744 Q86 756 70 760 Q72 750 76 744 Z" />
            <ellipse cx="364" cy="676" rx="38" ry="9" />
            <path d="M364 654 Q354 668 364 674 Q374 668 364 654 Z" />
          </g>
        </svg>
      );

    case 3:
      // L3: Crimson Lantern Old Town — sunset glow, curved pagoda eaves & softly glowing hanging paper lanterns
      return (
        <svg viewBox="0 0 430 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" data-level-scenery="3">
          <defs>
            <radialGradient id="l3-lantern-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffe49e" stopOpacity="0.55" />
              <stop offset="55%" stopColor="#ff7c5c" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#ff7c5c" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="l3-roof" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6e132b" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#300614" stopOpacity="0.56" />
            </linearGradient>
          </defs>
          {/* Floating warm paper lanterns */}
          <g>
            <circle cx="72" cy="206" r="46" fill="url(#l3-lantern-glow)" />
            <ellipse cx="72" cy="206" rx="14" ry="18" fill="#ffb86c" fillOpacity="0.32" />
            <circle cx="366" cy="264" r="52" fill="url(#l3-lantern-glow)" />
            <ellipse cx="366" cy="264" rx="16" ry="20" fill="#ffbe78" fillOpacity="0.30" />
            <circle cx="56" cy="488" r="38" fill="url(#l3-lantern-glow)" />
            <ellipse cx="56" cy="488" rx="11" ry="14" fill="#ffc482" fillOpacity="0.26" />
            <circle cx="378" cy="540" r="42" fill="url(#l3-lantern-glow)" />
            <ellipse cx="378" cy="540" rx="12" ry="16" fill="#ffc482" fillOpacity="0.26" />
          </g>
          {/* Distant curved pagoda roof silhouettes */}
          <path
            d="M-15 680 Q45 668 88 632 L148 632 Q192 668 250 676 Q305 662 346 618 L402 618 Q422 642 448 652 L448 920 L-15 920 Z"
            fill="url(#l3-roof)"
          />
          <path d="M54 634 Q118 606 182 634" stroke="#ffd8b0" strokeOpacity="0.18" strokeWidth="2.5" fill="none" />
          <path d="M318 620 Q374 594 428 620" stroke="#ffd8b0" strokeOpacity="0.18" strokeWidth="2.5" fill="none" />
        </svg>
      );

    case 4:
      // L4: Sapphire Mountain Clouds — layered alpine peaks & swirling silk cloud sea
      return (
        <svg viewBox="0 0 430 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" data-level-scenery="4">
          <defs>
            <linearGradient id="l4-peak1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8ce0ff" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#09346e" stopOpacity="0.40" />
            </linearGradient>
            <linearGradient id="l4-peak2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3ca8f0" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#05204a" stopOpacity="0.48" />
            </linearGradient>
          </defs>
          {/* High alpine mountain peaks */}
          <path d="M-20 620 L86 472 L176 572 L292 438 L398 560 L450 518 L450 920 L-20 920 Z" fill="url(#l4-peak1)" />
          <path d="M-20 715 L118 588 L224 676 L346 562 L450 656 L450 920 L-20 920 Z" fill="url(#l4-peak2)" />
          {/* Swirling silk cloud bands */}
          <g fill="#e6f9ff" fillOpacity="0.14">
            <ellipse cx="96" cy="596" rx="110" ry="20" />
            <ellipse cx="326" cy="566" rx="120" ry="22" />
            <ellipse cx="210" cy="692" rx="150" ry="24" />
            <ellipse cx="88" cy="184" rx="76" ry="15" />
            <ellipse cx="348" cy="236" rx="68" ry="14" />
          </g>
        </svg>
      );

    case 5:
      // L5: Cyberpunk Dusk & Neon Indigo — glowing horizon skyline & soft neon bokeh orbs
      return (
        <svg viewBox="0 0 430 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" data-level-scenery="5">
          <defs>
            <linearGradient id="l5-city" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4244b8" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#07061f" stopOpacity="0.62" />
            </linearGradient>
          </defs>
          {/* Subtle futuristic skyline silhouette */}
          <path
            d="M0 720 L0 600 L38 600 L38 640 L68 640 L68 552 L106 552 L106 632 L142 632 L142 586 L186 586 L186 648 L236 648 L236 534 L274 534 L274 618 L314 618 L314 570 L356 570 L356 634 L392 634 L392 582 L430 582 L430 920 L0 920 Z"
            fill="url(#l5-city)"
          />
          {/* Subtle neon horizon light lines & bokeh */}
          <line x1="0" y1="680" x2="430" y2="680" stroke="#5cf2ff" strokeOpacity="0.18" strokeWidth="1.5" />
          <g fillOpacity="0.16">
            <circle cx="64" cy="240" r="24" fill="#4cf2ff" />
            <circle cx="364" cy="310" r="30" fill="#ff5cd6" />
            <circle cx="88" cy="510" r="18" fill="#829eff" />
            <circle cx="348" cy="492" r="22" fill="#4cf2ff" />
          </g>
        </svg>
      );

    case 6:
      // L6: Imperial Gold & Amber Palace — radiant sun halo, palace arches & golden dust
      return (
        <svg viewBox="0 0 430 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" data-level-scenery="6">
          <defs>
            <radialGradient id="l6-halo" cx="50%" cy="22%" r="36%">
              <stop offset="0%" stopColor="#fff3b8" stopOpacity="0.38" />
              <stop offset="55%" stopColor="#ffb845" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#ffb845" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="l6-palace" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7a3f0c" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#2e1204" stopOpacity="0.58" />
            </linearGradient>
          </defs>
          <rect width="430" height="900" fill="url(#l6-halo)" />
          {/* Subtle imperial sun rings */}
          <circle cx="215" cy="196" r="112" fill="none" stroke="#ffebad" strokeOpacity="0.14" strokeWidth="1.5" />
          <circle cx="215" cy="196" r="158" fill="none" stroke="#ffebad" strokeOpacity="0.09" strokeWidth="1" />
          {/* Imperial palace silhouette & graceful arches */}
          <path
            d="M-10 664 Q50 644 106 616 L324 616 Q380 644 440 664 L440 920 L-10 920 Z"
            fill="url(#l6-palace)"
          />
          <g fill="#ffe8a8" fillOpacity="0.10">
            <path d="M52 900 L52 720 A32 32 0 0 1 116 720 L116 900 Z" />
            <path d="M183 900 L183 704 A32 32 0 0 1 247 704 L247 900 Z" />
            <path d="M314 900 L314 720 A32 32 0 0 1 378 720 L378 900 Z" />
          </g>
        </svg>
      );

    case 7:
    default:
      // L7: Celestial Starry Aurora — sweeping emerald-violet aurora ribbons & cosmic constellation arcs
      return (
        <svg viewBox="0 0 430 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" data-level-scenery="7">
          <defs>
            <linearGradient id="l7-aurora1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#46f5c8" stopOpacity="0.34" />
              <stop offset="50%" stopColor="#6eb4ff" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#c47eff" stopOpacity="0.30" />
            </linearGradient>
            <linearGradient id="l7-aurora2" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94ffde" stopOpacity="0.26" />
              <stop offset="55%" stopColor="#8c9eff" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#ff88e8" stopOpacity="0.22" />
            </linearGradient>
          </defs>
          {/* Sweeping aurora borealis curtains */}
          <path
            d="M-30 220 Q95 95 225 186 T460 132 L460 290 Q320 342 195 268 T-30 338 Z"
            fill="url(#l7-aurora1)"
          />
          <path
            d="M-30 368 Q130 264 265 344 T460 296 L460 412 Q310 456 180 398 T-30 452 Z"
            fill="url(#l7-aurora2)"
          />
          {/* Subtle celestial orbit arcs */}
          <circle cx="215" cy="460" r="210" fill="none" stroke="#c8f2ff" strokeOpacity="0.09" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="215" cy="460" r="290" fill="none" stroke="#d8c8ff" strokeOpacity="0.07" strokeWidth="1" />
          {/* Distant cosmic horizon */}
          <path d="M-20 740 Q120 660 250 718 T450 676 L450 920 L-20 920 Z" fill="#04071c" fillOpacity="0.58" />
        </svg>
      );
  }
}
