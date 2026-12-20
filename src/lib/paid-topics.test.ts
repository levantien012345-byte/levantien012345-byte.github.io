import assert from "node:assert/strict";
import test from "node:test";

process.env.NEXT_PUBLIC_UNLOCK_MODE = "xu";

/* eslint-disable @typescript-eslint/no-require-imports */
// These tests cover the normal rules: the Build 12 review switch is off here (see review-unlock.test.ts).
require("./review-unlock").setReviewUnlock(false);
const rules = require("./unlock-xu") as typeof import("./unlock-xu");
const learn = require("./learn") as typeof import("./learn");
const course = require("./course") as typeof import("./course");
const purchase = require("./purchase") as typeof import("./purchase");
const economy = require("./economy") as typeof import("./economy");
const index = require("../data/course-index.json") as { levels: { level: number; lessons: { id: string }[] }[] };

const ORDER = index.levels.flatMap((level) => level.lessons.map((lesson) => lesson.id));
let pass = false;
rules.setLearningPassCheck(() => pass);

const fresh = () => learn.emptyProgress();
const finish = (progress: ReturnType<typeof fresh>, slug: string) => learn.passTopic(progress, "2026-12-11", slug).state;

/** Studies the first `count` topics the xu way: pass the one before, pay, open. */
function studySequential(count: number) {
  let progress = { ...fresh(), xu: 100_000 };
  for (const slug of ORDER.slice(0, count)) {
    if (rules.topicAccess(progress, slug).state !== "open") {
      const paid = rules.spendOnTopic(progress, slug);
      assert.ok(paid.ok, `${slug}: ${paid.ok ? "" : paid.message}`);
      if (paid.ok) progress = paid.progress;
    }
    progress = finish(progress, slug);
  }
  return progress;
}

test("v37: non-subscriber can unlock l1-01..l1-04 with xu, blocked at l1-05", () => {
  pass = false;
  assert.equal(rules.FREE_COURSE_TOPICS, 5);
  assert.deepEqual(rules.FREE_TOPIC_IDS, ["l1-00"]);
  assert.equal(rules.topicAccess(fresh(), "l1-00").state, "open");
  assert.equal(rules.topicAccess(fresh(), "l1-01").state, "need-previous");
  assert.equal(rules.topicCost("l1-01"), 6);
  assert.ok(rules.topicCost("l1-02") > 0, "topic 3 costs xu");
  assert.equal(rules.courseOrder("l1-00"), 0);
  assert.equal(rules.courseOrder("l1-07"), 7);
  assert.equal(rules.courseOrder("l1-08"), 8);
  assert.equal(ORDER[7], "l1-07");
  assert.equal(ORDER[8], "l1-08");
  for (const slug of ORDER.slice(0, 5)) assert.equal(rules.isPaidTopic(slug), false, slug);
  assert.equal(rules.isPaidTopic("l1-05"), true);
  assert.equal(rules.isPaidTopic("l1-08"), true);
  assert.equal(rules.isPaidTopic("l7-24"), true);

  const progress = studySequential(5);
  for (const slug of ORDER.slice(0, 5)) assert.equal(rules.topicAccess(progress, slug).state, "open", slug);

  // l1-05: finished l1-04 and has plenty of xu, still needs a package. xu can't buy it.
  assert.equal(rules.topicAccess(progress, "l1-05").state, "need-pass");
  assert.equal(rules.spendOnTopic(progress, "l1-05").ok, false);
  assert.equal(rules.topicAccess(progress, "l1-08").state, "need-pass");
  assert.equal(rules.topicAccess(progress, "l2-01").state, "need-pass");
  assert.equal(rules.levelAccess(progress, 2).state, "need-pass");
  assert.equal(rules.spendOnLevel(progress, 2).ok, false);
  assert.equal(rules.courseTopicOpen(progress, "l1-05"), false);
  assert.equal(rules.lessonUnlocked(progress, false, 1, "l1-05"), false);

  // The map shows l1-05+ as a package lock.
  const nodes = course.courseNodes();
  const node8 = nodes.find((node) => node.topic.slug === "l1-05")!;
  assert.equal(course.visualState(node8, nodes, progress, false), "premium");
  assert.equal(course.visualState(nodes.find((node) => node.topic.slug === "l3-05")!, nodes, progress, false), "premium");

  // Inside the free part, the sequential xu rule applies.
  assert.equal(rules.topicAccess(fresh(), "l1-01").state, "need-previous");
});

