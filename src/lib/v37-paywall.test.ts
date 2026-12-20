import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

process.env.NEXT_PUBLIC_UNLOCK_MODE = "xu";

/* eslint-disable @typescript-eslint/no-require-imports */
require("./review-unlock").setReviewUnlock(false);
const rules = require("./unlock-xu") as typeof import("./unlock-xu");
const learn = require("./learn") as typeof import("./learn");
const course = require("./course") as typeof import("./course");
const review = require("./review-unlock") as typeof import("./review-unlock");
const speaking = require("./speaking-lock") as typeof import("./speaking-lock");
const rounds = require("./vocab-rounds") as typeof import("./vocab-rounds");
const streak = require("./score-streak") as typeof import("./score-streak");
const levelWords = require("./level-words") as typeof import("./level-words");
const index = require("../data/course-index.json") as { levels: { level: number; lessons: { id: string }[] }[] };

const ORDER = index.levels.flatMap((level) => level.lessons.map((lesson) => lesson.id));
let pass = false;
rules.setLearningPassCheck(() => pass);
const fresh = () => learn.emptyProgress();
type P = ReturnType<typeof fresh>;
const finish = (progress: P, slug: string) => learn.passTopic(progress, "2026-12-20", slug).state;

function openWithXu(progress: P, slug: string) {
  if (rules.topicAccess(progress, slug).state === "open") return progress;
  const paid = rules.spendOnTopic({ ...progress, xu: progress.xu + 1000, studyXu: 0 }, slug);
  assert.ok(paid.ok, `${slug}: ${paid.ok ? "" : paid.message}`);
  return paid.ok ? paid.progress : progress;
}

test("v37: only l1-00 (Mở đầu) is free; l1-01..l1-04 start locked and open with xu", () => {
  pass = false;
  assert.deepEqual(rules.FREE_TOPIC_IDS, ["l1-00"]);
  assert.equal(rules.FREE_COURSE_TOPICS, 5);
  assert.equal(review.REVIEW_UNLOCK_ALL, false, "review unlock all is off so v37 shows the real locks");
  assert.equal(review.reviewUnlockAll(), false);
  let progress = fresh();
  assert.equal(rules.topicAccess(progress, "l1-00").state, "open");
  for (const slug of ["l1-01", "l1-02", "l1-03", "l1-04"]) {
    assert.notEqual(rules.topicAccess(progress, slug).state, "open", `${slug} starts locked`);
    assert.notEqual(rules.topicAccess(progress, slug).state, "need-pass", `${slug} never needs a package`);
    assert.equal(rules.lessonUnlocked(progress, false, 1, slug), false, `${slug} direct URL is gated`);
  }
  const nodes = course.courseNodes();
  const visual = (slug: string, p: P) => course.visualState(nodes.find((node) => node.topic.slug === slug)!, nodes, p, false);
  assert.equal(visual("l1-00", progress), "current");
  for (const slug of ["l1-01", "l1-02", "l1-03", "l1-04"]) assert.notEqual(visual(slug, progress), "current", `${slug} shows a lock`);

  // Finish Mở đầu -> l1-01 can be bought with xu, no package.
  assert.equal(rules.topicAccess(progress, "l1-01").state, "need-previous");
  progress = rules.claimVocabXu(progress, "l1-00", 30).progress;
  assert.deepEqual(rules.topicAccess(progress, "l1-01"), { state: "need-xu", cost: 6, previous: "l1-00" });
  assert.equal(progress.xu, 6, "a clean Mở đầu Vocabulary run pays exactly the 6 xu for l1-01");
  const opened = rules.spendOnTopic(progress, "l1-01");
  assert.ok(opened.ok);
  if (opened.ok) progress = opened.progress;
  assert.equal(rules.topicAccess(progress, "l1-01").state, "open");
  assert.equal(rules.lessonUnlocked(progress, false, 1, "l1-01"), true);

  // l1-01 -> l1-04 unlock sequentially with xu.
  for (const [prev, next] of [["l1-01", "l1-02"], ["l1-02", "l1-03"], ["l1-03", "l1-04"]]) {
    assert.equal(rules.topicAccess(progress, next).state, "need-previous", `${next} waits for ${prev}`);
    progress = finish(progress, prev);
    assert.equal(rules.topicAccess(progress, next).state, "need-xu", `${next} opens with xu`);
    assert.equal(rules.topicCost(next), 8);
    progress = openWithXu(progress, next);
    assert.equal(rules.topicAccess(progress, next).state, "open");
  }
});

test("v37: finishing Mở đầu Vocabulary with every question right earns at least the 6 xu for l1-01", () => {
  const level1 = JSON.parse(readFileSync("public/course/level-1.json", "utf8")) as { lessons: { id: string; parts: { words: unknown[] }[] }[] };
  const words = level1.lessons.find((lesson) => lesson.id === "l1-00")!.parts.flatMap((part) => part.words);
  const questions = rounds.planVocabRounds(words as never).filter((step) => step.kind !== "learn").length;
  assert.ok(questions >= 8, `Mở đầu has ${questions} questions`);
  let state = streak.emptyStreak();
  for (let i = 0; i < questions; i += 1) state = streak.applyAnswer(state, true).state;
  const claim = rules.claimVocabXu(fresh(), "l1-00", state.points);
  assert.ok(claim.xu >= rules.topicCost("l1-01"), `${state.points} points = ${claim.xu} xu >= ${rules.topicCost("l1-01")}`);
});

