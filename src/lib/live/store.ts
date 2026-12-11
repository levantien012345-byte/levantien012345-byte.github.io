"use client";

/**
 * In-app purchases for the rooms (App Store / Google Play through @capgo/native-purchases).
 * Product ids must match App Store Connect exactly.
 */
import { useSyncExternalStore } from "react";

export const IAP = {
  flower: { id: "com.levantien.chinesesayhi.flower", consumable: true, fallbackPrice: "5.000đ" },
  extend: { id: "com.levantien.chinesesayhi.extend10", consumable: true, fallbackPrice: "10.000đ" },
  owner: { id: "com.levantien.chinesesayhi.roomowner", consumable: false, fallbackPrice: "99.000đ" },
} as const;
export type IapKey = keyof typeof IAP;
export type BuyResult = { ok: true; transactionId: string } | { ok: false; reason: "cancelled" | "unavailable" | "failed" };

/** Web builds have no real store. NEXT_PUBLIC_ROOM_IAP_MOCK=true makes purchases succeed for local testing only. */
const WEB_MOCK = process.env.NEXT_PUBLIC_ROOM_IAP_MOCK === "true";
const OWNER_KEY = "tieulong.room-owner.v1";
const EVENT = "tieulong-room-owner";

type Native = typeof import("@capgo/native-purchases");
let native: Promise<Native | null> | null = null;
const prices: Partial<Record<IapKey, string>> = {};

export function isNativeApp() {
  if (typeof window === "undefined") return false;
  const cap = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export function purchasesAvailable() {
  return isNativeApp() || WEB_MOCK;
}

function plugin() {
  native ??= isNativeApp() ? import("@capgo/native-purchases").catch(() => null) : Promise.resolve(null);
  return native;
}

/** Localized store prices (falls back to the planned VND price until the store answers). */
export async function loadPrices() {
  const mod = await plugin();
  if (!mod) return prices;
  try {
    const keys = Object.keys(IAP) as IapKey[];
    const { products } = await mod.NativePurchases.getProducts({ productIdentifiers: keys.map((key) => IAP[key].id), productType: mod.PURCHASE_TYPE.INAPP });
    for (const product of products) {
      const key = keys.find((item) => IAP[item].id === product.identifier);
      if (key && product.priceString) prices[key] = product.priceString;
    }
  } catch {
    // keep fallbacks
  }
  return prices;
}

export function priceLabel(key: IapKey) {
  return prices[key] ?? IAP[key].fallbackPrice;
}

export async function buy(key: IapKey): Promise<BuyResult> {
  const item = IAP[key];
  if (!isNativeApp()) {
    if (!WEB_MOCK) return { ok: false, reason: "unavailable" };
    if (key === "owner") setOwner(true);
    return { ok: true, transactionId: `mock-${Date.now()}` };
  }
  const mod = await plugin();
  if (!mod) return { ok: false, reason: "unavailable" };
  try {
    const tx = await mod.NativePurchases.purchaseProduct({ productIdentifier: item.id, productType: mod.PURCHASE_TYPE.INAPP, quantity: 1, isConsumable: item.consumable });
    if (key === "owner") setOwner(true);
    return { ok: true, transactionId: String(tx.transactionId ?? Date.now()) };
  } catch (error) {
    const message = String((error as { message?: string })?.message ?? error);
    return { ok: false, reason: /cancel/i.test(message) ? "cancelled" : "failed" };
  }
}

/** Restores the lifetime room-owner pack (non-consumable) from the store account. */
export async function restoreOwner(interactive: boolean) {
  const mod = await plugin();
  if (!mod) return isOwner();
  try {
    if (interactive) await mod.NativePurchases.restorePurchases();
    const { purchases } = await mod.NativePurchases.getPurchases({ productType: mod.PURCHASE_TYPE.INAPP });
    if (purchases.some((purchase) => purchase.productIdentifier === IAP.owner.id)) setOwner(true);
  } catch {
    // offline: keep what this phone knows
  }
  return isOwner();
}

function setOwner(value: boolean) {
  localStorage.setItem(OWNER_KEY, value ? "1" : "0");
  window.dispatchEvent(new Event(EVENT));
}

export function isOwner() {
  return typeof localStorage !== "undefined" && localStorage.getItem(OWNER_KEY) === "1";
}

export function useOwnerPack() {
  return useSyncExternalStore(
    (listener) => {
      window.addEventListener(EVENT, listener);
      return () => window.removeEventListener(EVENT, listener);
    },
    isOwner,
    () => false,
  );
}
