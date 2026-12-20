import type { Progress } from "./learn";

/** v38: Home "▶ QC +1 xu" button. One completed rewarded ad pays +1 xu, up to HOME_AD_DAILY_LIMIT ads per day. */
export const HOME_AD_XU = 1;
export const HOME_AD_DAILY_LIMIT = 20;
export const HOME_AD_KEY = "cs_home_ad_xu_v38";

type AdDay = { day?: string; n?: number };

export function homeAdsUsedToday(today: string, storage: Pick<Storage, "getItem"> | null = typeof localStorage === "undefined" ? null : localStorage) {
  try {
    const saved = JSON.parse(storage?.getItem(HOME_AD_KEY) || "{}") as AdDay;
    return saved.day === today ? Math.max(0, Math.floor(saved.n ?? 0)) : 0;
  } catch {
    return 0;
  }
}

export function homeAdsLeftToday(today: string, storage?: Pick<Storage, "getItem"> | null) {
  return Math.max(0, HOME_AD_DAILY_LIMIT - homeAdsUsedToday(today, storage));
}

/**
 * Pays +1 xu for one completed ad and counts it for today. The xu is kept like other ad/flower xu
 * (xuAds grows, studyXu does not), so it is not cleared as leftover study xu.
 */
export function claimHomeAdXu(
  progress: Progress,
  today: string,
  storage: Pick<Storage, "getItem" | "setItem"> | null = typeof localStorage === "undefined" ? null : localStorage,
): { progress: Progress; xu: number; limited: boolean } {
  const used = homeAdsUsedToday(today, storage);
  if (used >= HOME_AD_DAILY_LIMIT) return { progress, xu: 0, limited: true };
  try {
    storage?.setItem(HOME_AD_KEY, JSON.stringify({ day: today, n: used + 1 }));
  } catch {
    // storage full or blocked: still pay the xu
  }
  const next: Progress = {
    ...progress,
    xu: progress.xu + HOME_AD_XU,
    xuEarned: progress.xuEarned + HOME_AD_XU,
    xuAds: (progress.xuAds ?? 0) + HOME_AD_XU,
  };
  return { progress: next, xu: HOME_AD_XU, limited: false };
}
