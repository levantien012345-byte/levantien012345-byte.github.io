import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { LEVEL_THEMES } from "./home-themes";

const read = (file: string) => readFileSync(file, "utf8");

test("v47: All 7 levels (L1–L7) have distinct rich themes, pillText accents, and unique SVG scenic backdrops", () => {
  const bgs = new Set<string>();
  const solids = new Set<string>();
  const pills = new Set<string>();
  const dots = new Set<string>();
  for (let lv = 1; lv <= 7; lv++) {
    const t = LEVEL_THEMES[lv];
    assert.ok(t, "Missing theme for L" + lv);
    assert.ok(t.horizonGlow, "Missing horizonGlow for L" + lv);
    assert.ok(t.pillText.startsWith("#"), "Missing hex pillText for L" + lv);
    bgs.add(t.bg);
    solids.add(t.solid);
    pills.add(t.pillText);
    dots.add(t.dot);
  }
  assert.equal(bgs.size, 7);
  assert.equal(solids.size, 7);
  assert.equal(pills.size, 7);
  assert.equal(dots.size, 7);

  const backdrop = read("src/components/home-level-backdrop.tsx");
  for (let lv = 1; lv <= 7; lv++) {
    assert.ok(backdrop.includes(`data-level-scenery="${lv}"`), "Missing scenic SVG layer for L" + lv);
  }
});

test("v47: Home 3D S-curve keeps split levels, dramatic near/far depth scaling, and single-node focused white Mở pill", () => {
  const home = read("src/components/home-screen.tsx");
  assert.ok(home.includes("HomeLevelBackdrop"), "Must render per-level scenic backdrop");
  assert.ok(home.includes("nodesInLevel(mapLevel)"), "Must keep L1–L7 strictly split");
  assert.ok(!home.includes("onScroll"), "Must NOT use React onScroll");
  assert.ok(home.includes("data-focused="), "Must track focused node via data-focused");
  assert.ok(home.includes("data-open-pill"), "Must render white pill Mở button controlled by focal zone");
  assert.ok(home.includes("const FAR = 0.38;"), "Far nodes must shrink to ~38%");
  assert.ok(home.includes("const NEAR = 1.06;"), "Focused nodes must zoom to 100%+ centerpiece");

  const css = read("src/app/globals.css");
  assert.ok(css.includes('[data-depth-node][data-focused="true"] [data-open-pill]'), "CSS must reveal Mở pill only on focused node");
});
