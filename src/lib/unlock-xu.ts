import indexJson from "@/data/course-index.json";
import { workTopics } from "@/lib/content/work";
import { isTopicComplete, type Progress } from "./learn";
import { UNLOCK_ALL, XU_UNLOCK } from "./unlock";
import { TOPIC_COST_PASSES, XU_PER_SENTENCE } from "./economy";
import { readEntitlement } from "./purchase";
import { isReviewUnlocked, reviewUnlockAll } from "./review-unlock";

/**
 * Unlock rules for the iPhone build (NEXT_PUBLIC_UNLOCK_MODE=xu). Everything here is pure so it can be tested.
 *
 *  - Free from the start: "Mở đầu" (l1-00) and "Giới thiệu bản thân" (l1-01), no xu.
 *  - Build 16: topics 3-19 open strictly in order: the topic before it is passed AND its cost in xu is paid
 *    (8 xu for topics 3-9, 20 xu for topics 10-19). Finishing a topic's Vocabulary run passes it and pays its
 *    points as study xu once (5 points = 1 xu for topics 1-9, 10 points = 1 xu for topics 10-19). Opening a
 *    topic uses study xu first and drops the study xu left over; flower/ad/share xu are kept.
 *  - Every other topic opens when the topic before it is passed AND its cost in xu is paid.
 *    Passed = one run of its "Luyện nói" sentence cards with every sentence read correctly (topicPassed).
 *    Cost = TOPIC_COST_PASSES x the sentences in the topic before it (1 xu per correct sentence, so 2 full runs).
 *  - The first topic of levels 2-7 opens with its level. A level opens when the whole previous level is
 *    finished AND xu are paid. Cost = total sentences of the previous level (level 2 = 99, as before).
 *  - 1.3: only the first FREE_COURSE_TOPICS topics (course order) follow the xu rule. Every topic after them
 *    needs an active learning package (1 tháng, 1 năm or Trọn đời). An active package opens every topic and level.
 *    Topics a learner already opened with xu before 1.3 stay open.
 */

export { XU_UNLOCK };

/** v37: only "Mở đầu" (l1-00) is free. l1-01 onward starts locked and opens with xu. */
export const FREE_TOPIC_IDS: readonly string[] = ["l1-00"];

/** v21: topics 1-2 (l1-00, l1-01) are free, topics 3-8 (l1-02..l1-07) open with xu without a package, l1-08 onward (order >= 8) needs an active learning package AND still unlocks sequentially with xu. */
/** v37: l1-00 is free, l1-01..l1-04 (order 1-4) open with xu without a package, l1-05 onward (order >= 5) needs an active learning package AND still unlocks sequentially with xu. */
export const FREE_COURSE_TOPICS = 5;
let paidBoundary = FREE_COURSE_TOPICS;
/** Tests only: move the paid boundary (Infinity = the old all-xu rules). */
export function setPaidBoundary(limit: number) {
  paidBoundary = limit;
}

function storedPass() {
  if (typeof localStorage === "undefined") return false;
  try {
    return readEntitlement({ get: (key) => localStorage.getItem(key), set: () => undefined, remove: () => undefined }).premium;
  } catch {
    return false;
  }
}
let passCheck: () => boolean = storedPass;
/** Tests only: replace how an active learning package is detected (default: the entitlement saved on this phone). */
export function setLearningPassCheck(check: (() => boolean) | null) {
  passCheck = check ?? storedPass;
}
export function hasLearningPass() {
  return passCheck();
}

type IndexLesson = { id: string; index: number; ready: boolean; words: number; sentences?: number };
type IndexLevel = { level: number; lessons: IndexLesson[] };
const LEVELS = (indexJson as { levels: IndexLevel[] }).levels;

function lessonStub(lesson: IndexLesson) {
  return {
    slug: lesson.id,
    words: lesson.ready ? Array.from({ length: lesson.words }, (_, i) => ({ id: `${lesson.id}-w${i + 1}` })) : [],
  };
}

function find(slug: string) {
  for (const level of LEVELS) {
    const position = level.lessons.findIndex((lesson) => lesson.id === slug);
    if (position >= 0) return { level, position, lesson: level.lessons[position] };
  }
  return null;
}