test("v37: active package grants eligibility from l1-05 but CANNOT skip; must unlock sequentially with xu", () => {
  pass = true;
  const start = fresh();
  // Active pass does NOT open l1-01, l1-05, l1-10, or Level 2 automatically!
  assert.equal(rules.topicAccess(start, "l1-01").state, "need-previous");
  assert.equal(rules.topicAccess(start, "l1-02").state, "need-previous");
  assert.equal(rules.topicAccess(start, "l1-08").state, "need-previous");
  assert.equal(rules.topicAccess(start, "l1-10").state, "need-previous");
  assert.equal(rules.levelOpen(start, 2), false);
  assert.equal(rules.levelAccess(start, 2).state, "need-previous-level");
  assert.equal(rules.topicAccess(start, "l2-01").state, "need-level");
  assert.equal(rules.lessonUnlocked(start, true, 1, "l1-10"), false);

  // Visual state on the map does NOT mark locked ahead topics as current for subscribers.
  const nodes = course.courseNodes();
  assert.equal(course.visualState(nodes.find((node) => node.topic.slug === "l1-10")!, nodes, start, true), "locked");
  assert.equal(course.visualState(nodes.find((node) => node.topic.slug === "l5-03")!, nodes, start, true), "locked");

  // After finishing l1-00..l1-04 with xu, subscriber can open l1-05 with xu, then l1-06, etc.
  let progress = studySequential(5);
  assert.equal(rules.topicAccess(progress, "l1-05").state, "need-xu");
  assert.equal(rules.topicAccess(progress, "l1-06").state, "need-previous");
  assert.equal(rules.spendOnTopic(progress, "l1-06").ok, false, "cannot skip l1-05");
  assert.equal(rules.spendOnTopic(progress, "l1-09").ok, false, "cannot skip l1-05");
  const open8 = rules.spendOnTopic(progress, "l1-05");
  assert.ok(open8.ok);
  if (open8.ok) progress = open8.progress;
  assert.equal(rules.topicAccess(progress, "l1-05").state, "open");
  assert.equal(rules.topicAccess(progress, "l1-06").state, "need-previous", "must finish l1-05 before opening l1-06");
  for (const slug of ["l1-05", "l1-06", "l1-07", "l1-08"]) {
    if (rules.topicAccess(progress, slug).state !== "open") { const r = rules.spendOnTopic(progress, slug); assert.ok(r.ok); if (r.ok) progress = r.progress; }
    progress = finish(progress, slug);
  }
  progress = { ...progress, xu: Math.max(progress.xu, 100) };
  assert.equal(rules.topicAccess(progress, "l1-09").state, "need-xu");
  pass = false;
});

test("v37: when package expires, l1-05+ lock again immediately; renewing restores previously unlocked topics without re-paying", () => {
  pass = true;
  let progress = studySequential(10); // unlocked & passed l1-00..l1-09 while subscribed
  assert.equal(rules.topicAccess(progress, "l1-08").state, "open");
  assert.equal(rules.topicAccess(progress, "l1-09").state, "open");

  // Package expires!
  pass = false;
  assert.equal(rules.topicAccess(progress, "l1-04").state, "open", "l1-04 stays open without package");
  assert.equal(rules.topicAccess(progress, "l1-05").state, "need-pass", "l1-05 locks again when package expires");
  assert.equal(rules.topicAccess(progress, "l1-07").state, "need-pass", "l1-07 locks again when package expires");
  assert.equal(rules.topicAccess(progress, "l1-08").state, "need-pass", "l1-08 locks again when package expires");
  assert.equal(rules.topicAccess(progress, "l1-09").state, "need-pass", "l1-09 locks again when package expires");
  assert.equal(rules.lessonUnlocked(progress, false, 1, "l1-08"), false);
  // Progress & unlock history are preserved in storage!
  assert.equal(progress.topicsUnlocked?.["l1-08"], true);
  assert.equal(progress.topicsUnlocked?.["l1-09"], true);
  assert.equal(rules.topicPassed(progress, "l1-08"), true);

  // Renew package -> previously unlocked topics are immediately open again without paying xu!
  pass = true;
  const zeroXu = { ...progress, xu: 0 };
  assert.equal(rules.topicAccess(zeroXu, "l1-08").state, "open");
  assert.equal(rules.topicAccess(zeroXu, "l1-09").state, "open");
  assert.equal(rules.topicAccess(zeroXu, "l1-10").state, "need-xu", "next unopened topic still needs xu");
  pass = false;
});

