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
function studyFree(count: number) {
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

test("1.3: the first 15 topics open with xu, topic 16 onward needs a learning package", () => {
  pass = false;
  assert.equal(rules.FREE_COURSE_TOPICS, 15);
  assert.equal(rules.courseOrder("l1-00"), 0);
  assert.equal(rules.courseOrder(ORDER[14]), 14);
  assert.equal(rules.isPaidTopic(ORDER[14]), false);
  assert.equal(rules.isPaidTopic(ORDER[15]), true);
  assert.equal(rules.isPaidTopic("l7-24"), true);
  const progress = studyFree(15);
  for (const slug of ORDER.slice(0, 15)) assert.equal(rules.topicAccess(progress, slug).state, "open", slug);
  // Topic 16: finished topic 15 and has plenty of xu, still needs a package. xu can't buy it.
  assert.equal(rules.topicAccess(progress, ORDER[15]).state, "need-pass");
  assert.equal(rules.spendOnTopic(progress, ORDER[15]).ok, false);
  assert.equal(rules.topicAccess(progress, "l2-01").state, "need-pass");
  assert.equal(rules.levelAccess(progress, 2).state, "need-pass");
  assert.equal(rules.spendOnLevel(progress, 2).ok, false);
  assert.equal(rules.courseTopicOpen(progress, ORDER[15]), false);
  assert.equal(rules.lessonUnlocked(progress, false, 1, ORDER[15]), false);
  // The map shows topic 16+ as a package lock (links to /mua-goi/).
  const nodes = course.courseNodes();
  const node16 = nodes.find((node) => node.topic.slug === ORDER[15])!;
  assert.equal(course.visualState(node16, nodes, progress, false), "premium");
  assert.equal(course.visualState(nodes.find((node) => node.topic.slug === "l3-05")!, nodes, progress, false), "premium");
  // Inside the free part, the old xu rule still applies.
  assert.equal(rules.topicAccess(fresh(), "l1-02").state, "need-previous");
});

test("1.3: an active package (1 tháng, 1 năm or Trọn đời) opens every topic and level, without xu", () => {
  pass = true;
  const progress = fresh();
  for (const slug of [ORDER[2], ORDER[15], "l2-01", "l4-10", "l7-24"]) assert.equal(rules.topicAccess(progress, slug).state, "open", slug);
  assert.equal(rules.levelOpen(progress, 7), true);
  assert.equal(rules.levelAccess(progress, 5).state, "open");
  assert.equal(learn.isTopicUnlocked({ free: false, group: "work", slug: "x" }, true, progress), true);
  const nodes = course.courseNodes();
  assert.equal(course.visualState(nodes.find((node) => node.topic.slug === "l5-03")!, nodes, progress, true), "current");
  pass = false;
});

test("1.3: when a 1 tháng package ends, topics studied during it close again (no free keep)", () => {
  pass = true;
  let progress = studyFree(15);
  progress = finish(progress, ORDER[15]);
  progress = finish(progress, ORDER[16]);
  pass = false;
  const migrated = rules.migrateUnlocks({ ...progress, passRuleV2: true, paidRuleV3: true });
  assert.equal(rules.topicAccess(migrated, ORDER[15]).state, "need-pass");
  assert.equal(rules.topicAccess(migrated, ORDER[16]).state, "need-pass");
  // A pre-1.3 device keeps what it already opened with xu.
  const legacy = rules.migrateUnlocks({ ...progress, passRuleV2: true, paidRuleV3: undefined });
  assert.equal(rules.topicAccess(legacy, ORDER[15]).state, "open");
  assert.equal(legacy.paidRuleV3, true);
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
