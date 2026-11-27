"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_LOCALE, translate, type Gloss, type Locale, type Vars } from "./index";

const KEY = "tieulong.locale.v1";
const EVENT = "tieulong-locale";

let cache: { raw: string | null; value: Locale | null } = { raw: null, value: null };

function readChoice(): Locale | null {
  const raw = localStorage.getItem(KEY);
  if (cache.raw === raw) return cache.value;
  const value = raw === "vi" || raw === "th" ? raw : null;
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

export function useLocaleChoice() {
  return useSyncExternalStore(subscribe, readChoice, () => null);
}

export function useLocale(): Locale {
  return useLocaleChoice() ?? DEFAULT_LOCALE;
}

export function setLocale(locale: Locale) {
  localStorage.setItem(KEY, locale);
  cache = { raw: null, value: null };
  document.documentElement.lang = locale;
  window.dispatchEvent(new Event(EVENT));
}

export function useText() {
  const locale = useLocale();
  return (value: string | Gloss | null | undefined, vars?: Vars) => translate(locale, value, vars);
}
