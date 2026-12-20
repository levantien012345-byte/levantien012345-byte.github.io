import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

process.env.NEXT_PUBLIC_UNLOCK_MODE = "xu";

/* eslint-disable @typescript-eslint/no-require-imports */
const learn = require("./learn") as typeof import("./learn");
const homeAd = require("./home-ad-xu") as typeof import("./home-ad-xu");
const speaking = require("./speaking-lock") as typeof import("./speaking-lock");

const read = (file: string) => readFileSync(file, "utf8");

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

test("v38: Luyện nói and Khám phá show the real content with a half-screen Gói học panel when locked", () => {
  assert.equal(speaking.speakingLocked({ entitlement: { premium: false, expiresAt: null } }), true);
  const gate = read("src/components/speaking-gate.tsx");
  assert.match(gate, /if \(!locked\) return <>\{children\}<\/>;/);
  assert.match(gate, /data-half-preview/);
  assert.match(gate, /\{children\}\s*<\/div>/);
  assert.doesNotMatch(gate, /LockCard/);
  assert.match(gate, /inert aria-hidden className="pointer-events-none select-none"/);
  assert.match(gate, /data-half-blocker/);
  assert.match(gate, /data-half-fade/);
  assert.match(gate, /if \(mounted && locked\) reachPaywallV24\(false\);/);
  assert.doesNotMatch(gate, /openPackageSheet/);
  assert.match(gate, /data-half-package-panel=\{kind\}/);
  assert.match(gate, /bottom-\[calc\(4\.1rem\+env\(safe-area-inset-bottom\)\)\]/);
  assert.match(gate, /max-h-\[50dvh\]/);
  assert.match(gate, /rounded-t-\[26px\]/);
  assert.match(gate, /z-\[25\]/);
  assert.match(gate, /"Mở khóa Luyện nói" : "Mở khóa Khám phá"/);
  assert.match(gate, /<PackageRows selected=\{selected\} onSelect=\{setSelected\} sale=\{sale\} namePrefix \/>/);
  assert.match(gate, /useBuyPackage\(\)/);
  assert.match(gate, /usePromoV24\(premium\)/);
  assert.match(gate, /useState<PackageId>\(DEFAULT_PACKAGE\)/);
  assert.match(gate, /text\("Mở khóa ngay"\)/);
  assert.match(read("src/app/kham-pha/page.tsx"), /<DiscoverGate>/);
  assert.match(read("src/app/noi/layout.tsx"), /SpeakingGate/);
});

