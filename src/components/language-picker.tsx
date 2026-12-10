"use client";

import type { Locale } from "@/i18n";
import { setLocale, useLocale } from "@/i18n/locale";

const OPTIONS: { locale: Locale; label: string }[] = [
  { locale: "vi", label: "Tiếng Việt" },
  { locale: "en", label: "English" },
  { locale: "th", label: "ภาษาไทย" },
];

/** Language names stay in their own language so anyone can find theirs. */
export function LanguagePicker() {
  const locale = useLocale();
  return (
    <div className="mt-3 grid grid-cols-3 gap-2" data-language-picker data-no-translate>
      {OPTIONS.map((option) => (
        <button key={option.locale} type="button" lang={option.locale} className={`h-12 rounded-2xl px-1 text-sm font-extrabold ${locale === option.locale ? "bg-cinnabar text-white" : "bg-white"}`} onClick={() => setLocale(option.locale)} aria-pressed={locale === option.locale}>
          {option.label}
        </button>
      ))}
    </div>
  );
}
