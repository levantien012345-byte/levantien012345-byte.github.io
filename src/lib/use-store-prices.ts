"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/i18n/locale";
import { IAP, loadPrices, storePrice, type IapKey } from "@/lib/live/store";
import { countryForLanguage } from "@/lib/countries";
import { displayPrice, pickCurrency, type Currency, type PriceKey } from "@/lib/store-prices";

/** Currency for this player: the country of the app language (v19: the flag follows the language; en = $, vi = đ, th = ฿). */
export function useCurrency(): Currency {
  const locale = useLocale();
  return pickCurrency({ country: countryForLanguage(locale), locale });
}

/**
 * Returns price(key): on iPhone, the App Store's own localized price for the user's storefront
 * (matches the payment sheet); before the store answers and on the web, the local price for useCurrency().
 */
export function useStorePrices() {
  const currency = useCurrency();
  const [, setLoaded] = useState(0);
  useEffect(() => {
    void loadPrices().then(() => setLoaded((n) => n + 1));
  }, []);
  return (key: PriceKey) => displayPrice(key, currency, key in IAP ? storePrice(key as IapKey) : null);
}