test("1.3: learning packages from App Store transactions", () => {
  const ids = Object.fromEntries(economy.PACKAGES.map((pack) => [pack.id, pack.storeId]));
  assert.deepEqual(ids, {
    thang: "com.levantien.chinesesayhi.goi1thang",
    nam: "com.levantien.chinesesayhi.goi1nam",
    doi: "com.levantien.chinesesayhi.goitrondoi",
  });
  const now = Date.parse("2026-12-11T00:00:00Z");
  const day = 86_400_000;
  assert.equal(purchase.entitlementFromTransactions([], now).premium, false);
  assert.equal(purchase.entitlementFromTransactions([{ productIdentifier: "com.levantien.chinesesayhi.flower", purchaseDate: "2026-12-10T00:00:00Z" }], now).premium, false, "consumables are not packages");
  const month = purchase.entitlementFromTransactions([{ productIdentifier: ids.thang, purchaseDate: "2026-12-01T00:00:00Z" }], now);
  assert.equal(month.premium, true);
  assert.equal(month.productId, "thang");
  assert.equal(month.expiresAt, new Date(Date.parse("2026-12-01T00:00:00Z") + 30 * day).toISOString());
  assert.equal(purchase.entitlementFromTransactions([{ productIdentifier: ids.thang, purchaseDate: "2026-10-01T00:00:00Z" }], now).premium, false, "1 tháng ended");
  // Buying 1 tháng again while active adds 30 days after the first one ends.
  const twice = purchase.entitlementFromTransactions([
    { productIdentifier: ids.thang, purchaseDate: "2026-12-01T00:00:00Z" },
    { productIdentifier: ids.thang, purchaseDate: "2026-12-10T00:00:00Z" },
  ], now);
  assert.equal(twice.expiresAt, new Date(Date.parse("2026-12-01T00:00:00Z") + 60 * day).toISOString());
  const year = purchase.entitlementFromTransactions([{ productIdentifier: ids.nam, purchaseDate: "2026-06-01T00:00:00Z" }], now);
  assert.equal(year.premium, true);
  assert.equal(year.expiresAt, new Date(Date.parse("2026-06-01T00:00:00Z") + 365 * day).toISOString());
  const life = purchase.entitlementFromTransactions([{ productIdentifier: ids.doi, purchaseDate: "2020-01-01T00:00:00Z" }, { productIdentifier: ids.thang, purchaseDate: "2026-12-01T00:00:00Z" }], now);
  assert.deepEqual([life.premium, life.productId, life.expiresAt], [true, "doi", null]);
  assert.equal(purchase.entitlementFromTransactions([{ productIdentifier: ids.doi, purchaseDate: "2026-01-01T00:00:00Z", revocationDate: "2026-01-02T00:00:00Z" }], now).premium, false, "refunded");
});

test("1.3: the saved entitlement drives the room-owner perks and the paid topics", () => {
  const store = purchase.createMemoryStore();
  const entitlement = purchase.entitlementFromTransactions([{ productIdentifier: "com.levantien.chinesesayhi.goi1nam", purchaseDate: new Date().toISOString() }]);
  store.set(purchase.ENTITLEMENT_KEY, JSON.stringify(entitlement));
  const read = purchase.readEntitlement(store);
  assert.equal(read.premium, true);
  assert.equal(read.source, "app-store");
  store.set(purchase.ENTITLEMENT_KEY, JSON.stringify({ ...entitlement, expiresAt: "2020-01-01T00:00:00Z" }));
  assert.equal(purchase.readEntitlement(store).premium, false, "expired package reads as none");
});
