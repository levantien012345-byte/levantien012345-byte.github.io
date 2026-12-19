import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import { SYSTEM_AVATARS, systemAvatar } from "./system-avatars";
import { COUNTRY_BY_LANGUAGE, countryForLanguage, flagEmoji } from "./countries";
import { LOCALES } from "../i18n";

test("v19: four picture avatars, small square WebP files in public/", () => {
  assert.deepEqual(SYSTEM_AVATARS.map((item) => item.id), ["robot-cat", "sparkle-kitten", "rain-kitten", "baby-bird"]);
  for (const item of SYSTEM_AVATARS) {
    const file = "public" + item.src;
    assert.ok(existsSync(file), file);
    assert.ok(statSync(file).size <= 25_000, file + " too big");
    const bytes = readFileSync(file);
    assert.equal(bytes.subarray(0, 4).toString(), "RIFF");
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
  }
});

test("v19: old emoji avatar ids map to the new pictures", () => {
  assert.equal(systemAvatar("long").id, "robot-cat");
  assert.equal(systemAvatar("lan").id, "sparkle-kitten");
  assert.equal(systemAvatar("sen").id, "rain-kitten");
  assert.equal(systemAvatar("den").id, "baby-bird");
  for (const item of SYSTEM_AVATARS) assert.equal(systemAvatar(item.id).id, item.id);
  assert.equal(systemAvatar("").id, "robot-cat");
  assert.equal(systemAvatar(undefined).id, "robot-cat");
  assert.equal(systemAvatar("??").id, "robot-cat");
});

test("v19: the flag follows the interface language for all 20 languages", () => {
  const expected: Record<string, string> = { vi: "VN", en: "US", es: "ES", pt: "BR", ar: "SA", fr: "FR", de: "DE", it: "IT", ru: "RU", ja: "JP", ko: "KR", th: "TH", id: "ID", ms: "MY", fil: "PH", km: "KH", lo: "LA", hi: "IN", tr: "TR", pl: "PL", nl: "NL" };
  for (const locale of LOCALES) {
    assert.equal(countryForLanguage(locale), expected[locale], locale);
    assert.ok(COUNTRY_BY_LANGUAGE[locale]);
  }
  assert.equal(countryForLanguage("pt-BR"), "BR");
  assert.equal(flagEmoji(countryForLanguage("ja")), "🇯🇵");
});

test("v19: no country picker and no reminder step in onboarding; reminders only in the Cá nhân corner card", () => {
  const onboarding = readFileSync("src/components/onboarding.tsx", "utf8");
  assert.ok(!onboarding.includes("country-search"));
  assert.ok(!onboarding.includes("ReminderPrompt"));
  assert.ok(onboarding.includes("Tên của bạn"));
  const providers = readFileSync("src/components/providers.tsx", "utf8");
  assert.ok(!providers.includes("\"reminder\""));
  const profile = readFileSync("src/components/profile-screen.tsx", "utf8");
  assert.ok(!profile.includes("countryOptions"));
  assert.ok(profile.includes("<ReminderCorner />"));
});