/** 0-based position of a topic in the whole course (l1-00 is 0). -1 when not a course topic. */
export function courseOrder(slug: string) {
  let order = 0;
  for (const level of LEVELS) {
    for (const lesson of level.lessons) {
      if (lesson.id === slug) return order;
      order += 1;
    }
  }
  return -1;
}

/** True when this topic is past the free part of the course and needs a learning package. */
export function isPaidTopic(slug: string) {
  const order = courseOrder(slug);
  return order >= 0 && order >= paidBoundary;
}

export function isCourseTopic(slug: string) {
  return find(slug) !== null;
}

export function topicSentences(slug: string) {
  return find(slug)?.lesson.sentences ?? 0;
}

export function levelSentences(level: number) {
  return LEVELS.find((item) => item.level === level)?.lessons.reduce((sum, lesson) => sum + (lesson.sentences ?? 0), 0) ?? 0;
}

export function lastLevel() {
  return LEVELS[LEVELS.length - 1]?.level ?? 1;
}

/** xu to open a level. Level 1 is open. */
export function levelCost(level: number) {
  return level <= 1 ? 0 : levelSentences(level - 1);
}

/** xu one full, all-correct run of this topic's sentence cards pays. */
export function xuPerPass(slug: string) {
  return topicSentences(slug) * XU_PER_SENTENCE;
}

/** xu to open the topic that comes after `previous`. */
export function costAfter(previous: string) {
  return xuPerPass(previous) * TOPIC_COST_PASSES;
}

/** Progress key written when a run reads every sentence of the topic correctly. */
export function passKey(slug: string) {
  return `cau:${slug}`;
}

/** 1.1 rule: a topic is passed only after one run that reads every one of its sentences correctly. */
export function topicPassed(progress: Progress, slug: string) {
  return Boolean(progress.lessons[passKey(slug)]);
}

export function previousTopicId(slug: string) {
  const hit = find(slug);
  if (!hit || hit.position === 0) return null;
  return hit.level.lessons[hit.position - 1].id;
}

export function topicDone(progress: Progress, slug: string) {
  return find(slug) ? topicPassed(progress, slug) : false;
}

export function isLevelFinished(progress: Progress, level: number) {
  const hit = LEVELS.find((item) => item.level === level);
  return Boolean(hit) && hit!.lessons.every((lesson) => topicPassed(progress, lesson.id));
}

export function levelOpen(progress: Progress, level: number) {
  if (level <= 1 || reviewUnlockAll()) return true;
  const first = LEVELS.find((item) => item.level === level)?.lessons[0];
  if (first && isPaidTopic(first.id) && !hasLearningPass()) return false;
  return Boolean(progress.levelsUnlocked?.[String(level)]) || (level === 2 && progress.level2Unlocked);
}

/** Build 16: topics 3-9 (course order 2..8) cost STAGE1_TOPIC_COST xu, topics 10-19 (order 9..18) cost STAGE2_TOPIC_COST xu. */
/** v37: xu to open l1-01 (Giới thiệu bản thân) after finishing "Mở đầu". */
export const INTRO_NEXT_TOPIC_COST = 6;
export const STAGE1_TOPIC_COST = 8;
export const STAGE2_TOPIC_COST = 20;
/** First course order (0-based) of the harder stage: topic 10 (l1-09). */
export const STAGE2_FROM_ORDER = 9;
/** Vocabulary points per 1 study xu: 5 in the easy stage (topics 1-9), 10 in the hard stage (topics 10-19). */
export const STAGE1_POINTS_PER_XU = 5;
export const STAGE2_POINTS_PER_XU = 10;

/** First course order after the stage-2 fixed xu pricing (l1-19, order 19). */
const STAGE2_END_ORDER = 19;

/** xu to open this topic, once the topic before it is finished. 0 for free topics and for the first topic of a level. */
export function topicCost(slug: string) {
  if (FREE_TOPIC_IDS.includes(slug)) return 0;
  const order = courseOrder(slug);
  // v37: l1-01 (order 1) opens with xu after "Mở đầu". Its Vocabulary run (8 questions, all correct =
  // 1+2+3+4+5+5+5+5 = 30 points = 6 study xu) pays exactly this price, so a clean "Mở đầu" is enough.
  if (order === 1) return INTRO_NEXT_TOPIC_COST;
  if (order >= 2 && order < STAGE2_FROM_ORDER) return STAGE1_TOPIC_COST;
  if (order >= STAGE2_FROM_ORDER && order < STAGE2_END_ORDER) return STAGE2_TOPIC_COST;
  const previous = previousTopicId(slug);
  return previous ? costAfter(previous) : 0;
}

