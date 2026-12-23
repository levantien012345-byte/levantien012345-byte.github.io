import indexJson from "@/data/course-index.json";

/**
 * REVIEW_UNLOCK_ALL (v2 upgrade, section 6). While this is true, EVERY lesson that has content is open so the
 * owner can review it: no xu, no "finish the lesson before", no learning package, no lock icon. Lessons without
 * content stay "Coming soon". The normal unlock rules are untouched behind this switch.
 * Only turn it on in a preview branch. next.config.ts refuses to build main or a store build while it is true
 * (scripts/review-unlock-guard.mjs). To go back to normal, change `true` to `false` on the next line.
 */
/**
 * v39 preview review: NEXT_PUBLIC_UNLOCK_ALL=1 at build time opens every lesson with content (preview only).
 * Unset (production / App Store / Google Play builds) keeps the normal locks. Never hardcode `true` here.
 */
export const REVIEW_UNLOCK_ALL: boolean = process.env.NEXT_PUBLIC_UNLOCK_ALL === "1";

/**
 * Older REVIEW BUILD SWITCH (Build 12, turned off again in Build 15). While this is true, the first REVIEW_UNLOCK_COUNT topics of the course
 * (l1-00 .. l1-19) are open for everyone: no xu, no "finish the topic before", no learning package.
 * Every other unlock rule stays exactly as it was behind it. To go back to the normal rules, change
 * `true` to `false` on the next line (nothing else needs to change).
 */
export const REVIEW_UNLOCK_FIRST_20_TOPICS = false;

export const REVIEW_UNLOCK_COUNT = 20;

type IndexLesson = { id: string; ready: boolean; words: number };
const LESSONS = (indexJson as { levels: { lessons: IndexLesson[] }[] }).levels.flatMap((level) => level.lessons);

let enabled = REVIEW_UNLOCK_FIRST_20_TOPICS;
// The unit tests check the normal lock rules, so `npm test` sets REVIEW_UNLOCK_ALL_OFF=1 (tests that need the switch call setReviewUnlockAll(true)).
const testsOff = typeof process !== "undefined" && process.env?.REVIEW_UNLOCK_ALL_OFF === "1";
let allEnabled = REVIEW_UNLOCK_ALL && !testsOff;
/** Tests only: turn the review switch on or off. */
export function setReviewUnlock(on: boolean) {
  enabled = on;
}
/** Tests only: turn REVIEW_UNLOCK_ALL on or off. */
export function setReviewUnlockAll(on: boolean) {
  allEnabled = on;
}

const FIRST_TOPICS: ReadonlySet<string> = new Set(LESSONS.map((lesson) => lesson.id).slice(0, REVIEW_UNLOCK_COUNT));
const WITH_CONTENT: ReadonlySet<string> = new Set(LESSONS.filter((lesson) => lesson.ready && lesson.words > 0).map((lesson) => lesson.id));

/** A lesson has content when the course index marks it ready and it has words. Others show "Coming soon". */
export function lessonHasContent(slug: string | undefined | null) {
  return Boolean(slug) && WITH_CONTENT.has(slug as string);
}

/** True while REVIEW_UNLOCK_ALL is on (everything with content is open). */
export function reviewUnlockAll() {
  return allEnabled;
}

/** True when a review switch opens this topic. */
export function isReviewUnlocked(slug: string | undefined | null) {
  if (allEnabled && lessonHasContent(slug)) return true;
  return enabled && Boolean(slug) && FIRST_TOPICS.has(slug as string);
}

/** How many leading course topics the review switch opens right now (20 when on, 0 when off; every topic with content under REVIEW_UNLOCK_ALL). */
export function reviewOpenCount() {
  if (allEnabled) return WITH_CONTENT.size;
  return enabled ? REVIEW_UNLOCK_COUNT : 0;
}
