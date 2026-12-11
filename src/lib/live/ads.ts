"use client";

/**
 * Rewarded ads (+1 xu each) through Google AdMob (@capacitor-community/admob). App builds only.
 * Until the Chinese SayHi app and its rewarded ad unit exist in AdMob, Google's public TEST ids are used
 * (they show "Test Ad" and pay nothing). Set NEXT_PUBLIC_ADMOB_REWARDED_IOS / _ANDROID and
 * NEXT_PUBLIC_ADMOB_TEST=false for release, plus the real GADApplicationIdentifier in ios/App/App/Info.plist.
 */
import { isNativeApp } from "./store";

export const REWARDED_AD_XU = 1;
export const DAILY_REWARDED_LIMIT = 5;

const TEST_IOS = "ca-app-pub-3940256099942544/1712485313";
const TEST_ANDROID = "ca-app-pub-3940256099942544/5224354917";
const TESTING = process.env.NEXT_PUBLIC_ADMOB_TEST !== "false";
const UNIT_IOS = TESTING ? TEST_IOS : process.env.NEXT_PUBLIC_ADMOB_REWARDED_IOS || TEST_IOS;
const UNIT_ANDROID = TESTING ? TEST_ANDROID : process.env.NEXT_PUBLIC_ADMOB_REWARDED_ANDROID || TEST_ANDROID;
const COUNT_KEY = "tieulong.rewarded-ads.v1";

type AdMobModule = typeof import("@capacitor-community/admob");
let ready: Promise<AdMobModule | null> | null = null;

export function adsAvailable() {
  return isNativeApp();
}

function platform() {
  const cap = (window as Window & { Capacitor?: { getPlatform?: () => string } }).Capacitor;
  return cap?.getPlatform?.() ?? "web";
}

function today() {
  return new Date().toLocaleDateString("en-CA");
}

export function adsLeftToday() {
  try {
    const saved = JSON.parse(localStorage.getItem(COUNT_KEY) || "{}") as { day?: string; n?: number };
    return saved.day === today() ? Math.max(0, DAILY_REWARDED_LIMIT - (saved.n ?? 0)) : DAILY_REWARDED_LIMIT;
  } catch {
    return DAILY_REWARDED_LIMIT;
  }
}

function countAd() {
  const used = DAILY_REWARDED_LIMIT - adsLeftToday() + 1;
  localStorage.setItem(COUNT_KEY, JSON.stringify({ day: today(), n: used }));
}

async function init() {
  ready ??= (async () => {
    if (!isNativeApp()) return null;
    const mod = await import("@capacitor-community/admob");
    // Google consent form (EEA/UK) when AdMob says one is required. Ads are requested non-personalized,
    // and the app never asks for App Tracking Transparency.
    try {
      const info = await mod.AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === mod.AdmobConsentStatus.REQUIRED) await mod.AdMob.showConsentForm();
    } catch {
      // consent is optional for the reward flow
    }
    await mod.AdMob.initialize({ initializeForTesting: TESTING });
    return mod;
  })().catch(() => {
    ready = null;
    return null;
  });
  return ready;
}

/** Shows one rewarded ad. Resolves true only when the viewer earned the reward. */
export async function showRewardedAd(): Promise<"rewarded" | "limit" | "unavailable" | "closed"> {
  if (adsLeftToday() <= 0) return "limit";
  const mod = await init();
  if (!mod) return "unavailable";
  try {
    await mod.AdMob.prepareRewardVideoAd({ adId: platform() === "android" ? UNIT_ANDROID : UNIT_IOS, isTesting: TESTING, npa: true });
    const reward = await mod.AdMob.showRewardVideoAd();
    if (!reward) return "closed";
    countAd();
    return "rewarded";
  } catch {
    return "unavailable";
  }
}
