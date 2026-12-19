import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { BEGINNER_INTRO_KEYS, BEGINNER_INTRO_TEXT } from "./beginner-intro-text";

// v30: the 3-step Beginner Foundation Intro is translated in all 20 UI languages with no Vietnamese leakage,
// and every hanzi / pinyin / user-name span in it is protected from the DOM translation fallback.

const LANGS = ["en", "th", "ja", "ko", "id", "ms", "fil", "km", "lo", "es", "fr", "de", "pt", "it", "ru", "ar", "tr", "pl", "hi"];
const TABLE_LANGS = LANGS.filter((l) => l !== "en");

function table(locale: string) {
  if (locale === "en") return JSON.parse(readFileSync("src/i18n/en.json", "utf8")) as Record<string, string>;
  const merged: Record<string, string> = {};
  for (const n of readdirSync("public/i18n").filter((f) => new RegExp(`^${locale}-\\d+\\.json$`).test(f))) {
    Object.assign(merged, JSON.parse(readFileSync(join("public/i18n", n), "utf8")));
  }
  return merged;
}

const placeholders = (s: string) => (s.match(/\{[a-zA-Z0-9_]+\}/g) ?? []).sort();
const VI_STRICT = /[ăđơưĂĐƠƯảạẳẵặẩẫậẻẽẹểễệỉĩịỏọổỗộởỡợủũụửữựỷỹỵẢẠẲẴẶẨẪẬẺẼẸỂỄỆỈĨỊỎỌỔỖỘỞỠỢỦŨỤỬỮỰỶỸỴ]/;
const VI_WORDS = /\b(bạn|tôi|nghe|thanh điệu|phụ âm|hướng dẫn|tên là|xin chào|ghép câu|bỏ qua|tiếp theo|quay lại)\b/i;

const intro = readFileSync("src/components/beginner-intro.tsx", "utf8");

function introStrings() {
  const keys = new Set<string>();
  for (const m of intro.matchAll(/text\(\s*"([^"]+)"/g)) keys.add(m[1]);
  for (const m of intro.matchAll(/(?:meaning|label): "([^"]+)"/g)) keys.add(m[1]);
  for (const m of intro.matchAll(/\? "([^"]+)" : "([^"]+)"/g)) {
    keys.add(m[1]);
    keys.add(m[2]);
  }
  for (const m of intro.matchAll(/const STEP_TITLES = \[([^\]]+)\]/g)) for (const q of m[1].matchAll(/"([^"]+)"/g)) keys.add(q[1]);
  keys.add("Xem lại hướng dẫn nền tảng");
  return [...keys].filter((k) => /\p{Script=Latin}/u.test(k) && !/[\u3400-\u9fff]/.test(k) && !/^(bg-|border-|gold$|outline$|cheer$|happy$|scale-|rounded-|opacity-|[01]?$)/.test(k) && !k.includes("bg-[") && !k.includes("px-") && !k.includes(", "));
}

test("v30: every intro string is in the intro table and translated in all 19 non-Vietnamese languages", () => {
  const used = introStrings();
  assert.ok(used.length >= 30, `only ${used.length} intro strings found`);
  for (const key of used) assert.ok(BEGINNER_INTRO_KEYS.includes(key), `intro table missing "${key}"`);
  for (const key of BEGINNER_INTRO_KEYS) {
    for (const locale of LANGS) {
      const value = BEGINNER_INTRO_TEXT[key][locale as "en"];
      assert.ok(typeof value === "string" && value.trim(), `${locale}: missing "${key}"`);
      assert.ok(!VI_STRICT.test(value), `${locale}: "${key}" -> "${value}" has Vietnamese letters`);
      if (locale !== "en") assert.ok(!VI_WORDS.test(value), `${locale}: "${key}" -> "${value}" has Vietnamese words`);
      assert.notEqual(value.trim(), key, `${locale}: "${key}" is still Vietnamese`);
      assert.deepEqual(placeholders(value), placeholders(key), `${locale}: placeholders differ for "${key}"`);
    }
  }
});

