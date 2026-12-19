"use client";

import { useState } from "react";
import { LOCALE_NAMES, LOCALE_VI_NAMES, LOCALES, type Locale } from "@/i18n";
import { setLocale, useLocale, useText } from "@/i18n/locale";

/** Search key: lower case, no accents (Tiếng -> tieng, Français -> francais), đ -> d. */
export function searchKey(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().trim();
}

/** A language matches when the query is in its native name or its Vietnamese name. */
export function languageMatches(code: Locale, query: string) {
  const key = searchKey(query);
  if (!key) return true;
  return searchKey(LOCALE_NAMES[code]).includes(key) || searchKey(LOCALE_VI_NAMES[code]).includes(key) || code === key;
}

/** "日本語 · Tiếng Nhật" when the interface is Vietnamese (just the name when the two are the same, e.g. "Tiếng Việt").
 * v29: in any other interface language only the native name is shown ("日本語"), so no Vietnamese leaks into the list. */
export function languageLabel(code: Locale, uiLocale: Locale = "vi") {
  if (uiLocale !== "vi") return LOCALE_NAMES[code];
  return LOCALE_NAMES[code] === LOCALE_VI_NAMES[code] ? LOCALE_NAMES[code] : LOCALE_NAMES[code] + " · " + LOCALE_VI_NAMES[code];
}

/** Dropdown-style language selector (onboarding "Tên và quốc gia" and the Cá nhân language switch):
 * a closed button with the current language, opening a search box and a scrollable list of all 20 languages.
 * Same quick search as the Quốc gia list. Choosing a language switches the UI right away. */
export function LanguagePicker() {
  const locale = useLocale();
  const text = useText();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const shown = LOCALES.filter((code) => languageMatches(code, query));
  return (
    <div className="mt-2" data-language-picker data-no-translate>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-12 w-full items-center justify-between rounded-2xl border border-line bg-white px-3 text-left text-base font-bold"
        onClick={() => { setOpen((value) => !value); setQuery(""); }}
      >
        <span lang={locale} dir="auto">{languageLabel(locale, locale)}</span>
        <span aria-hidden className={"text-soft transition-transform " + (open ? "rotate-180" : "")}>▾</span>
      </button>
      {open ? (
        <div className="mt-2 rounded-2xl bg-white p-2 shadow-sm">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={text("Tìm ngôn ngữ")}
            aria-label={text("Tìm ngôn ngữ")}
            className="h-12 w-full rounded-2xl border border-line bg-white px-3 text-base"
            data-language-search
          />
          <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto overscroll-contain" role="listbox" aria-label={text("Ngôn ngữ")}>
            {shown.map((code) => (
              <li key={code} role="option" aria-selected={locale === code}>
                <button
                  type="button"
                  lang={code}
                  dir="auto"
                  data-language={code}
                  className={"flex w-full items-center rounded-xl px-3 py-2 text-left font-bold hover:bg-[#fff1e6] " + (locale === code ? "bg-[#ffe1d6]" : "")}
                  aria-pressed={locale === code}
                  onClick={() => { setLocale(code); setOpen(false); setQuery(""); }}
                >
                  {languageLabel(code, locale)}
                </button>
              </li>
            ))}
            {shown.length === 0 ? <li className="px-3 py-2 text-sm text-soft">—</li> : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
