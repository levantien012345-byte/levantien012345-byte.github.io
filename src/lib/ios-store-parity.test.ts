import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const read = (file: string) => readFileSync(file, "utf8");

test("iOS 2.0: App Store builds never show the -5% promo, so package prices match the StoreKit sheet", () => {
  const hook = read("src/lib/use-promo-v24.ts");
  assert.match(hook, /import \{ REAL_STORE \} from "@\/lib\/purchase";/);
  assert.match(hook, /export const STORE_PROMO_ALLOWED = !REAL_STORE;/);
  assert.match(hook, /const state = STORE_PROMO_ALLOWED \? promoV24State\(startedAt, now, paid\) : \{ started: false, active: false, remainingMs: 0 \};/);
  // Every -5% surface reads the promo through this hook.
  for (const file of ["src/components/package-sheet.tsx", "src/components/speaking-gate.tsx", "src/components/profile-package-card.tsx", "src/components/pass-offer.tsx"]) {
    assert.match(read(file), /usePromoV24\(/, file);
  }
  const sheet = read("src/components/package-sheet.tsx");
  assert.match(sheet, /if \(!sale \|\| REAL_STORE\) return \{ regular, sale: regular \};/);
  // The regular label is the StoreKit priceString when the App Store answered, else the base price.
  assert.match(read("src/lib/use-store-prices.ts"), /storePrice\(key as IapKey\)/);
  assert.match(read("src/lib/store-prices.ts"), /return store \|\| localPrice\(key, currency\);/);
  assert.match(read("src/lib/live/store.ts"), /if \(key && product\.priceString\) prices\[key\] = product\.priceString;/);
});

test("iOS 2.0: REAL_STORE is on only when NEXT_PUBLIC_PURCHASE_PROVIDER=app-store", () => {
  const run = (provider: string | undefined) => {
    const env = { ...process.env } as Record<string, string | undefined>;
    if (provider === undefined) delete env.NEXT_PUBLIC_PURCHASE_PROVIDER;
    else env.NEXT_PUBLIC_PURCHASE_PROVIDER = provider;
    const res = spawnSync(process.execPath, ["--import", "tsx", "-e", "import('./src/lib/purchase.ts').then((m) => console.log(JSON.stringify([m.REAL_STORE, m.MOCK_PURCHASES])))"], { env: env as NodeJS.ProcessEnv, encoding: "utf8" });
    assert.equal(res.status, 0, res.stderr);
    return JSON.parse(res.stdout.trim().split("\n").pop()!) as [boolean, boolean];
  };
  assert.deepEqual(run("app-store"), [true, false]);
  assert.deepEqual(run(undefined), [false, true]);
});

test("iOS 2.0: store-ios workflow bundles the intro and v2 course audio and plays v2 media from the app", () => {
  const wf = read(".github/workflows/store-ios.yml");
  assert.match(wf, /NEXT_PUBLIC_V2_LOCAL_MEDIA: "1"/);
  assert.match(wf, /NEXT_PUBLIC_PURCHASE_PROVIDER: app-store/);
  assert.match(wf, /NEXT_PUBLIC_UNLOCK_MODE: xu/);
  assert.doesNotMatch(wf, /NEXT_PUBLIC_UNLOCK_ALL/);
  assert.match(wf, /node scripts\/bundle-ios-audio\.mjs/);
  assert.doesNotMatch(wf, /rm -rf out\/audio/);
  const script = read("scripts/bundle-ios-audio.mjs");
  assert.match(script, /ids\.length !== 1005/);
  assert.match(script, /top !== 1005 \|\| slow !== 1005 \|\| intro !== 49/);
});
