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