/** Vocabulary points that make 1 study xu for this topic. 0 = non-course tracks. */
export function vocabPointsPerXu(slug: string) {
  const order = courseOrder(slug);
  if (order < 0) return 0;
  return order < STAGE2_FROM_ORDER ? STAGE1_POINTS_PER_XU : STAGE2_POINTS_PER_XU;
}

/** Study xu inside the balance, kept between 0 and progress.xu (older saves have none). */
export function studyXuOf(progress: Progress) {
  return Math.min(Math.max(0, progress.xu), Math.max(0, progress.studyXu ?? 0));
}

/**
 * Build 16 spend for opening a topic: study xu pay first, then flower/ad/share xu. Whatever study xu are
 * left after the topic opens are dropped (they never carry over to the next topic); flower/ad/share xu stay.
 */
export function payTopicCost(progress: Progress, cost: number): Progress {
  const study = studyXuOf(progress);
  const bonus = Math.max(0, progress.xu - study);
  const usedFromBonus = Math.max(0, cost - study);
  return { ...progress, xu: Math.max(0, bonus - usedFromBonus), studyXu: 0 };
}

/** Spend for things other than topics (chat rooms, levels): study xu first, nothing is dropped. */
export function payXu(progress: Progress, amount: number): Progress {
  const study = studyXuOf(progress);
  const xu = Math.max(0, progress.xu - amount);
  return { ...progress, xu, studyXu: Math.min(xu, Math.max(0, study - amount)) };
}

export type VocabXuClaim = { progress: Progress; xu: number; points: number; pointsPerXu: number; alreadyClaimed: boolean };

/**
 * v37: finishing a topic's Vocabulary run passes the topic and turns its points into study xu.
 * Replaying pays only the improvement: delta = max(0, newEarned - best already claimed for this topic),
 * so 4 xu then 6 xu pays +2, and 6 xu then 5 xu pays 0.
 * Older saves only stored vocabXuClaimed[slug] = true without the amount. For those, the study xu still held
 * is taken as the amount already paid (prevBest = min(studyXu, earned)), so a legacy l1-00 claimed at 4 xu
 * that replays for 6 xu gets +2 xu right away, and nothing is ever paid twice.
 */
