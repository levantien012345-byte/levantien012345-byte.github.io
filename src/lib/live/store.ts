"use client";

/**
 * In-app purchases (App Store / Google Play through @capgo/native-purchases).
 * Product ids must match App Store Connect exactly.
 *  - flower, extend: consumables used in the chat rooms.
 *  - thang, nam, doi: the three learning packages (1 tháng / 1 năm non-renewing, Trọn đời non-consumable).
 *    They are bought and restored through the PurchaseProvider in src/lib/purchase.ts; this file only reads their prices.
 *    An active learning package also gives the room-owner perks (free 10-person rooms, own topic, remove members).
 */
import { PACKAGES } from "@/lib/economy";
import { PRICE_TABLE, localPrice, type Currency } from "@/lib/store-prices";
import { addDiamondSpend } from "@/lib/diamonds";

export const IAP = {
  flower: { id: "com.levantien.chinesesayhi.flower", consumable: true, fallbackPrice: "5.000đ" },
  bomb: { id: "com.levantien.chinesesayhi.bomb", consumable: true, fallbackPrice: "3.000đ" },
  egg: { id: "com.levantien.chinesesayhi.egg", consumable: true, fallbackPrice: "3.000đ" },
  extend: { id: "com.levantien.chinesesayhi.extend10", consumable: true, fallbackPrice: "10.000đ" },
  thang: { id: PACKAGES[0].storeId, consumable: false, fallbackPrice: PACKAGES[0].priceLabel },
  nam: { id: PACKAGES[1].storeId, consumable: false, fallbackPrice: PACKAGES[1].priceLabel },
  doi: { id: PACKAGES[2].storeId, consumable: false, fallbackPrice: PACKAGES[2].priceLabel },
} as const;
export type IapKey = keyof typeof IAP;
/** Consumables bought directly from the room screens. */
export type RoomIapKey = "flower" | "bomb" | "egg" | "extend";
export type BuyResult = { ok: true; transactionId: string } | { ok: false; reason: "cancelled" | "unavailable" | "failed" };

/** Web builds have no real store. NEXT_PUBLIC_ROOM_IAP_MOCK=true makes purchases succeed for local testing only. */
const WEB_MOCK = process.env.NEXT_PUBLIC_ROOM_IAP_MOCK === "true";

type Native = typeof import("@capgo/native-purchases");
let native: Promise<Native | null> | null = null;
const prices: Partial<Record<IapKey, string>> = {};
let pricesLoad: Promise<Partial<Record<IapKey, string>>> | null = null;

export function isNativeApp() {
  if (typeof window === "undefined") return false;
  const cap = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export function purchasesAvailable() {
  return isNativeApp() || WEB_MOCK;
}

/**
 * Web preview (not the installed app, no native store): room purchases open a simulated payment sheet
 * ("Thanh toán giả lập") instead of the "only in the phone app" block. The installed app keeps real Apple IAP.
 */
export function simulatedCheckoutAvailable() {
  return typeof window !== "undefined" && !isNativeApp();
}

/** Confirm button of the simulated payment sheet: succeeds without charging anything (preview only). */
export async function confirmSimulatedPurchase(key: RoomIapKey): Promise<BuyResult> {
  if (!simulatedCheckoutAvailable()) return { ok: false, reason: "unavailable" };
  await new Promise((resolve) => setTimeout(resolve, 450));
  void key;
  return { ok: true, transactionId: `sim-${Date.now()}` };
}

function plugin() {
  native ??= isNativeApp() ? import("@capgo/native-purchases").catch(() => null) : Promise.resolve(null);
  return native;
}

/** Localized store prices (falls back to the planned VND price until the store answers). */
export function loadPrices() {
  pricesLoad ??= (async () => {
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
      pricesLoad = null; // try again next time
    }
    return prices;
  })();
  return pricesLoad;
}

/** StoreKit's localized price string for this product (null until the App Store answers, or on the web). */
export function storePrice(key: IapKey) {
  return prices[key] ?? null;
}

/** Non-React callers: the store price, else the planned price in this currency (VND by default). Screens use useStorePrices(). */
export function priceLabel(key: IapKey, currency: Currency = "VND") {
  return prices[key] ?? localPrice(key, currency);
}

export async function buy(key: RoomIapKey): Promise<BuyResult> {
  const item = IAP[key];
  if (!isNativeApp()) {
    if (!WEB_MOCK) return { ok: false, reason: "unavailable" };
    addDiamondSpend(PRICE_TABLE[key].VND);
    return { ok: true, transactionId: `mock-${Date.now()}` };
  }
  const mod = await plugin();
  if (!mod) return { ok: false, reason: "unavailable" };
  try {
    const tx = await mod.NativePurchases.purchaseProduct({ productIdentifier: item.id, productType: mod.PURCHASE_TYPE.INAPP, quantity: 1, isConsumable: item.consumable });
    addDiamondSpend(PRICE_TABLE[key].VND);
    return { ok: true, transactionId: String(tx.transactionId ?? Date.now()) };
  } catch (error) {
    const message = String((error as { message?: string })?.message ?? error);
    return { ok: false, reason: /cancel/i.test(message) ? "cancelled" : "failed" };
  }
}