test("v30: new intro keys are in the shared tables (en + 15 table languages), cleanly translated", () => {
  const en = table("en");
  for (const locale of ["en", ...TABLE_LANGS]) {
    const rows = table(locale);
    for (const key of BEGINNER_INTRO_KEYS) {
      const value = rows[key];
      assert.ok(typeof value === "string" && value.trim(), `${locale}: shared table missing "${key}"`);
      assert.ok(!VI_STRICT.test(value), `${locale}: "${key}" -> "${value}" has Vietnamese letters`);
      assert.deepEqual(placeholders(value), placeholders(key), `${locale}: placeholders differ for "${key}"`);
    }
  }
  assert.ok(Object.keys(en).length > 23000);
});

test("v30: en.json and src/i18n/en-parts stay in sync", () => {
  const parts: Record<string, string> = {};
  for (const f of readdirSync("src/i18n/en-parts").filter((n) => n.endsWith(".json"))) {
    Object.assign(parts, JSON.parse(readFileSync(join("src/i18n/en-parts", f), "utf8")));
  }
  assert.deepEqual(parts, table("en"));
});

test("v30: hanzi, pinyin and the learner's name in the intro are protected with data-no-translate", () => {
  // The Zh helper marks every Chinese span.
  assert.match(intro, /function Zh\([^)]*\)[\s\S]*?lang="zh-Hans" translate="no" data-no-translate/);
  // Every literal hanzi in JSX text is rendered through <Zh>.
  const hanziLiterals = [...intro.matchAll(/<(\w+)[^>]*>\s*[\u3400-\u9fff，]+\s*<\/\1>/g)].filter((m) => m[1] !== "Zh" && (m[1] !== "span" || !m[0].includes("data-no-translate"))).map((m) => m[0]);
  assert.deepEqual(hanziLiterals, [], `hanzi rendered outside <Zh>: ${hanziLiterals.join(" ")}`);
  // Pinyin literals rendered as JSX text must sit inside <Zh>…</Zh>.
  for (const py of ["nǐ", "hǎo", "mā", "má", "mǎ", "mà"]) {
    const bare = new RegExp(`(?<!\\{)\\b${py}\\b(?![^<]*</Zh>)`);
    for (const line of intro.split("\n")) {
      if (line.includes(`>${py}<`)) assert.ok(!bare.test(line) || line.includes("<Zh"), `pinyin ${py} unprotected: ${line}`);
    }
  }
  // Pinyin/hanzi fields rendered as text (>{item.pinyin}<) must sit inside <Zh>…</Zh>.
  const fieldUses = [...intro.matchAll(/>\s*\{(item|block)\.(pinyin|initial|final|hanzi)\}\s*</g)];
  assert.ok(fieldUses.length >= 6, `expected pinyin/hanzi fields, found ${fieldUses.length}`);
  for (const m of fieldUses) {
    const before = intro.slice(0, m.index);
    assert.ok(before.lastIndexOf("<Zh") > before.lastIndexOf("</Zh>"), `pinyin/hanzi field outside <Zh>: ${m[0]}`);
  }
  // The learner's own name is always marked.
  const nameSpans = [...intro.matchAll(/\{name\}/g)];
  assert.ok(nameSpans.length >= 3);
  for (const m of nameSpans) {
    const before = intro.slice(Math.max(0, (m.index ?? 0) - 200), m.index);
    assert.ok(before.lastIndexOf("data-no-translate") > before.lastIndexOf("</span>"), "user name span missing data-no-translate");
  }
});

test("v30: intro flow — new users see it after ProfileSetup, existing users only from Profile", () => {
  const onboarding = readFileSync("src/components/onboarding.tsx", "utf8");
  const providers = readFileSync("src/components/providers.tsx", "utf8");
  const profile = readFileSync("src/components/profile-screen.tsx", "utf8");
  const state = readFileSync("src/lib/beginner-intro.ts", "utf8");
  assert.ok(onboarding.includes("markBeginnerIntroPending()"), "ProfileSetup must mark the intro pending");
  assert.ok(providers.includes('introState === "pending" || introReview'), "intro shows only when pending or reopened");
  assert.ok(profile.includes("openBeginnerIntro"), "Profile must offer reopening the intro");
  assert.ok(state.includes("tieulong.beginner-intro.v1"));
  assert.ok(intro.includes("data-intro-skip") && intro.includes("data-intro-back") && intro.includes("data-intro-next") && intro.includes("data-intro-start"));
  assert.ok(intro.includes('userName.trim() || "An"'), "falls back to An");
  assert.ok(intro.includes("playIntroSequence"), "uses the intro audio player (v31 recorded clips)");
});
