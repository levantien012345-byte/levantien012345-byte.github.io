import indexJson from "@/data/course-index.json";
import { workTopics } from "@/lib/content/work";
import { isTopicComplete, type Progress } from "./learn";
import { UNLOCK_ALL, XU_UNLOCK } from "./unlock";
import { TOPIC_COST_PASSES, XU_PER_SENTENCE } from "./economy";
import { readEntitlement } from "./purchase";
import { isReviewUnlocked } from "./review-unlock";

/**
 * Unlock rules for the iPhone build (NEXT_PUBLIC_UNLOCK_MODE=xu). Everything here is pure so it can be tested.
 *
 *  - Free from the start: "Mở đầu" (l1-00) and "Giới thiệu bản thân" (l1-01), no xu.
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

export const FREE_TOPIC_IDS: readonly string[] = ["l1-00", "l1-01"];

/** Build 15: topics 1-2 are free, topics 3-19 open with xu, topic 20 onward (l1-19, order >= 19) needs a learning package. */
export const FREE_COURSE_TOPICS = 19;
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
  return level <= 1 || hasLearningPass() || Boolean(progress.levelsUnlocked?.[String(level)]) || (level === 2 && progress.level2Unlocked);
}

/** xu to open this topic, once the topic before it is finished. 0 for free topics and for the first topic of a level. */
export function topicCost(slug: string) {
  if (FREE_TOPIC_IDS.includes(slug)) return 0;
  const previous = previousTopicId(slug);
  return previous ? costAfter(previous) : 0;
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
  if (hasLearningPass()) return { state: "open" };
  // Review build: the first 20 topics are open (see review-unlock.ts, one line to turn off).
  if (isReviewUnlocked(slug)) return { state: "open" };
  const level = hit.level.level;
  if (isPaidTopic(slug)) {
    const grandfathered = progress.topicsUnlocked?.[slug] || (hit.position === 0 && level >= 2 && levelOpen(progress, level));
    return grandfathered ? { state: "open" } : { state: "need-pass" };
  }
  if (!levelOpen(progress, level)) {
    return { state: "need-level", level, cost: levelCost(level), previousLevelDone: isLevelFinished(progress, level - 1), levelBelowOpen: levelOpen(progress, level - 1) };
  }
  if (hit.position === 0 || progress.topicsUnlocked?.[slug]) return { state: "open" };
  const previous = hit.level.lessons[hit.position - 1].id;
  const cost = costAfter(previous);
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
  if (first && isPaidTopic(first.id)) return { state: "need-pass" };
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
    return { ok: true, message: "Đã mở bài.", progress: { ...progress, xu: progress.xu - work.cost, topicsUnlocked: { ...progress.topicsUnlocked, [slug]: true } } };
  }
  const access = topicAccess(progress, slug);
  if (access.state === "open") return { ok: false, message: "Bài này đã mở." };
  if (access.state === "need-pass") return { ok: false, message: "Bài này cần gói học." };
  if (access.state === "need-level") return { ok: false, message: "Hãy mở cấp này trước." };
  if (access.state === "need-previous") return { ok: false, message: "Hãy học xong bài trước đã." };
  if (progress.xu < access.cost) return { ok: false, message: "Chưa đủ xu." };
  return { ok: true, message: "Đã mở bài.", progress: { ...progress, xu: progress.xu - access.cost, topicsUnlocked: { ...progress.topicsUnlocked, [slug]: true } } };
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
      ...progress,
      xu: progress.xu - access.cost,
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
  if (XU_UNLOCK) return premium || courseTopicOpen(progress, slug);
  return level === 1 || premium || (level === 2 && progress.level2Unlocked);
}
