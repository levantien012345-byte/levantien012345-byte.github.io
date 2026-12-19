import assert from "node:assert/strict";
import test from "node:test";
import { PROMO_MS, formatCountdown, promoActive, promoRemaining } from "./promo";

test("the new-user sale lasts two hours from the stored start", () => {
  const start = 1_000_000;
  assert.equal(promoActive(start, start + PROMO_MS - 1), true);
  assert.equal(promoActive(start, start + PROMO_MS), false);
  assert.equal(promoActive(null, start), false);
  assert.equal(promoRemaining(start, start + 65_000), PROMO_MS - 65_000);
  assert.equal(formatCountdown(3_661_000), "01:01:01");
});

import {
  DAY_MS,
  ON_MS,
  PERIOD_MS,
  PROMO5_PRICES,
  PACKAGE_PRICE_VND,
  DEFAULT_PACKAGE,
  discountedVnd,
  promoV24State,
  shouldStartPromoV24,
} from "./promo";

test("v24: promo is inactive before the learner reaches the paywall", () => {
  assert.deepEqual(promoV24State(null, 5_000_000, false), { started: false, active: false, remainingMs: 0 });
  assert.equal(shouldStartPromoV24(null, false), true);
});

test("v24: first paywall hit starts a 24-hour window; later hits do not restart it", () => {
  const start = 10_000_000;
  const justStarted = promoV24State(start, start, false);
  assert.equal(justStarted.active, true);
  assert.equal(justStarted.remainingMs, ON_MS);
  assert.equal(shouldStartPromoV24(start, false), false);
  assert.equal(shouldStartPromoV24(null, true), false);
});

test("v24: 1 day ON / 3 days OFF repeating cycle", () => {
  const start = 10_000_000;
  assert.equal(PERIOD_MS, 4 * DAY_MS);
  assert.equal(ON_MS, DAY_MS);
  // inside first 24 h
  assert.equal(promoV24State(start, start + DAY_MS - 1000, false).active, true);
  assert.equal(promoV24State(start, start + DAY_MS - 1000, false).remainingMs, 1000);
  // 3 days off
  assert.equal(promoV24State(start, start + DAY_MS, false).active, false);
  assert.equal(promoV24State(start, start + 2 * DAY_MS, false).active, false);
  assert.equal(promoV24State(start, start + 4 * DAY_MS - 1, false).active, false);
  // back on for day 5, off again after
  const again = promoV24State(start, start + 4 * DAY_MS, false);
  assert.equal(again.active, true);
  assert.equal(again.remainingMs, DAY_MS);
  assert.equal(promoV24State(start, start + 5 * DAY_MS + 3 * 60 * 60 * 1000, false).active, false);
  // third cycle
  assert.equal(promoV24State(start, start + 8 * DAY_MS + 1000, false).active, true);
  assert.equal(formatCountdown(promoV24State(start, start + 106_000, false).remainingMs), "23:58:14");
});

test("v24: exact -5% prices and Trọn đời is the default", () => {
  assert.equal(discountedVnd(PACKAGE_PRICE_VND.thang), 142_500);
  assert.deepEqual(PROMO5_PRICES.thang, { regular: "150.000đ", sale: "142.500đ" });
  assert.deepEqual(PROMO5_PRICES.nam, { regular: "500.000đ", sale: "475.000đ" });
  assert.deepEqual(PROMO5_PRICES.doi, { regular: "2.000.000đ", sale: "1.900.000đ" });
  assert.equal(DEFAULT_PACKAGE, "doi");
});

test("v24: owning a paid package turns the promo off permanently", () => {
  const start = 10_000_000;
  assert.equal(promoV24State(start, start + 1000, true).active, false);
  assert.equal(promoV24State(start, start + 4 * DAY_MS + 1000, true).active, false);
  assert.equal(promoV24State(null, start, true).active, false);
});
