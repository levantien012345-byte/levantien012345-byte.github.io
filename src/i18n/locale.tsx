"use client";

import { useEffect, useSyncExternalStore } from "react";
import { DEFAULT_LOCALE, isLocale, loadLocale, RTL_LOCALES, tableReady, translate, translateName, type Gloss, type Locale, type Vars } from "./index";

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
  const value = isLocale(raw) ? raw : null;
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

/** Device language: the 20 app languages keep their own catalog, everything else gets English. */
export function detectLocale(languages: readonly string[] = typeof navigator === "undefined" ? [] : navigator.languages?.length ? navigator.languages : [navigator.language]): Locale {
  for (const tag of languages) {
    const base = (tag || "").toLowerCase().split(/[-_]/)[0];
    if (base === "tl") return "fil";
    if (base === "in") return "id";
    if (isLocale(base)) return base;
    if (base) return "en";
  }
  return "en";
}

/** Sets lang and the text direction (Arabic reads right to left). */
export function applyDocumentLocale(locale: Locale) {
  document.documentElement.lang = locale;
  document.documentElement.dir = RTL_LOCALES.has(locale) ? "rtl" : "ltr";
}

export function useLocaleChoice() {
  return useSyncExternalStore(subscribe, readChoice, () => null);
}

export function useLocale(): Locale {
  return useLocaleChoice() ?? DEFAULT_LOCALE;
}

/** False while the chosen language's table is still loading. Starts the load when such a language is chosen. */
export function useLocaleReady() {
  const locale = useLocaleChoice();
  const ready = useSyncExternalStore(subscribe, () => (locale ? tableReady(locale) : true), () => false);
  useEffect(() => {
    if (locale && !tableReady(locale)) {
      void loadLocale(locale).then(() => {
        cache = { raw: null, value: null };
        window.dispatchEvent(new Event(EVENT));
      });
    }
  }, [locale]);
  return !locale || ready;
}

export function setLocale(locale: Locale) {
  localStorage.setItem(KEY, locale);
  cache = { raw: null, value: null };
  applyDocumentLocale(locale);
  window.dispatchEvent(new Event(EVENT));
}

export function useText() {
  const locale = useLocale();
  useSyncExternalStore(subscribe, () => tableReady(locale), () => false);
  return (value: string | Gloss | null | undefined, vars?: Vars) => translate(locale, value, vars);
}

/** Names of people and characters: kept as they are, except the animal-named chat partners in English. */
export function useNameText() {
  const locale = useLocale();
  return (name: string) => translateName(locale, name);
}
