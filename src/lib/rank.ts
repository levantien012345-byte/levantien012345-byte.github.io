/**
 * 7-level Study Rank (Cấp 1–7, never "HSK") and cumulative Diamond VIP (VIP 1–7).
 * Shared by Cá nhân, live voice rooms, and participant profile sheets.
 */

export type StudyRank = {
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  name: string;
  short: string;
  bg: string;
  fg: string;
  border: string;
  shield: string;
  accent: string;
};

export const STUDY_RANKS: readonly StudyRank[] = [
  { level: 1, name: "Đồng", short: "C1", bg: "#f6ebe1", fg: "#7c4720", border: "#dfc1a5", shield: "#b87333", accent: "#d99b66" },
  { level: 2, name: "Bạc", short: "C2", bg: "#eef2f6", fg: "#465568", border: "#cbd5e1", shield: "#8b9bb0", accent: "#cbd5e1" },
  { level: 3, name: "Vàng", short: "C3", bg: "#fef5d7", fg: "#8a5a00", border: "#f2d27a", shield: "#d99b18", accent: "#f8d463" },
  { level: 4, name: "Bạch Kim", short: "C4", bg: "#e6f6f7", fg: "#165e68", border: "#9edbe0", shield: "#2aa0ab", accent: "#7be0e8" },
  { level: 5, name: "Lục Bảo", short: "C5", bg: "#e6f7ee", fg: "#13643b", border: "#98dfb7", shield: "#1f9d5a", accent: "#6ee09e" },
  { level: 6, name: "Kim Cương", short: "C6", bg: "#e8f0fe", fg: "#1d4696", border: "#a5c4fa", shield: "#3b78f2", accent: "#8cb6ff" },
  { level: 7, name: "Cao Thủ", short: "C7", bg: "#f3e8ff", fg: "#5e218a", border: "#d3adf7", shield: "#7e3af2", accent: "#f2c14e" },
] as const;

export function clampStudyLevel(level: number | null | undefined): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  const n = Math.floor(Number(level) || 1);
  if (n <= 1) return 1;
  if (n >= 7) return 7;
  return n as 1 | 2 | 3 | 4 | 5 | 6 | 7;
}

export function studyRankFor(level: number | null | undefined): StudyRank {
  return STUDY_RANKS[clampStudyLevel(level) - 1];
}

export type VipTier = {
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  minVnd: number;
  label: string;
  bg: string;
  fg: string;
};

/** Cumulative diamond spend thresholds (VND equivalent). */
export const VIP_TIERS: readonly VipTier[] = [
  { level: 1, minVnd: 20_000, label: "VIP 1", bg: "#fff0d6", fg: "#9a5600" },
  { level: 2, minVnd: 50_000, label: "VIP 2", bg: "#ffe4cc", fg: "#9c4100" },
  { level: 3, minVnd: 120_000, label: "VIP 3", bg: "#ffd9d4", fg: "#9e2420" },
  { level: 4, minVnd: 300_000, label: "VIP 4", bg: "#f9d6f2", fg: "#821c6c" },
  { level: 5, minVnd: 700_000, label: "VIP 5", bg: "#ead9ff", fg: "#562099" },
  { level: 6, minVnd: 1_500_000, label: "VIP 6", bg: "#d9e7ff", fg: "#1c4099" },
  { level: 7, minVnd: 3_000_000, label: "VIP 7", bg: "#2b1d14", fg: "#f7c948" },
] as const;

export type VipStatus = {
  level: number;
  tier: VipTier | null;
  next: VipTier | null;
  spendVnd: number;
  ratio: number;
};

export function vipForSpend(rawSpendVnd: number | null | undefined): VipStatus {
  const spendVnd = Math.max(0, Math.floor(Number(rawSpendVnd) || 0));
  let tier: VipTier | null = null;
  for (const item of VIP_TIERS) {
    if (spendVnd >= item.minVnd) tier = item;
  }
  const level = tier ? tier.level : 0;
  const next = VIP_TIERS.find((item) => item.level === level + 1) ?? null;
  const floor = tier ? tier.minVnd : 0;
  const ratio = next ? Math.min(1, Math.max(0, (spendVnd - floor) / Math.max(1, next.minVnd - floor))) : 1;
  return { level, tier, next, spendVnd, ratio };
}

export function vipTierForLevel(level: number | null | undefined): VipTier | null {
  const n = Math.floor(Number(level) || 0);
  if (n < 1) return null;
  return VIP_TIERS[Math.min(7, n) - 1] ?? null;
}

export function formatStudyTime(minutes: number | null | undefined): string {
  const total = Math.max(0, Math.floor(Number(minutes) || 0));
  if (total < 60) return total + " phút";
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m > 0 ? h + "g " + m + "p" : h + " giờ";
}

/** Current course level (1..7) derived from passed lessons and unlocked levels. */
export function studyLevelOf(progress?: { passed?: Record<string, unknown>; levelsUnlocked?: Record<string, unknown>; level2Unlocked?: boolean } | null): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  let max = 1;
  if (progress?.level2Unlocked) max = Math.max(max, 2);
  for (const key of Object.keys(progress?.levelsUnlocked ?? {})) {
    const n = Number(key);
    if (Number.isFinite(n) && n >= 1 && n <= 7) max = Math.max(max, Math.floor(n));
  }
  for (const key of Object.keys(progress?.passed ?? {})) {
    const m = /^l([1-7])-/.exec(key);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return clampStudyLevel(max);
}
