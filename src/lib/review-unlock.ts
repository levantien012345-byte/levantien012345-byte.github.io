import indexJson from "@/data/course-index.json";

/**
 * REVIEW BUILD SWITCH (Build 12, turned off again in Build 15). While this is true, the first REVIEW_UNLOCK_COUNT topics of the course
 * (l1-00 .. l1-19) are open for everyone: no xu, no "finish the topic before", no learning package.
 * Every other unlock rule stays exactly as it was behind it. To go back to the normal rules, change
 * `true` to `false` on the next line (nothing else needs to change).
 */
export const REVIEW_UNLOCK_FIRST_20_TOPICS = false;

export const REVIEW_UNLOCK_COUNT = 20;

let enabled = REVIEW_UNLOCK_FIRST_20_TOPICS;
/** Tests only: turn the review switch on or off. */
export function setReviewUnlock(on: boolean) {
  enabled = on;
}

const FIRST_TOPICS: ReadonlySet<string> = new Set(
  (indexJson as { levels: { lessons: { id: string }[] }[] }).levels.flatMap((level) => level.lessons.map((lesson) => lesson.id)).slice(0, REVIEW_UNLOCK_COUNT),
);

/** True when the review switch is on and this is one of the first 20 course topics. */
export function isReviewUnlocked(slug: string | undefined | null) {
  return enabled && Boolean(slug) && FIRST_TOPICS.has(slug as string);
}

/** How many leading course topics the review switch opens right now (20 when on, 0 when off). */
export function reviewOpenCount() {
  return enabled ? REVIEW_UNLOCK_COUNT : 0;
}
