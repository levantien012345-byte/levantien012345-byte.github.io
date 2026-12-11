"use client";

import { useEffect, useSyncExternalStore } from "react";
import { DEFAULT_LOCALE, englishReady, loadEnglish, translate, translateName, type Gloss, type Locale, type Vars } from "./index";

const KEY = "tieulong.locale.v1";
const EVENT = "tieulong-locale";

let cache: { raw: string | null; value: Locale | null } = { raw: null, value: null };

/** The saved language, read straight from storage (null if none saved or storage unavailable). */
export function readLocaleChoice(): Locale | null {
  try {
    return readChoice();
  } catch {
    return null;
  }
}

function readChoice(): Locale | null {
  const raw = localStorage.getItem(KEY);
  if (cache.raw === raw) return cache.value;
  const value = raw === "vi" || raw === "th" || raw === "en" ? raw : null;
  cache = { raw, value };
  return value;
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) listener();
  };
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Device language: Vietnamese and Thai keep their own catalog, everything else gets English. */
export function detectLocale(languages: readonly string[] = typeof navigator === "undefined" ? [] : navigator.languages?.length ? navigator.languages : [navigator.language]): Locale {
  for (const tag of languages) {
    const base = (tag || "").toLowerCase().split(/[-_]/)[0];
    if (base === "vi") return "vi";
    if (base === "th") return "th";
    if (base) return "en";
  }
  return "en";
}

export function useLocaleChoice() {
  return useSyncExternalStore(subscribe, readChoice, () => null);
}

export function useLocale(): Locale {
  return useLocaleChoice() ?? DEFAULT_LOCALE;
}

/** False while the English table is still loading. Starts the load when English is chosen. */
export function useLocaleReady() {
  const locale = useLocaleChoice();
  const ready = useSyncExternalStore(subscribe, englishReady, () => false);
  useEffect(() => {
    if (locale === "en" && !englishReady()) {
      void loadEnglish().then(() => {
        cache = { raw: null, value: null };
        window.dispatchEvent(new Event(EVENT));
      });
    }
  }, [locale]);
  return locale !== "en" || ready;
}

export function setLocale(locale: Locale) {
  localStorage.setItem(KEY, locale);
  cache = { raw: null, value: null };
  document.documentElement.lang = locale;
  window.dispatchEvent(new Event(EVENT));
}

export function useText() {
  const locale = useLocale();
  useSyncExternalStore(subscribe, englishReady, () => false);
  return (value: string | Gloss | null | undefined, vars?: Vars) => translate(locale, value, vars);
}

/** Names of people and characters: kept as they are, except the animal-named chat partners in English. */
export function useNameText() {
  const locale = useLocale();
  return (name: string) => translateName(locale, name);
}