export function claimVocabXu(progress: Progress, slug: string, points: number): VocabXuClaim {
  const key = passKey(slug);
  const lessons = progress.lessons[key] ? progress.lessons : { ...progress.lessons, [key]: { score: 100 } };
  const passed: Progress = { ...progress, lessons };
  const pointsPerXu = vocabPointsPerXu(slug);
  const safePoints = Math.max(0, Math.floor(points || 0));
  if (!isCourseTopic(slug) || !pointsPerXu) {
    return { progress: passed, xu: 0, points: safePoints, pointsPerXu, alreadyClaimed: Boolean(progress.vocabXuClaimed?.[slug]) };
  }
  const earned = Math.floor(safePoints / pointsPerXu);
  const stored = progress.vocabXuBest?.[slug];
  const claimedBefore = Boolean(progress.vocabXuClaimed?.[slug]);
  const legacyUnknown = typeof stored !== "number" && claimedBefore;
  const prevBest = typeof stored === "number" ? Math.max(0, stored) : 0;
  if (legacyUnknown) {
    // v37 saves stored only "claimed" without the amount. Study xu still held from Vocabulary is the best
    // estimate of what was paid; when this is the only claimed topic it is exactly that topic's paid xu
    // (e.g. l1-00 claimed at 4 xu, studyXu 4). Never assume more than this run earned.
    const study = studyXuOf(progress);
    const legacyBest = Math.min(study, earned);
    const legacyDelta = Math.max(0, earned - legacyBest);
    if (legacyDelta <= 0) {
      return {
        progress: { ...passed, vocabXuBest: { ...progress.vocabXuBest, [slug]: Math.max(legacyBest, earned) } },
        xu: 0,
        points: safePoints,
        pointsPerXu,
        alreadyClaimed: true,
      };
    }
    return {
      progress: {
        ...passed,
        xu: progress.xu + legacyDelta,
        xuEarned: progress.xuEarned + legacyDelta,
        studyXu: study + legacyDelta,
        vocabXuBest: { ...progress.vocabXuBest, [slug]: earned },
      },
      xu: legacyDelta,
      points: safePoints,
      pointsPerXu,
      alreadyClaimed: false,
    };
  }
  const delta = Math.max(0, earned - prevBest);
  const claimedEver = claimedBefore || prevBest > 0;
  if (delta <= 0) {
    // Nothing new to pay. Record a 0 baseline only when nothing was claimed yet, so later runs can still pay.
    const best = typeof stored === "number" ? stored : claimedBefore ? earned : undefined;
    return {
      progress: best === undefined ? passed : { ...passed, vocabXuBest: { ...progress.vocabXuBest, [slug]: best } },
      xu: 0,
      points: safePoints,
      pointsPerXu,
      alreadyClaimed: claimedEver && earned <= prevBest && prevBest > 0,
    };
  }
  const study = studyXuOf(progress);
  return {
    progress: {
      ...passed,
      xu: progress.xu + delta,
      xuEarned: progress.xuEarned + delta,
      studyXu: study + delta,
      vocabXuClaimed: { ...progress.vocabXuClaimed, [slug]: true },
      vocabXuBest: { ...progress.vocabXuBest, [slug]: earned },
    },
    xu: delta,
    points: safePoints,
    pointsPerXu,
    alreadyClaimed: false,
  };
}

export type SectionXuKind = "video" | "grammar" | "writing";
export type SectionXuClaim = { progress: Progress; xu: number };

export function sectionXuKey(slug: string, section: SectionXuKind) {
  return `${slug}:${section}`;
}

/** v37: +1 study xu the first time a lesson's Video bài học, Ngữ pháp or Tập viết is completed. */
export const SECTION_XU = 1;

export function claimSectionXu(progress: Progress, slug: string, section: SectionXuKind): SectionXuClaim {
  if (!slug) return { progress, xu: 0 };
  const key = sectionXuKey(slug, section);
  if (progress.sectionXuClaimed?.[key]) return { progress, xu: 0 };
  const study = studyXuOf(progress);
  return {
    progress: {
      ...progress,
      xu: progress.xu + SECTION_XU,
      xuEarned: progress.xuEarned + SECTION_XU,
      studyXu: study + SECTION_XU,
      sectionXuClaimed: { ...progress.sectionXuClaimed, [key]: true },
    },
    xu: SECTION_XU,
  };
}

export type Access =
  | { state: "open" }
  | { state: "need-level"; level: number; cost: number; previousLevelDone: boolean; levelBelowOpen: boolean }
  | { state: "need-previous"; previous: string; cost: number }
  | { state: "need-xu"; cost: number; previous: string | null }
  | { state: "need-pass" };

export function topicAccess(progress: Progress, slug: string): Access {
  const hit = find(slug);
  if (!hit) return { state: "open" };
  if (FREE_TOPIC_IDS.includes(slug)) return { state: "open" };
  // Review build: the first 20 topics are open (see review-unlock.ts, one line to turn off).
  if (isReviewUnlocked(slug)) return { state: "open" };
  const level = hit.level.level;
  // v21: l1-08 onward (isPaidTopic) requires an active learning package; when expired it locks again
  // while preserving progress & topicsUnlocked in storage so renewal immediately restores access.
  if (isPaidTopic(slug) && !hasLearningPass()) {
    return { state: "need-pass" };
  }
  if (!levelOpen(progress, level)) {
    return { state: "need-level", level, cost: levelCost(level), previousLevelDone: isLevelFinished(progress, level - 1), levelBelowOpen: levelOpen(progress, level - 1) };
  }
  if (hit.position === 0 || progress.topicsUnlocked?.[slug]) return { state: "open" };
  const previous = hit.level.lessons[hit.position - 1].id;
  const cost = topicCost(slug);
  if (!topicDone(progress, previous)) return { state: "need-previous", previous, cost };
  return { state: "need-xu", cost, previous };
}

