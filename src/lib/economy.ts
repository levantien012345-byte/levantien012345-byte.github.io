/** Web rewards. App Store builds must set NEXT_PUBLIC_REWARD_SHARES=false — Apple disallows share rewards. */
export const SHARE_REWARDS_ENABLED = process.env.NEXT_PUBLIC_REWARD_SHARES !== "false";

/** The web build has a sample "watch an ad" button with no real ad. Store builds set NEXT_PUBLIC_MOCK_ADS=false to hide it. */
export const MOCK_ADS_ENABLED = process.env.NEXT_PUBLIC_MOCK_ADS !== "false";

export const AD_XU = 2;
export const SHARE_XU = 2;
export const ADS_IN_LEVEL2_FORMULA = 10;
export const SHARES_IN_LEVEL2_FORMULA = 10;
export const DAILY_AD_LIMIT = 8;
export const DAILY_SHARE_LIMIT = 2;
export const LIFETIME_AD_REWARDS = 10;
export const LIFETIME_SHARE_REWARDS = 10;
export const PASS_SCORE = 40;
/**
 * Version 1.1 xu rule. Xu come only from reading a lesson sentence correctly (score >= PASS_SCORE) in the
 * "Luyện nói" sentence cards: XU_PER_SENTENCE for each sentence, once per run through the cards.
 * Vocabulary, matching, quizzes and the chat guessing game give points/XP but no xu.
 * A topic counts as passed only when one run reads every sentence correctly.
 * A locked topic costs TOPIC_COST_PASSES full runs of the topic before it (sentences x XU_PER_SENTENCE x passes).
 * Build 16: finishing a topic's Vocabulary also pays its points as study xu once per topic, and topics 3-19
 * have fixed prices (8 / 20 xu). See claimVocabXu, topicCost and payTopicCost in unlock-xu.ts.
 */
export const XU_PER_SENTENCE = 1;
export const TOPIC_COST_PASSES = 2;
/** Intro lesson completion bonus, before pronunciation misses and 90+ bonuses. */
export const INTRO_LESSON_XU = 10;
export const INTRO_MISS_XU = 5;
export const INTRO_GREAT_XU = 1;

export const PACKAGES = [
  { id: "thang", title: "1 tháng", priceLabel: "150.000đ", days: 30, storeId: "com.levantien.chinesesayhi.goi1thang", blurb: "Mở mọi bài học và từ vựng trong 30 ngày." },
  { id: "nam", title: "12 tháng", priceLabel: "500.000đ", days: 365, storeId: "com.levantien.chinesesayhi.goi1nam", blurb: "Mở mọi bài học và từ vựng trong một năm." },
  { id: "doi", title: "Trọn đời", priceLabel: "2.000.000đ", days: null, storeId: "com.levantien.chinesesayhi.goitrondoi", blurb: "Mở mọi bài học và từ vựng, không hết hạn." },
] as const;

export type PackageId = (typeof PACKAGES)[number]["id"];

export function level2Cost(level1Sentences: number, sharesEnabled = SHARE_REWARDS_ENABLED, adsEnabled = MOCK_ADS_ENABLED) {
  return level1Sentences + (adsEnabled ? ADS_IN_LEVEL2_FORMULA * AD_XU : 0) + (sharesEnabled ? SHARES_IN_LEVEL2_FORMULA * SHARE_XU : 0);
}

/** Highest xu a free account can hold: each Level 1 sentence once, one half-xu replay, and the capped ads and shares. */
export function maxFreeXu(level1Sentences: number, sharesEnabled = SHARE_REWARDS_ENABLED, adsEnabled = MOCK_ADS_ENABLED) {
  const replay = Math.floor(level1Sentences / 2);
  const ads = adsEnabled ? LIFETIME_AD_REWARDS * AD_XU : 0;
  const shares = sharesEnabled ? LIFETIME_SHARE_REWARDS * SHARE_XU : 0;
  return level1Sentences + replay + ads + shares;
}

export function level3Cost(level1Sentences: number, sharesEnabled = SHARE_REWARDS_ENABLED, adsEnabled = MOCK_ADS_ENABLED) {
  return maxFreeXu(level1Sentences, sharesEnabled, adsEnabled) + 1;
}

export const RANKS = [
  { id: "dong", name: "Đồng", min: 0 },
  { id: "bac", name: "Bạc", min: 30 },
  { id: "vang", name: "Vàng", min: 80 },
  { id: "bach-kim", name: "Bạch kim", min: 150 },
  { id: "kim-cuong", name: "Kim cương", min: 280 },
  { id: "cao-thu", name: "Cao thủ", min: 500 },
] as const;

export function rankFor(xuEarned: number) {
  let current: (typeof RANKS)[number] = RANKS[0];
  for (const rank of RANKS) {
    if (xuEarned >= rank.min) current = rank;
  }
  const next = RANKS.find((rank) => rank.min > xuEarned) ?? null;
  const span = next ? next.min - current.min : 1;
  const into = xuEarned - current.min;
  return { ...current, next, ratio: next ? Math.min(1, into / span) : 1 };
}
