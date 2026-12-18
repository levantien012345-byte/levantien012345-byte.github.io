"use client";

import { useText } from "@/i18n/locale";
import { STUDY_RANKS, studyRankFor, vipTierForLevel } from "@/lib/rank";

function TinyShield({ fill, accent, crown = false, size = 12 }: { fill: string; accent: string; crown?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden className="shrink-0">
      <path d="M8 1.5L13.5 3.6V7.8C13.5 11.1 11.1 13.7 8 14.8C4.9 13.7 2.5 11.1 2.5 7.8V3.6L8 1.5Z" fill={fill} stroke={accent} strokeWidth="1.2" />
      {crown ? (
        <path d="M5.2 9.2L5.9 6.3L8 7.6L10.1 6.3L10.8 9.2H5.2Z" fill="#ffd86b" />
      ) : (
        <path d="M8 4.2L9.1 6.8L11.5 7.2L9.6 8.9L10.1 11.3L8 10L5.9 11.3L6.4 8.9L4.5 7.2L6.9 6.8L8 4.2Z" fill={accent} />
      )}
    </svg>
  );
}

/** Compact, sleek Study Rank shield pill for Cấp 1–7. */
export function StudyRankPill({ level, compact = false }: { level?: number | null; compact?: boolean }) {
  const text = useText();
  const rank = studyRankFor(level);
  const cls = "inline-flex items-center gap-1 rounded-full border font-extrabold leading-none " + (compact ? "px-1.5 py-[2px] text-[10px]" : "px-2 py-1 text-[11px]");
  const label = compact ? text(rank.name) + " · " + rank.short : text(rank.name) + " · " + text("Cấp {n}", { n: rank.level });
  return (
    <span className={cls} style={{ background: rank.bg, color: rank.fg, borderColor: rank.border }}>
      <TinyShield fill={rank.shield} accent={rank.accent} crown={rank.level === 7} size={compact ? 11 : 13} />
      <span>{label}</span>
    </span>
  );
}

/** Compact Diamond VIP pill shown when VIP >= 1. */
export function VipPill({ vip, compact = false }: { vip?: number | null; compact?: boolean }) {
  const tier = vipTierForLevel(vip);
  if (!tier) return null;
  const cls = "inline-flex items-center gap-0.5 rounded-full font-extrabold leading-none " + (compact ? "px-1.5 py-[2px] text-[10px]" : "px-2 py-1 text-[11px]");
  return (
    <span className={cls} style={{ background: tier.bg, color: tier.fg }}>
      <span aria-hidden className="text-[10px]">💎</span>
      <span>{tier.label}</span>
    </span>
  );
}

/** Compact 7-level rank overview for the Cá nhân screen. */
export function RankOverviewGrid({ currentLevel }: { currentLevel: number }) {
  const text = useText();
  return (
    <div className="mt-3 grid grid-cols-4 gap-1.5">
      {STUDY_RANKS.map((rank) => {
        const active = rank.level === currentLevel;
        return (
          <div
            key={rank.level}
            className={"flex flex-col items-center rounded-xl border px-1.5 py-2 text-center " + (active ? "ring-2 ring-cinnabar" : "opacity-85")}
            style={{ background: rank.bg, borderColor: rank.border, color: rank.fg }}
          >
            <TinyShield fill={rank.shield} accent={rank.accent} crown={rank.level === 7} size={16} />
            <span className="mt-1 text-[10px] font-extrabold leading-tight">{text(rank.name)}</span>
            <span className="text-[9px] font-bold opacity-80">{text("Cấp {n}", { n: rank.level })}</span>
          </div>
        );
      })}
    </div>
  );
}