export function courseTopicOpen(progress: Progress, slug: string) {
  return topicAccess(progress, slug).state === "open";
}

/**
 * The one thing the learner can open next: the first locked item in course order.
 * Only this item shows an xu price. Everything further ahead shows a plain lock.
 */
export type NextUnlock = { kind: "topic"; slug: string } | { kind: "level"; level: number } | null;

export function nextUnlock(progress: Progress): NextUnlock {
  for (const level of LEVELS) {
    if (!levelOpen(progress, level.level)) return { kind: "level", level: level.level };
    for (const lesson of level.lessons) {
      if (topicAccess(progress, lesson.id).state !== "open") return { kind: "topic", slug: lesson.id };
    }
  }
  return null;
}

/** True only for the single next topic (course or work track). */
export function isNextTopic(progress: Progress, slug: string) {
  if (workTopics.some((topic) => topic.slug === slug)) {
    const next = workTopics.find((topic) => workAccess(progress, topic.slug)?.state !== "open");
    return next?.slug === slug;
  }
  const next = nextUnlock(progress);
  return next?.kind === "topic" && next.slug === slug;
}

/** True only when this closed level is the next thing to open. */
export function isNextLevel(progress: Progress, level: number) {
  const next = nextUnlock(progress);
  return next?.kind === "level" && next.level === level;
}

export type LevelAccess =
  | { state: "open" }
  | { state: "need-previous-level"; cost: number }
  | { state: "need-xu"; cost: number }
  | { state: "need-pass" };

export function levelAccess(progress: Progress, level: number): LevelAccess {
  if (levelOpen(progress, level)) return { state: "open" };
  const first = LEVELS.find((item) => item.level === level)?.lessons[0];
  if (first && isPaidTopic(first.id) && !hasLearningPass()) return { state: "need-pass" };
  const cost = levelCost(level);
  if (!levelOpen(progress, level - 1) || !isLevelFinished(progress, level - 1)) return { state: "need-previous-level", cost };
  return { state: "need-xu", cost };
}

export type SpendResult = { ok: true; progress: Progress; message: string } | { ok: false; message: string };

export function spendOnTopic(progress: Progress, slug: string): SpendResult {
  const work = workAccess(progress, slug);
  if (work) {
    if (work.state === "open") return { ok: false, message: "Bài này đã mở." };
    if (work.state === "need-previous") return { ok: false, message: "Hãy học xong bài trước đã." };
    if (progress.xu < work.cost) return { ok: false, message: "Chưa đủ xu." };
    return { ok: true, message: "Đã mở bài.", progress: { ...payTopicCost(progress, work.cost), topicsUnlocked: { ...progress.topicsUnlocked, [slug]: true } } };
  }
  const access = topicAccess(progress, slug);
  if (access.state === "open") return { ok: false, message: "Bài này đã mở." };
  if (access.state === "need-pass") return { ok: false, message: "Bài này cần gói học." };
  if (access.state === "need-level") return { ok: false, message: "Hãy mở cấp này trước." };
  if (access.state === "need-previous") return { ok: false, message: "Hãy học xong bài trước đã." };
  if (progress.xu < access.cost) return { ok: false, message: "Chưa đủ xu." };
  return { ok: true, message: "Đã mở bài.", progress: { ...payTopicCost(progress, access.cost), topicsUnlocked: { ...progress.topicsUnlocked, [slug]: true } } };
}

export function spendOnLevel(progress: Progress, level: number): SpendResult {
  if (level < 2 || level > lastLevel()) return { ok: false, message: "Không có cấp này." };
  const access = levelAccess(progress, level);
  if (access.state === "open") return { ok: false, message: `Cấp ${level} đã mở.` };
  if (access.state === "need-pass") return { ok: false, message: "Cấp này cần gói học." };
  if (access.state === "need-previous-level") return { ok: false, message: `Hãy học xong cấp ${level - 1} trước đã.` };
  if (progress.xu < access.cost) return { ok: false, message: "Chưa đủ xu." };
  return {
    ok: true,
    message: `Đã mở cấp ${level}.`,
    progress: {
      ...payXu(progress, access.cost),
      level2Unlocked: level === 2 ? true : progress.level2Unlocked,
      levelsUnlocked: { ...progress.levelsUnlocked, [String(level)]: true },
    },
  };
}

