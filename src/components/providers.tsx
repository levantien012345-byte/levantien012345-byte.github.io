"use client";
import { EXIT_CLASS } from "./exit-button";

import { ChevronLeft, Compass, House, Lock, MessageCircle, Mic, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { allTopics } from "@/lib/content";
import { LEVEL1_SENTENCES } from "@/data/course-stats";
import { startEnglishDomFallback } from "@/i18n/dom-fallback";
import { applyDocumentLocale, detectLocale, readLocaleChoice, setLocale, useLocaleChoice, useLocaleReady, useText } from "@/i18n/locale";
import { SKIP_ONBOARDING } from "@/lib/flags";
import { startPromoIfNeeded } from "@/lib/promo";
import { PresencePing } from "@/lib/live/orbit-presence";
import { usePlayerProfile } from "@/lib/player-profile";
import { ProfileSetup } from "./onboarding";
import { BeginnerIntro } from "./beginner-intro";
import { closeBeginnerIntro, markBeginnerIntroDone, useBeginnerIntroReview, useBeginnerIntroState } from "@/lib/beginner-intro";
import { PackageSheet, PromoStrip } from "./package-sheet";
import { MomentsToast } from "./moments-toast";
import { ReminderClock } from "./reminder-clock";
import { UNLOCK_ALL, XU_UNLOCK } from "@/lib/unlock";
import { speakingLocked } from "@/lib/speaking-lock";
import { claimHomeAdXu } from "@/lib/home-ad-xu";
import { exchangeFlowers as exchangeFlowersState, receiveFlower as receiveFlowerState } from "@/lib/flowers";
import { claimSectionXu, claimVocabXu, migrateUnlocks, payXu, spendOnLevel, spendOnTopic, type SectionXuKind, type VocabXuClaim } from "@/lib/unlock-xu";
import { MOCK_ADS_ENABLED, DAILY_AD_LIMIT, DAILY_SHARE_LIMIT, LIFETIME_AD_REWARDS, LIFETIME_SHARE_REWARDS, AD_XU, SHARE_XU, SHARE_REWARDS_ENABLED, maxFreeXu } from "@/lib/economy";
import {
  completeDaily,
  addStudySeconds,
  awardSentence,
  passTopic,
  awardWord,
  capXu,
  completeDialogue,
  completeQuiz,
  dailyLesson,
  dateKey,
  emptyProgress,
  greeting,
  levelFor,
  markWord,
  recordChar,
  recordSpeak,
  type Progress,
} from "@/lib/learn";
import {
  AppStorePurchaseProvider,
  browserStore,
  createPurchaseProvider,
  EMPTY_ENTITLEMENT,
  MockPurchaseProvider,
  PRODUCT_ID,
  readEntitlement,
  type ProductId,
  type Entitlement,
  type PurchaseProvider,
} from "@/lib/purchase";
import { playChime, primeAudio, setAudioMuted, setMutedNotice, stopSpeaking } from "@/lib/speech";
import { Mascot } from "./mascot";

const PROGRESS_KEY = "tieulong.progress.v1";

type Award = { state: Progress; gained: number };

type LearningContextValue = {
  progress: Progress;
  premium: boolean;
  entitlement: Entitlement;
  today: string;
  greetingText: string;
  level: ReturnType<typeof levelFor>;
  lesson: ReturnType<typeof dailyLesson>;
  mockProvider: boolean;
  setName: (name: string) => void;
  dismissWelcome: () => void;
  setMuted: (muted: boolean) => void;
  markWord: (wordId: string, known: boolean) => number;
  finishQuiz: (slug: string, score: number) => number;
  finishDaily: (score: number) => number;
  finishDialogue: (slug: string) => number;
  recordChar: (char: string, misses: number) => number;
  recordSpeak: (itemId: string, score: number) => number;
  passSentence: (sentenceId: string, score: number, pay?: boolean) => number;
  /** One run of the topic's sentence cards read every sentence correctly. */
  passTopic: (slug: string) => void;
  passWord: (wordId: string, score: number) => void;
  /** Build 16: a topic's Vocabulary run reached the end. Passes the topic and turns its points into study xu (once per topic). */
  finishVocab: (slug: string, points: number) => Omit<VocabXuClaim, "progress">;
  /** v37: +1 xu the first time this lesson's Video bài học, Ngữ pháp or Tập viết is completed. Returns the xu paid (0 when already paid). */
  finishSection: (slug: string, section: SectionXuKind) => number;
  grantXu: (amount: number) => number;
  /** v39: store received flowers in Ô quà tặng instead of auto-converting in group chat. */
  receiveFlower: (gift: { id: string; from: string; count?: number; at?: number }) => number;
  /** v39: exchange flowers in Ô quà tặng into xu (1 flower = +4 xu). */
  exchangeFlowers: (count: number) => { exchanged: number; gainedXu: number };
  /** v38: +1 xu after one completed rewarded ad from the Home "QC +1 xu" button (daily limit). Returns the xu paid, or "limit". */
  rewardAdXu: () => number | "limit";
  /** Spend xu on something outside the course (topic chat rooms). False when the balance is short. */
  spendXu: (amount: number) => boolean;
  watchAd: () => string;
  shareReward: () => string;
  unlockLevel2: (cost: number) => string;
  unlockTopic: (slug: string) => string;
  unlockLevel: (level: number) => string;
  setAvatar: (avatar: string) => void;
  buy: (productId?: string) => Promise<string>;
  restore: () => Promise<string>;
  revokeMock: () => Promise<void>;
  resetProgress: () => void;
};

const LearningContext = createContext<LearningContextValue | null>(null);

export function useLearning() {
  const value = useContext(LearningContext);
  if (!value) throw new Error("useLearning phải nằm trong Providers");
  return value;
}

const serverProgress = emptyProgress();
let progressCache: { raw: string | null; value: Progress } = { raw: null, value: serverProgress };

function parseProgress(raw: string): Progress {
  const base = emptyProgress();
  try {
    const parsed = JSON.parse(raw) as Partial<Progress>;
    const loaded: Progress = {
      ...base,
      ...parsed,
      name: parsed.name?.trim() || base.name,
      grants: parsed.grants ?? {},
      words: parsed.words ?? {},
      chars: parsed.chars ?? {},
      speakingBest: parsed.speakingBest ?? {},
      lessons: parsed.lessons ?? {},
      activeDates: parsed.activeDates ?? [],
      dailies: parsed.dailies ?? [],
      dialogues: parsed.dialogues ?? [],
      studySeconds: parsed.studySeconds ?? {},
      xu: parsed.xu ?? 0,
      xuEarned: parsed.xuEarned ?? 0,
      xuAds: parsed.xuAds ?? 0,
      xuShares: parsed.xuShares ?? 0,
      passed: parsed.passed ?? {},
      adsOn: parsed.adsOn ?? "",
      adsCount: parsed.adsCount ?? 0,
      sharesOn: parsed.sharesOn ?? "",
      sharesCount: parsed.sharesCount ?? 0,
      level2Unlocked: parsed.level2Unlocked ?? false,
      topicsUnlocked: parsed.topicsUnlocked ?? {},
      levelsUnlocked: parsed.levelsUnlocked ?? {},
      avatar: parsed.avatar || "long",
      halfXu: parsed.halfXu ?? 0,
      studyXu: Math.min(Math.max(0, parsed.xu ?? 0), Math.max(0, Number(parsed.studyXu) || 0)),
      vocabXuClaimed: parsed.vocabXuClaimed ?? {},
      flowers: Math.max(0, Math.floor(Number(parsed.flowers) || 0)),
      flowerLog: Array.isArray(parsed.flowerLog) ? parsed.flowerLog.slice(0, 30) : [],
    };
    return XU_UNLOCK ? migrateUnlocks(loaded) : loaded;
  } catch {
    return base;
  }
}

function subscribeProgress(onChange: () => void) {
  window.addEventListener("tieulong-progress", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("tieulong-progress", onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readProgressSnapshot() {
  const raw = localStorage.getItem(PROGRESS_KEY);
  if (progressCache.raw === raw) return progressCache.value;
  const value = raw ? parseProgress(raw) : emptyProgress();
  progressCache = { raw, value };
  return value;
}

function commitProgress(next: Progress) {
  const raw = JSON.stringify(next);
  localStorage.setItem(PROGRESS_KEY, raw);
  progressCache = { raw, value: next };
  window.dispatchEvent(new Event("tieulong-progress"));
}

let entitlementCache: { raw: string | null; value: Entitlement } = { raw: null, value: EMPTY_ENTITLEMENT };

function subscribeEntitlement(onChange: () => void) {
  window.addEventListener("tieulong-entitlement", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("tieulong-entitlement", onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readEntitlementSnapshot() {
  const raw = localStorage.getItem("tieulong.entitlement.v1");
  const cached = entitlementCache.value;
  // A 1 tháng / 12 tháng package that just ended reads as none again (Luyện nói and topic 20+ lock again).
  const ended = cached.premium && cached.expiresAt !== null && !(Date.parse(cached.expiresAt) > Date.now());
  if (entitlementCache.raw === raw && !ended) return cached;
  const value = readEntitlement(browserStore());
  entitlementCache = { raw, value };
  return value;
}

function notifyEntitlement() {
  entitlementCache = { raw: null, value: EMPTY_ENTITLEMENT };
  window.dispatchEvent(new Event("tieulong-entitlement"));
}

export function Providers({ children }: { children: ReactNode }) {
  const chosen = useLocaleChoice();
  const localeReady = useLocaleReady();
  const profile = usePlayerProfile();
  const introState = useBeginnerIntroState();
  const introReview = useBeginnerIntroReview();
  const text = useText();
  const progress = useSyncExternalStore(subscribeProgress, readProgressSnapshot, () => serverProgress);
  const entitlement = useSyncExternalStore(subscribeEntitlement, readEntitlementSnapshot, () => EMPTY_ENTITLEMENT);
  const [toast, setToast] = useState<string | null>(null);
  const providerRef = useRef<PurchaseProvider | null>(null);
  const pathname = usePathname();
  const today = dateKey();

  // Layout effect: stop the previous screen's audio before the next screen's effects run, so a card that
  // auto-plays on entry (Từ vựng) is not silenced right after it starts when opened from another screen.
  useLayoutEffect(() => {
    stopSpeaking();
  }, [pathname]);

  useEffect(() => {
    setAudioMuted(progress.muted);
    if (progress.muted) stopSpeaking();
  }, [progress.muted]);

  useEffect(() => {
    setMutedNotice(() => {
      setToast("Đang tắt âm thanh");
      window.setTimeout(() => setToast(null), 1200);
    });
    return () => setMutedNotice(null);
  }, []);

  // iPhone build: rebuild the learning package from the Apple ID's purchases (no sign-in prompt), so a package
  // bought on another phone, an expired 1 tháng / 1 năm, or a refund shows up on launch.
  useEffect(() => {
    const provider = providerRef.current ?? createPurchaseProvider(browserStore());
    providerRef.current = provider;
    if (provider instanceof AppStorePurchaseProvider) void provider.refresh().then(() => notifyEntitlement());
  }, []);

  // Re-read the package when it ends while the app is open, and when the app comes back to the front.
  useEffect(() => {
    const onFront = () => {
      if (document.visibilityState === "visible") notifyEntitlement();
    };
    document.addEventListener("visibilitychange", onFront);
    let timer: number | undefined;
    if (entitlement.premium && entitlement.expiresAt) {
      const left = Date.parse(entitlement.expiresAt) - Date.now();
      if (Number.isFinite(left)) timer = window.setTimeout(() => notifyEntitlement(), Math.min(Math.max(left + 1000, 0), 2_000_000_000));
    }
    return () => {
      document.removeEventListener("visibilitychange", onFront);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [entitlement.premium, entitlement.expiresAt]);

  useEffect(() => {
    const prime = () => primeAudio();
    window.addEventListener("pointerdown", prime, { once: true });
    return () => window.removeEventListener("pointerdown", prime);
  }, []);

  function apply(result: Award) {
    const seconds = result.gained >= 20 ? 150 : result.gained >= 8 ? 45 : 25;
    const state = addStudySeconds(result.state, today, seconds);
    commitProgress(state);
    if (result.gained > 0) {
      setToast(`+${result.gained} XP`);
      playChime("xp", result.state.muted);
      window.setTimeout(() => setToast(null), 1400);
    }
    return result.gained;
  }

  const lesson = dailyLesson(allTopics, today);
  const value: LearningContextValue = {
      progress,
      premium: entitlement.premium,
      entitlement,
      today,
      greetingText: greeting(progress.name),
      level: levelFor(progress.xp),
      lesson,
      mockProvider: true,
      setName: (name) => commitProgress({ ...readProgressSnapshot(), name: name.trim() || "Tiên" }),
      dismissWelcome: () => commitProgress({ ...readProgressSnapshot(), welcomed: true }),
      setMuted: (muted) => commitProgress({ ...readProgressSnapshot(), muted }),
      markWord: (wordId, known) => apply(markWord(progress, today, wordId, known)),
      finishQuiz: (slug, score) => {
        const gained = apply(completeQuiz(progress, today, slug, score));
        if (/^l\d+-\d+$/.test(slug)) startPromoIfNeeded();
        return gained;
      },
      finishDaily: (score) => apply(completeDaily(progress, today, score)),
      finishDialogue: (slug) => apply(completeDialogue(progress, today, slug)),
      recordChar: (char, misses) => apply(recordChar(progress, today, char, misses)),
      recordSpeak: (itemId, score) => apply(recordSpeak(progress, today, itemId, score)),
      passSentence: (sentenceId, score, pay = true) => {
        const result = awardSentence(readProgressSnapshot(), sentenceId, score, pay);
        const capped = capXu(result.state, maxFreeXu(LEVEL1_SENTENCES), entitlement.premium);
        commitProgress(addStudySeconds(capped, today, 20));
        return result.coin;
      },
      passTopic: (slug) => {
        const result = passTopic(readProgressSnapshot(), today, slug);
        commitProgress(result.state);
      },
      passWord: (wordId, score) => {
        const result = awardWord(readProgressSnapshot(), wordId, score);
        commitProgress(addStudySeconds(result.state, today, 15));
      },
      finishVocab: (slug, points) => {
        const passed = passTopic(readProgressSnapshot(), today, slug).state;
        const claim = claimVocabXu(passed, slug, points);
        const capped = capXu(claim.progress, maxFreeXu(LEVEL1_SENTENCES), entitlement.premium);
        commitProgress(capped);
        return { xu: claim.xu, points: claim.points, pointsPerXu: claim.pointsPerXu, alreadyClaimed: claim.alreadyClaimed };
      },
      finishSection: (slug, section) => {
        const claim = claimSectionXu(readProgressSnapshot(), slug, section);
        if (claim.xu > 0) commitProgress(capXu(claim.progress, maxFreeXu(LEVEL1_SENTENCES), entitlement.premium));
        return claim.xu;
      },
      rewardAdXu: () => {
        const claim = claimHomeAdXu(readProgressSnapshot(), today);
        if (claim.xu > 0) commitProgress(capXu(claim.progress, maxFreeXu(LEVEL1_SENTENCES), entitlement.premium));
        return claim.limited ? "limit" : claim.xu;
      },
      grantXu: (amount) => {
        if (amount <= 0) return 0;
        const current = readProgressSnapshot();
        const next = capXu(
          { ...current, xu: current.xu + amount, xuEarned: current.xuEarned + amount },
          maxFreeXu(LEVEL1_SENTENCES),
          entitlement.premium,
        );
        commitProgress(next);
        return next.xu - current.xu;
      },
      receiveFlower: (gift) => {
        const res = receiveFlowerState(readProgressSnapshot(), gift);
        if (res.added > 0) commitProgress(res.progress);
        return res.added;
      },
      exchangeFlowers: (count) => {
        const res = exchangeFlowersState(readProgressSnapshot(), count);
        if (res.exchanged > 0) {
          commitProgress(capXu(res.progress, maxFreeXu(LEVEL1_SENTENCES), entitlement.premium));
        }
        return { exchanged: res.exchanged, gainedXu: res.gainedXu };
      },
      spendXu: (amount) => {
        const current = readProgressSnapshot();
        if (amount <= 0 || current.xu < amount) return false;
        commitProgress(payXu(current, amount));
        return true;
      },
      watchAd: () => {
        if (!MOCK_ADS_ENABLED) return "Bản này không có quảng cáo.";
        const current = readProgressSnapshot();
        const count = current.adsOn === today ? current.adsCount : 0;
        if (count >= DAILY_AD_LIMIT) return "Hôm nay đã hết lượt quảng cáo.";
        if (current.xuAds >= LIFETIME_AD_REWARDS * AD_XU) return "Bạn đã nhận đủ xu từ quảng cáo.";
        const next = capXu(
          { ...current, xu: current.xu + AD_XU, xuEarned: current.xuEarned + AD_XU, xuAds: current.xuAds + AD_XU, adsOn: today, adsCount: count + 1 },
          maxFreeXu(LEVEL1_SENTENCES),
          entitlement.premium,
        );
        commitProgress(next);
        return `Nhận ${AD_XU} xu.`;
      },
      shareReward: () => {
        if (!SHARE_REWARDS_ENABLED) return "Bản App Store không thưởng xu khi chia sẻ.";
        const current = readProgressSnapshot();
        const count = current.sharesOn === today ? current.sharesCount : 0;
        if (count >= DAILY_SHARE_LIMIT) return "Hôm nay đã hết lượt chia sẻ.";
        if (current.xuShares >= LIFETIME_SHARE_REWARDS * SHARE_XU) return "Bạn đã nhận đủ xu từ chia sẻ.";
        const next = capXu(
          { ...current, xu: current.xu + SHARE_XU, xuEarned: current.xuEarned + SHARE_XU, xuShares: current.xuShares + SHARE_XU, sharesOn: today, sharesCount: count + 1 },
          maxFreeXu(LEVEL1_SENTENCES),
          entitlement.premium,
        );
        commitProgress(next);
        return `Nhận ${SHARE_XU} xu vì đã chia sẻ.`;
      },
      unlockTopic: (slug) => {
        const result = spendOnTopic(readProgressSnapshot(), slug);
        if (result.ok) commitProgress(result.progress);
        return result.message;
      },
      unlockLevel: (level) => {
        const result = spendOnLevel(readProgressSnapshot(), level);
        if (result.ok) commitProgress(result.progress);
        return result.message;
      },
      unlockLevel2: (cost) => {
        const current = readProgressSnapshot();
        if (entitlement.premium || current.level2Unlocked) return "Cấp 2 đã mở.";
        if (current.xu < cost) return "Chưa đủ xu.";
        commitProgress({ ...payXu(current, cost), level2Unlocked: true });
        return "Đã mở cấp 2.";
      },
      setAvatar: (avatar) => commitProgress({ ...readProgressSnapshot(), avatar }),
      buy: async (productId?: string) => {
        const provider = providerRef.current ?? createPurchaseProvider(browserStore());
        providerRef.current = provider;
        const result = await provider.purchase((productId as ProductId | undefined) ?? PRODUCT_ID);
        notifyEntitlement();
        return result.message;
      },
      restore: async () => {
        const provider = providerRef.current ?? createPurchaseProvider(browserStore());
        providerRef.current = provider;
        const next = await provider.restore();
        notifyEntitlement();
        return next.premium ? "Đã khôi phục gói học." : "Chưa thấy gói học nào trên tài khoản này.";
      },
      revokeMock: async () => {
        const provider = providerRef.current;
        if (provider instanceof MockPurchaseProvider) {
          await provider.revoke();
          notifyEntitlement();
        }
      },
      resetProgress: () => commitProgress({ ...emptyProgress(), name: progress.name, muted: progress.muted, welcomed: true }),
  };

  useEffect(() => {
    if (!chosen || chosen === "vi" || !localeReady) return;
    return startEnglishDomFallback(document.body, chosen);
  }, [chosen, localeReady]);

  useEffect(() => {
    // During hydration `chosen` is still the server value (null) even when a language is saved,
    // so read storage directly: the device language is only used when nothing has been saved yet.
    const saved = readLocaleChoice();
    if (saved) applyDocumentLocale(saved);
    else setLocale(SKIP_ONBOARDING ? "vi" : detectLocale());
  }, [chosen]);

  // No stored language yet: it is picked from the device on the first effect. Render nothing until then,
  // and while the English table loads, so no Vietnamese flashes first.
  const stage = !chosen || !localeReady ? "language" : !profile ? "profile" : "app";
  const privacy = pathname === "/privacy" || pathname === "/privacy/";

  return (
    <LearningContext.Provider value={value}>
      <div className="app-root" onPointerDown={() => primeAudio()}>
        <div className="app-frame">
          {stage === "app" && !privacy ? <DesktopNav pathname={pathname} /> : null}
          {stage === "profile" && !privacy ? <ProfileSetup onSaveName={(name) => value.setName(name)} /> : null}
          {stage === "app" && !privacy && (introState === "pending" || introReview) ? (
            <BeginnerIntro
              userName={profile?.name || progress.name}
              onClose={() => {
                markBeginnerIntroDone();
                closeBeginnerIntro();
              }}
            />
          ) : null}
          {stage === "app" || privacy ? (
            <div className={showTabs(pathname) ? "pb-[calc(5.7rem+env(safe-area-inset-bottom))] min-[900px]:pb-8" : "pb-[calc(1.25rem+env(safe-area-inset-bottom))]"}>
              {privacy || (pathname !== "/" && pathname !== "") ? null : <PromoStrip />}
              {privacy ? null : <ReminderClock />}
              {privacy ? null : <PackageSheet />}
              <PresencePing active={Boolean(progress.welcomed)} />
              {children}
              <MomentsToast />
            </div>
          ) : null}
          {stage === "app" && showTabs(pathname) ? <TabBar pathname={pathname} /> : null}
          {toast ? (
            <div className="toast-pop pointer-events-none fixed bottom-28 left-1/2 z-40 rounded-full bg-ink px-4 py-2 text-sm font-extrabold text-gold">
              {text(toast)}
            </div>
          ) : null}
        </div>
      </div>
      <PwaRegister />
    </LearningContext.Provider>
  );
}

function showTabs(pathname: string) {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return ["/", "/noi/", "/kham-pha/", "/tro-chuyen/", "/toi/", "/viet/", "/chu-de/", "/di-lam/", "/mua-goi/", "/nhiem-vu/", "/xep-hang/"].includes(path);
}

const TABS = [
  { href: "/", label: "Học tập", icon: House },
  { href: "/noi/", label: "Luyện nói", icon: Mic },
  { href: "/kham-pha/", label: "Khám phá", icon: Compass },
  { href: "/tro-chuyen/", label: "Trò chuyện", icon: MessageCircle },
  { href: "/toi/", label: "Cá nhân", icon: UserRound },
];

/** v38: locked Luyện nói / Khám phá tabs navigate normally; the tab screen shows its content with a half-screen Gói học panel. */
function isPackageTab(href: string) {
  return href === "/noi/" || href === "/kham-pha/";
}

function DesktopNav({ pathname }: { pathname: string }) {
  const text = useText();
  const { entitlement } = useLearning();
  const speakLock = speakingLocked({ entitlement, unlockAll: UNLOCK_ALL });
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return (
    <nav className="desktop-nav" aria-label={text("Điều hướng")}>
      <p className="px-3 text-lg font-extrabold text-cinnabar">Chinese SayHi</p>
      <ul className="mt-4 space-y-1">
        {TABS.map((tab) => {
          const active = tab.href === "/" ? path === "/" : path.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <li key={tab.href}>
              <Link href={tab.href} data-tab-locked={isPackageTab(tab.href) && speakLock ? "" : undefined} className={`flex items-center gap-2 rounded-2xl px-3 py-2 text-sm font-extrabold hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cinnabar ${active ? "bg-white text-cinnabar" : "text-ink"}`}>
                <Icon className="h-5 w-5" />
                {text(tab.label)}
                {isPackageTab(tab.href) && speakLock ? <Lock className="ml-auto h-4 w-4 text-gold-deep" aria-label={text("Khóa")} /> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function TabBar({ pathname }: { pathname: string }) {
  const text = useText();
  const { entitlement } = useLearning();
  const speakLock = speakingLocked({ entitlement, unlockAll: UNLOCK_ALL });
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return (
    <nav className="tab-bar fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-line bg-cream/95 backdrop-blur" aria-label={text("Mục chính")}>
      <ul className="grid grid-cols-5 px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))]">
        {TABS.map((tab) => {
          const active = tab.href === "/" ? path === "/" : path.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <li key={tab.href}>
              <Link href={tab.href} data-tab-locked={isPackageTab(tab.href) && speakLock ? "" : undefined} className={`flex flex-col items-center gap-0.5 rounded-2xl py-1 text-[10px] leading-tight font-bold ${active ? "text-cinnabar" : "text-soft"}`}>
                <span className={`relative grid h-8 w-10 place-items-center rounded-full ${active ? "bg-[#ffe1d6]" : ""}`}>
                  <Icon className="h-5 w-5" />
                  {isPackageTab(tab.href) && speakLock ? <span className="absolute -top-0.5 right-0 grid h-4 w-4 place-items-center rounded-full bg-gold text-ink" aria-label={text("Khóa")}><Lock className="h-2.5 w-2.5" aria-hidden /></span> : null}
                </span>
                {text(tab.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
  }, []);
  return null;
}

export function ScreenHeader({ title, back, historyBack = false, sticky = true, noTranslateTitle = false }: { title: string; back: string; historyBack?: boolean; sticky?: boolean; noTranslateTitle?: boolean }) {
  const text = useText();
  const router = useRouter();
  const className = EXIT_CLASS;
  return (
    <header className={`${sticky ? "sticky top-0 z-20" : ""} flex items-center gap-2 bg-paper/90 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur`}>
      {historyBack ? (
        <button type="button" className={className} data-exit aria-label={text("Quay lại")} onClick={() => {
          if (window.history.length > 1) router.back();
          else window.location.assign(back);
        }}>
          <ChevronLeft className="h-7 w-7" strokeWidth={2.6} />
        </button>
      ) : (
        <Link href={back} className={className} data-exit aria-label={text("Quay lại")}>
          <ChevronLeft className="h-7 w-7" strokeWidth={2.6} />
        </Link>
      )}
      <h1 className="min-w-0 flex-1 truncate text-lg font-extrabold" translate={noTranslateTitle ? "no" : undefined} data-no-translate={noTranslateTitle ? "" : undefined}>{noTranslateTitle ? title : text(title)}</h1>
    </header>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  const text = useText();
  return (
    <div className="card mx-4 mt-6 px-5 py-8 text-center">
      <Mascot mood="think" className="mx-auto h-20 w-20" />
      <h2 className="mt-2 text-lg font-extrabold">{text(title)}</h2>
      <p className="mt-1 text-sm leading-6 text-soft">{text(body)}</p>
    </div>
  );
}