test("v37: l1-05 onward through Level 7 needs a package; xu cannot open it before buying", () => {
  pass = false;
  let progress = { ...fresh(), xu: 100_000 };
  for (const slug of ORDER.slice(0, 5)) {
    progress = openWithXu(progress, slug);
    progress = finish(progress, slug);
  }
  assert.equal(rules.courseOrder("l1-05"), 5);
  for (const slug of ["l1-05", "l1-06", "l1-08", "l2-01", "l3-01", "l4-01", "l5-01", "l6-01", "l7-01", "l7-24"]) {
    assert.equal(rules.isPaidTopic(slug), true, slug);
    assert.equal(rules.topicAccess(progress, slug).state, "need-pass", slug);
    assert.equal(rules.spendOnTopic(progress, slug).ok, false, `${slug} cannot be bought with xu`);
    assert.equal(rules.lessonUnlocked(progress, false, 1, slug), false, `${slug} direct URL gated`);
  }
  for (const level of [2, 3, 4, 5, 6, 7]) assert.equal(rules.levelAccess(progress, level).state, "need-pass", `level ${level}`);
  const nodes = course.courseNodes();
  assert.equal(course.visualState(nodes.find((node) => node.topic.slug === "l1-05")!, nodes, progress, false), "premium");
});

test("v37: with an active package, l1-05 onward continues unlocking sequentially with xu", () => {
  pass = false;
  let progress = { ...fresh(), xu: 100_000 };
  for (const slug of ORDER.slice(0, 5)) {
    progress = openWithXu(progress, slug);
    progress = finish(progress, slug);
  }
  pass = true;
  assert.equal(rules.topicAccess(progress, "l1-05").state, "need-xu");
  assert.equal(rules.topicAccess(progress, "l1-06").state, "need-previous");
  assert.equal(rules.spendOnTopic(progress, "l1-06").ok, false, "cannot skip");
  progress = openWithXu(progress, "l1-05");
  assert.equal(rules.topicAccess(progress, "l1-05").state, "open");
  // Buying does not open everything at once.
  assert.equal(rules.topicAccess(fresh(), "l1-05").state, "need-previous");
  pass = false;
});

test("v37: Luyện nói and Khám phá share the package lock", () => {
  assert.equal(speaking.speakingLocked({ entitlement: { premium: false, expiresAt: null } }), true);
  assert.equal(speaking.speakingLocked({ entitlement: { premium: true, expiresAt: null } }), false);
  const gate = readFileSync("src/components/speaking-gate.tsx", "utf8");
  assert.match(gate, /export function DiscoverGate/);
  // v38: the lock card + auto-opened package sheet became the half-screen Gói học panel (see v38-half-paywall-ad.test.ts).
  assert.match(gate, /reachPaywallV24\(false\)/);
  assert.match(gate, /data-half-package-panel/);
  assert.match(readFileSync("src/app/kham-pha/page.tsx", "utf8"), /<DiscoverGate>/);
  assert.match(readFileSync("src/app/noi/layout.tsx", "utf8"), /SpeakingGate/);
  const providers = readFileSync("src/components/providers.tsx", "utf8");
  // v38: locked tabs navigate into /noi/ and /kham-pha/ (no intercept) but keep the yellow lock badge.
  assert.equal((providers.match(/lockedTabClick\(/g) ?? []).length, 0, "tabs are no longer intercepted");
  assert.equal((providers.match(/data-tab-locked=\{isPackageTab\(tab\.href\) && speakLock \? "" : undefined\}/g) ?? []).length, 2, "mobile + desktop lock badges");
});

test("v37: Level 4 shows 1,200 words (cumulative), formatted per language; course data unchanged", () => {
  assert.equal(levelWords.levelDisplayWords(4), 1200);
  assert.equal(levelWords.displayLevelWords(4, "vi"), "1.200");
  assert.equal(levelWords.displayLevelWords(4, "en"), "1,200");
  assert.equal(levelWords.levelDisplayWords(3), 600);
  assert.equal(levelWords.levelDisplayWords(5), 2000);
  const stats = require("../data/course-stats") as typeof import("../data/course-stats");
  assert.equal(stats.WORD_COUNTS[4], 600);
});

test("v37: the two new Khám phá lock strings exist in all 19 translated languages", () => {
  const load = (files: string[]) => Object.assign({}, ...files.map((file) => JSON.parse(readFileSync(file, "utf8"))));
  const parts: Record<string, number> = { th: 5, ja: 4, ko: 4, id: 3, ms: 3, fil: 4, km: 5, lo: 5, es: 4, fr: 4, de: 3, pt: 3, it: 3, ru: 4, ar: 4, tr: 3, pl: 3, hi: 5 };
  const tables: Record<string, Record<string, string>> = { en: load([1, 2, 3, 4].map((n) => `src/i18n/en-parts/en-${n}.json`)) };
  for (const [loc, count] of Object.entries(parts)) tables[loc] = load(Array.from({ length: count }, (_, i) => `public/i18n/${loc}-${i + 1}.json`));
  for (const [loc, table] of Object.entries(tables)) {
    for (const key of ["Khám phá cần gói nâng cấp", "Mua gói nâng cấp 1 tháng, 12 tháng hoặc Trọn đời để mở Khám phá."]) {
      assert.ok(table[key] && table[key] !== key, `${loc}: ${key}`);
    }
  }
});
