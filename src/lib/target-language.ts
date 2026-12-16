import type { Locale } from "@/i18n";

/** The language this app teaches. Other apps built from this template change only these two lines. */
export const TARGET_LANGUAGE = "zh";
export const TARGET_CODE = "ZH";

const LEARNER_CODE: Partial<Record<Locale, string>> = { vi: "VI", th: "TH", en: "EN" };

/** Label of the translate button: [target]/[learner language], e.g. ZH/VI, ZH/EN, ZH/TH. */
export function translatePairLabel(locale: Locale) {
  return `${TARGET_CODE}/${LEARNER_CODE[locale] ?? locale.toUpperCase()}`;
}