test("v38: bottom tabs navigate into locked Luyện nói / Khám phá and keep the lock badge; tab bar stays above the panel", () => {
  const providers = read("src/components/providers.tsx");
  assert.doesNotMatch(providers, /lockedTabClick/);
  assert.equal((providers.match(/data-tab-locked=\{isPackageTab\(tab\.href\) && speakLock \? "" : undefined\}/g) ?? []).length, 2);
  assert.match(providers, /tab-bar fixed bottom-0[^"]*z-30/);
  assert.match(providers, /\{ href: "\/noi\/", label: "Luyện nói"/);
  assert.match(providers, /\{ href: "\/kham-pha\/", label: "Khám phá"/);
  assert.match(providers, /<PackageSheet \/>/);
});

test("v38: Home top center shows the QC +1 xu button instead of the Cấp n badge", () => {
  const home = read("src/components/home-screen.tsx");
  assert.doesNotMatch(home, /data-xp-rank/);
  assert.match(home, /<HomeAdButton \/>/);
  const ad = read("src/components/home-ad.tsx");
  assert.match(ad, /data-home-ad-btn/);
  assert.match(ad, /from-\[#f59e0b\] to-\[#ea580c\]/);
  assert.match(ad, /text\("QC \+1 xu"\)/);
  for (const key of ["Xem 1 quảng cáo nhận +1 xu", "Xem quảng cáo (+1 xu)", "Để sau", "Đang phát quảng cáo…", "Đã cộng +1 xu!"]) {
    assert.ok(ad.includes(key), key);
  }
  assert.match(ad, /showRewardedAd\(\)/);
  assert.match(ad, /adsAvailable\(\)/);
  assert.match(ad, /WEB_AD_SECONDS = 5/);
  assert.doesNotMatch(ad, /MOCK_ADS_ENABLED/);
  assert.match(read("src/components/profile-screen.tsx") + read("src/components/rank-badges.tsx"), /rank/i);
});

test("v38: completing an ad pays +1 xu, kept as ad xu, up to 5 per day", () => {
  const store = memoryStorage();
  const progress = { ...learn.emptyProgress(), xu: 4, xuEarned: 4 };
  const first = homeAd.claimHomeAdXu(progress, "2026-12-20", store);
  assert.equal(first.xu, 1);
  assert.equal(first.progress.xu, 5);
  assert.equal(first.progress.xuAds, 1);
  assert.equal(first.progress.studyXu ?? 0, progress.studyXu ?? 0, "ad xu is not study xu");
  let current = first.progress;
  for (let i = 1; i < homeAd.HOME_AD_DAILY_LIMIT; i += 1) current = homeAd.claimHomeAdXu(current, "2026-12-20", store).progress;
  assert.equal(current.xu, 4 + homeAd.HOME_AD_DAILY_LIMIT);
  assert.equal(homeAd.homeAdsLeftToday("2026-12-20", store), 0);
  const blocked = homeAd.claimHomeAdXu(current, "2026-12-20", store);
  assert.equal(blocked.limited, true);
  assert.equal(blocked.progress.xu, current.xu);
  assert.equal(homeAd.homeAdsLeftToday("2026-12-21", store), homeAd.HOME_AD_DAILY_LIMIT);
  assert.equal(homeAd.claimHomeAdXu(current, "2026-12-21", store).xu, 1);
  assert.equal(homeAd.HOME_AD_DAILY_LIMIT, 5);
  const providers = read("src/components/providers.tsx");
  assert.match(providers, /rewardAdXu: \(\) => \{/);
  assert.match(providers, /commitProgress\(capXu\(claim\.progress/);
});

test("v38: every new string is translated in all 19 non-Vietnamese languages", () => {
  const load = (files: string[]) => Object.assign({}, ...files.map((file) => JSON.parse(read(file)))) as Record<string, string>;
  const parts: Record<string, number> = { th: 5, ja: 4, ko: 4, id: 3, ms: 3, fil: 4, km: 5, lo: 5, es: 4, fr: 4, de: 3, pt: 3, it: 3, ru: 4, ar: 4, tr: 3, pl: 3, hi: 5 };
  const tables: Record<string, Record<string, string>> = { en: load([1, 2, 3, 4].map((n) => "src/i18n/en-parts/en-" + n + ".json")) };
  for (const [loc, count] of Object.entries(parts)) tables[loc] = load(Array.from({ length: count }, (_, i) => "public/i18n/" + loc + "-" + (i + 1) + ".json"));
  assert.equal(Object.keys(tables).length, 19);
  const keys = [
    "QC +1 xu",
    "Xem 1 quảng cáo nhận +1 xu",
    "Xem hết 1 quảng cáo ngắn để nhận +1 xu mở bài học.",
    "Xem quảng cáo (+1 xu)",
    "Đang phát quảng cáo…",
    "Đã cộng +1 xu!",
    "Bạn cần xem hết quảng cáo để nhận xu.",
    "Mở khóa Luyện nói",
    "Mở khóa Khám phá",
    "Mở khóa ngay",
  ];
  const sources = read("src/components/home-ad.tsx") + read("src/components/speaking-gate.tsx");
  for (const key of keys) assert.ok(sources.includes(key), "used in UI: " + key);
  for (const [loc, table] of Object.entries(tables)) {
    for (const key of keys) assert.ok(table[key] && table[key] !== key, loc + ": " + key);
  }
});

test("v38 follow-up: the Home QC +1 xu ad is limited to 5 completed ads per day", () => {
  const store = memoryStorage();
  let current = { ...learn.emptyProgress(), xu: 0, xuEarned: 0 };
  for (let i = 0; i < 5; i += 1) {
    assert.equal(homeAd.homeAdsLeftToday("2026-12-20", store), 5 - i);
    const claim = homeAd.claimHomeAdXu(current, "2026-12-20", store);
    assert.equal(claim.xu, 1);
    current = claim.progress;
  }
  assert.equal(current.xu, 5);
  assert.equal(homeAd.homeAdsLeftToday("2026-12-20", store), 0);
  const sixth = homeAd.claimHomeAdXu(current, "2026-12-20", store);
  assert.equal(sixth.limited, true);
  assert.equal(sixth.xu, 0);
  assert.equal(sixth.progress.xu, 5);
  assert.equal(homeAd.homeAdsLeftToday("2026-12-21", store), 5);
  // The native AdMob counter uses the same 5/day cap.
  assert.match(read("src/lib/live/ads.ts"), /export const DAILY_REWARDED_LIMIT = 5;/);
  // The limit message carries no number, so it stays correct in all languages.
  assert.doesNotMatch(read("src/components/home-ad.tsx"), /\b(20|5) lượt/);
});

test("v38 follow-up: Khám phá 'Bài học hôm nay' card keeps its cinnabar background over .card cream", () => {
  const page = read("src/app/kham-pha/page.tsx");
  assert.match(page, /className="card mt-4 block bg-cinnabar! p-4 text-white"/);
  assert.match(page, /text\("Bài học hôm nay"\)/);
  const css = read("src/app/globals.css");
  assert.match(css, /\.card \{[^}]*background: var\(--color-cream\)/);
});
