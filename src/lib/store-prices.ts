/**
 * Prices shown next to every real-money item (learning packages, flowers, +10 phút, diamond packs).
 *
 *  1. iPhone (StoreKit): the App Store's own localized priceString for the user's storefront always wins,
 *     so the price on screen matches the Apple payment sheet (VN = 150.000 ₫, UK = £4.99, US = $5.99, TH = ฿199...).
 *  2. Otherwise (web, while StoreKit loads, tests): the currency of the country the player picked
 *     (onboarding / Cá nhân > Quốc gia), then the app language: vi = đồng, th = baht,
 *     en = pound for en-GB devices, euro for euro-area devices, dollar otherwise.
 *
 * Amounts are the planned App Store price points for each currency.
 */

export type Currency = "VND" | "THB" | "GBP" | "USD" | "EUR";
export type AppLocale = string;

export type PriceKey =
  | "thang" | "nam" | "doi" | "goi-day-du"
  | "flower" | "bomb" | "egg" | "extend"
  | "thang-sale" | "nam-sale" | "doi-sale"
  | "diamond-entry" | "diamond-small" | "diamond-large"
  | "voice-extend" | "voice-flower";

export const PRICE_TABLE: Record<PriceKey, Record<Currency, number>> = {
  thang: { VND: 150_000, THB: 199, GBP: 4.99, USD: 5.99, EUR: 5.99 },
  nam: { VND: 500_000, THB: 690, GBP: 16.99, USD: 19.99, EUR: 19.99 },
  doi: { VND: 2_000_000, THB: 2_790, GBP: 69.99, USD: 79.99, EUR: 79.99 },
  "goi-day-du": { VND: 149_000, THB: 199, GBP: 4.99, USD: 5.99, EUR: 5.99 },
  flower: { VND: 5_000, THB: 10, GBP: 0.29, USD: 0.29, EUR: 0.29 },
  bomb: { VND: 3_000, THB: 5, GBP: 0.19, USD: 0.19, EUR: 0.19 },
  egg: { VND: 3_000, THB: 5, GBP: 0.19, USD: 0.19, EUR: 0.19 },
  extend: { VND: 10_000, THB: 15, GBP: 0.49, USD: 0.49, EUR: 0.49 },
  "thang-sale": { VND: 135_000, THB: 179, GBP: 4.49, USD: 5.49, EUR: 5.49 },
  "nam-sale": { VND: 450_000, THB: 599, GBP: 14.99, USD: 17.99, EUR: 17.99 },
  "doi-sale": { VND: 1_800_000, THB: 2_490, GBP: 62.99, USD: 71.99, EUR: 71.99 },
  "diamond-entry": { VND: 20_000, THB: 29, GBP: 0.99, USD: 0.99, EUR: 0.99 },
  "diamond-small": { VND: 50_000, THB: 69, GBP: 1.99, USD: 1.99, EUR: 1.99 },
  "diamond-large": { VND: 120_000, THB: 169, GBP: 4.99, USD: 4.99, EUR: 4.99 },
  "voice-extend": { VND: 30_000, THB: 39, GBP: 0.99, USD: 0.99, EUR: 0.99 },
  "voice-flower": { VND: 10_000, THB: 15, GBP: 0.49, USD: 0.49, EUR: 0.49 },
};

const EURO = new Set("AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MC ME MT NL PT SI SK SM VA AD XK".split(" "));

/** Currency used in a country (only the ones we price; everything else shows US dollars). */
export function currencyForCountry(country: string | null | undefined): Currency | null {
  const code = (country ?? "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  if (code === "VN") return "VND";
  if (code === "TH") return "THB";
  if (code === "GB" || code === "UK" || code === "IM" || code === "JE" || code === "GG") return "GBP";
  if (EURO.has(code)) return "EUR";
  return "USD";
}

/** Region part of a BCP-47 tag ("en-GB" -> "GB"), or null. */
export function regionOf(tag: string | null | undefined) {
  const parts = (tag ?? "").split(/[-_]/).slice(1);
  const region = parts.find((part) => /^[A-Za-z]{2}$/.test(part));
  return region ? region.toUpperCase() : null;
}

/** Currency from the app language (and the device region for English). */
export function currencyForLocale(locale: AppLocale, languages: readonly string[] = []): Currency {
  if (locale === "vi") return "VND";
  if (locale === "th") return "THB";
  for (const tag of languages) {
    if (locale === "en" ? !/^en\b/i.test(tag ?? "") : !(tag ?? "").toLowerCase().startsWith(locale)) continue;
    const region = regionOf(tag);
    if (region) return currencyForCountry(region) ?? "USD";
  }
  for (const tag of languages) {
    const region = regionOf(tag);
    if (region === "GB") return "GBP";
  }
  return "USD";
}

/** The country the player picked wins; without one, the app language decides. */
export function pickCurrency({ country, locale, languages = [] }: { country?: string | null; locale: AppLocale; languages?: readonly string[] }): Currency {
  return currencyForCountry(country) ?? currencyForLocale(locale, languages);
}

function group(whole: number, separator: string) {
  return String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/** 150000 VND -> "150.000đ", 199 THB -> "฿199", 4.99 GBP -> "£4.99", 5.99 USD -> "$5.99", 5.99 EUR -> "€5.99". */
export function formatPrice(amount: number, currency: Currency) {
  if (currency === "VND") return group(Math.round(amount), ".") + "đ";
  if (currency === "THB") return "฿" + group(Math.round(amount), ",");
  const symbol = currency === "GBP" ? "£" : currency === "EUR" ? "€" : "$";
  const [whole, cents] = amount.toFixed(2).split(".");
  return symbol + group(Number(whole), ",") + "." + cents;
}

/** Planned price for a currency (no store answer). */
export function localPrice(key: PriceKey, currency: Currency) {
  return formatPrice(PRICE_TABLE[key][currency], currency);
}

/** What to show: StoreKit's localized priceString when the App Store answered, else the local fallback. */
export function displayPrice(key: PriceKey, currency: Currency, storePrice?: string | null) {
  const store = typeof storePrice === "string" ? storePrice.trim() : "";
  return store || localPrice(key, currency);
}
