import assert from "node:assert/strict";
import test from "node:test";
import { speakingLocked, packageActive } from "./speaking-lock";
import { createMemoryStore, ENTITLEMENT_KEY, entitlementFromTransactions, readEntitlement, EMPTY_ENTITLEMENT, MockPurchaseProvider } from "./purchase";
import { PACKAGES } from "./economy";

const DAY = 86_400_000;
const now = Date.parse("2026-12-12T00:00:00Z");
const id = (pack: "thang" | "nam" | "doi") => PACKAGES.find((item) => item.id === pack)!.storeId;

test("Build 15: package lengths are 30 days, 365 days and no end", () => {
  assert.deepEqual(PACKAGES.map((pack) => [pack.id, pack.days]), [["thang", 30], ["nam", 365], ["doi", null]]);
});

test("Build 15: Luyện nói is locked without a package and with an expired one", () => {
  assert.equal(speakingLocked({ entitlement: null, now }), true);
  assert.equal(speakingLocked({ entitlement: EMPTY_ENTITLEMENT, now }), true);
  assert.equal(speakingLocked({ entitlement: { premium: true, expiresAt: new Date(now - 1).toISOString() }, now }), true, "expired 1 ms ago");
  assert.equal(speakingLocked({ entitlement: { premium: true, expiresAt: new Date(now).toISOString() }, now }), true, "ends exactly now");
  const oldMonth = entitlementFromTransactions([{ productIdentifier: id("thang"), purchaseDate: new Date(now - 31 * DAY).toISOString() }], now);
  assert.equal(speakingLocked({ entitlement: oldMonth, now }), true, "1 tháng bought 31 days ago");
  const oldYear = entitlementFromTransactions([{ productIdentifier: id("nam"), purchaseDate: new Date(now - 366 * DAY).toISOString() }], now);
  assert.equal(speakingLocked({ entitlement: oldYear, now }), true, "12 tháng bought 366 days ago");
});

test("Build 15: Luyện nói opens with an active 1 tháng, 12 tháng or Trọn đời package", () => {
  const month = entitlementFromTransactions([{ productIdentifier: id("thang"), purchaseDate: new Date(now - 29 * DAY).toISOString() }], now);
  assert.equal(speakingLocked({ entitlement: month, now }), false);
  assert.equal(speakingLocked({ entitlement: month, now: now + 2 * DAY }), true, "locks again after day 30");
  const year = entitlementFromTransactions([{ productIdentifier: id("nam"), purchaseDate: new Date(now - 300 * DAY).toISOString() }], now);
  assert.equal(speakingLocked({ entitlement: year, now }), false);
  assert.equal(speakingLocked({ entitlement: year, now: now + 66 * DAY }), true, "locks again after day 365");
  const life = entitlementFromTransactions([{ productIdentifier: id("doi"), purchaseDate: "2020-01-01T00:00:00Z" }], now);
  assert.equal(life.expiresAt, null);
  assert.equal(speakingLocked({ entitlement: life, now: now + 3650 * DAY }), false, "Trọn đời never ends");
  assert.equal(speakingLocked({ entitlement: null, unlockAll: true }), false, "review build that opens everything");
  assert.equal(speakingLocked({ entitlement: null, pass: true }), false);
  assert.equal(packageActive({ premium: true, expiresAt: "not a date" }, now), false);
});

test("Build 15: the saved package re-locks (topics 20+ and Luyện nói) once expiresAt is in the past", async () => {
  const store = createMemoryStore();
  const provider = new MockPurchaseProvider(store);
  const month = await provider.purchase("thang");
  assert.equal(month.ok, true);
  assert.ok(month.entitlement.expiresAt);
  assert.ok(Math.abs(Date.parse(month.entitlement.expiresAt!) - Date.now() - 30 * DAY) < 5000, "1 tháng = 30 days");
  assert.equal(readEntitlement(store).premium, true);
  const year = await provider.purchase("nam");
  assert.ok(Math.abs(Date.parse(year.entitlement.expiresAt!) - Date.now() - 365 * DAY) < 5000, "12 tháng = 365 days");
  const life = await provider.purchase("doi");
  assert.equal(life.entitlement.expiresAt, null);
  store.set(ENTITLEMENT_KEY, JSON.stringify({ ...month.entitlement, expiresAt: new Date(Date.now() - 1000).toISOString() }));
  assert.deepEqual(readEntitlement(store), EMPTY_ENTITLEMENT, "expired package reads as none");
  assert.equal(speakingLocked({ entitlement: readEntitlement(store) }), true);
  store.set(ENTITLEMENT_KEY, JSON.stringify({ ...month.entitlement, expiresAt: new Date(Date.now() + 60_000).toISOString() }));
  assert.equal(readEntitlement(store).premium, true);
  assert.equal(speakingLocked({ entitlement: readEntitlement(store) }), false);
});