/* The older "Giao tiếp đi làm" track: 9 topics, the first two free. Same rule: finish the one before it, pay its word count in xu. */
export function workIds() {
  return workTopics.map((topic) => topic.slug);
}

export type WorkAccess = { state: "open" } | { state: "need-previous"; previous: string; cost: number } | { state: "need-xu"; previous: string; cost: number };

/** Returns null when the slug is not a work-track topic. */
export function workAccess(progress: Progress, slug: string): WorkAccess | null {
  const position = workTopics.findIndex((topic) => topic.slug === slug);
  if (position < 0) return null;
  if (position < 2 || progress.topicsUnlocked?.[slug] || hasLearningPass()) return { state: "open" };
  const previous = workTopics[position - 1];
  const cost = previous.words.length;
  if (!isTopicComplete(progress, previous)) return { state: "need-previous", previous: previous.slug, cost };
  return { state: "need-xu", previous: previous.slug, cost };
}

export function workTopicCost(slug: string) {
  const position = workTopics.findIndex((topic) => topic.slug === slug);
  return position < 2 ? 0 : workTopics[position - 1].words.length;
}

/** Brings a saved device forward: whatever the learner already opened or started stays open. */
export function migrateUnlocks(progress: Progress): Progress {
  const started = new Set<string>();
  const note = (id: string) => {
    const match = /^(l\d-\d\d)(?:-|$)/.exec(id);
    if (match) started.add(match[1]);
  };
  for (const id of Object.keys(progress.passed)) note(id);
  for (const [id, value] of Object.entries(progress.words)) if (value?.known) note(id);
  for (const id of Object.keys(progress.lessons)) note(id.replace(/^(grammar|reading|cau):/, ""));
  for (const id of progress.dialogues) note(id);
  const topicsUnlocked = { ...progress.topicsUnlocked };
  const levelsUnlocked = { ...progress.levelsUnlocked };
  if (progress.level2Unlocked) levelsUnlocked["2"] = true;
  // Before 1.3 every started topic stayed open. From 1.3 on, topics past the free part open only with a package,
  // so studying them while a 1 tháng / 1 năm package was active does not keep them open after it ends.
  const legacy = !progress.paidRuleV3;
  for (const level of LEVELS) {
    let last = -1;
    level.lessons.forEach((lesson, position) => {
      if (started.has(lesson.id) || isTopicComplete(progress, lessonStub(lesson))) last = position;
    });
    if (last < 0) continue;
    if (level.level >= 2 && (legacy || !isPaidTopic(level.lessons[0].id))) levelsUnlocked[String(level.level)] = true;
    for (let position = 0; position <= last; position += 1) {
      const id = level.lessons[position].id;
      if (legacy || !isPaidTopic(id)) topicsUnlocked[id] = true;
    }
  }
  // One-time move to the 1.1 pass rule: topics a learner already finished under the 1.0 rule count as passed.
  let lessons = progress.lessons;
  if (!progress.passRuleV2) {
    lessons = { ...progress.lessons };
    for (const level of LEVELS) {
      for (const lesson of level.lessons) {
        if (isTopicComplete(progress, lessonStub(lesson)) && !lessons[passKey(lesson.id)]) lessons[passKey(lesson.id)] = { score: 100 };
      }
    }
  }
  const same = Object.keys(topicsUnlocked).length === Object.keys(progress.topicsUnlocked ?? {}).length
    && Object.keys(levelsUnlocked).length === Object.keys(progress.levelsUnlocked ?? {}).length
    && progress.passRuleV2
    && progress.paidRuleV3;
  return same ? progress : { ...progress, topicsUnlocked, levelsUnlocked, lessons, passRuleV2: true, paidRuleV3: true };
}

/** Whether a course lesson's screens (vocabulary, grammar, reading, quiz, speaking) are open. */
export function lessonUnlocked(progress: Progress, premium: boolean, level: number, slug: string) {
  if (UNLOCK_ALL) return true;
  if (isReviewUnlocked(slug)) return true;
  if (XU_UNLOCK) return courseTopicOpen(progress, slug);
  return level === 1 || premium || (level === 2 && progress.level2Unlocked);
}
