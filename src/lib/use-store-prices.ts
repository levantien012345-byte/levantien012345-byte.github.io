"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/i18n/locale";
import { usePlayerProfile } from "@/lib/player-profile";
import { IAP, loadPrices, storePrice, type IapKey } from "@/lib/live/store";
import { displayPrice, pickCurrency, type Currency, type PriceKey } from "@/lib/store-prices";

function deviceLanguages(): readonly string[] {
  if (typeof navigator === "undefined") return [];
  return navigator.languages?.length ? navigator.languages : [navigator.language];
}

/** Currency for this player: the country they picked, else the app language (en-GB = £, en = $, vi = đ, th = ฿). */
export function useCurrency(): Currency {
  const locale = useLocale();
  const profile = usePlayerProfile();
  return pickCurrency({ country: profile?.country, locale, languages: deviceLanguages() });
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
