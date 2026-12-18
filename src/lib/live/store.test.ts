import assert from "node:assert/strict";
import test from "node:test";
import { confirmSimulatedPurchase, purchasesAvailable, simulatedCheckoutAvailable } from "./store";

test("mock checkout: web preview offers the simulated payment sheet, native app does not", async () => {
  const g = globalThis as { window?: unknown };
  const hadWindow = "window" in g;
  const oldWindow = g.window;
  try {
    g.window = {};
    assert.equal(simulatedCheckoutAvailable(), true, "web preview");
    assert.equal(purchasesAvailable(), false, "no real store on the web");
    const result = await confirmSimulatedPurchase("flower");
    assert.equal(result.ok, true);
    if (result.ok) assert.match(result.transactionId, /^sim-/);

    g.window = { Capacitor: { isNativePlatform: () => true } };
    assert.equal(simulatedCheckoutAvailable(), false, "installed app keeps real Apple IAP");
    assert.deepEqual(await confirmSimulatedPurchase("extend"), { ok: false, reason: "unavailable" });
  } finally {
    if (hadWindow) g.window = oldWindow;
    else delete g.window;
  }
});
