import { PACKAGES, type PackageId } from "./economy";

export const PRODUCT_ID = "doi" as const;
export type ProductId = PackageId | "goi-day-du";

export const PRODUCT = {
  id: PRODUCT_ID,
  title: "Gói học đầy đủ",
  priceLabel: "149.000đ",
  priceNote: "Mua một lần · dùng trên máy này",
  summary: "Mở mọi bài Giao tiếp đi làm, từ họp và email tới xưởng, ca kíp, lương và báo sự cố.",
  bullets: [
    "7 bài còn lại: họp, email, an toàn, máy móc, ca làm, lương, báo sự cố",
    "Hội thoại văn phòng và công xưởng",
    "Luyện viết và luyện nói những chữ trong bài khóa",
    "Mở trên điện thoại này, không cần tài khoản",
  ],
} as const;

export type PurchaseSource = "none" | "mock" | "app-store" | "gateway";

export type Entitlement = {
  premium: boolean;
  productId: ProductId | null;
  purchasedAt: string | null;
  expiresAt: string | null;
  source: PurchaseSource;
};

export type PurchaseResult = {
  ok: boolean;
  entitlement: Entitlement;
  message: string;
};

export const EMPTY_ENTITLEMENT: Entitlement = {
  premium: false,
  productId: null,
  purchasedAt: null,
  expiresAt: null,
  source: "none",
};

export type KeyValueStore = {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
};

export const ENTITLEMENT_KEY = "tieulong.entitlement.v1";

/**
 * Seam for a real payment later.
 * The screens only call this interface. Swap the factory when App Store
 * in-app purchase or a payment gateway is ready, and keep Entitlement stable.
 */
export interface PurchaseProvider {
  readonly id: "mock" | "app-store" | "gateway";
  getEntitlement(): Promise<Entitlement>;
  purchase(productId: ProductId): Promise<PurchaseResult>;
  restore(): Promise<Entitlement>;
}

export class MockPurchaseProvider implements PurchaseProvider {
  readonly id = "mock" as const;

  constructor(private readonly store: KeyValueStore) {}

  async getEntitlement() {
    return readEntitlement(this.store);
  }

  async purchase(productId: ProductId): Promise<PurchaseResult> {
    const pack = PACKAGES.find((item) => item.id === productId) ?? (productId === "goi-day-du" ? PACKAGES[2] : null);
    if (!pack) {
      return { ok: false, entitlement: await this.getEntitlement(), message: "Không có gói này." };
    }
    const purchasedAt = new Date();
    const expiresAt = pack.days ? new Date(purchasedAt.getTime() + pack.days * 86400000).toISOString() : null;
    const entitlement: Entitlement = {
      premium: true,
      productId: pack.id,
      purchasedAt: purchasedAt.toISOString(),
      expiresAt,
      source: "mock",
    };
    this.store.set(ENTITLEMENT_KEY, JSON.stringify(entitlement));
    return {
      ok: true,
      entitlement,
      message: "Đã mở khóa trên máy này. Bản thử không trừ tiền.",
    };
  }

  async restore() {
    return readEntitlement(this.store);
  }

  /** Only the mock provider can clear a purchase. Real stores do this on their side. */
  async revoke() {
    this.store.remove(ENTITLEMENT_KEY);
    return EMPTY_ENTITLEMENT;
  }
}

/**
 * Store builds before real in-app purchase is wired: nothing is sold and nothing unlocks for free.
 * Set NEXT_PUBLIC_PURCHASE_PROVIDER=unavailable for a store build without in-app purchases.
 */
export class UnavailablePurchaseProvider implements PurchaseProvider {
  readonly id = "app-store" as const;

  async getEntitlement() {
    return EMPTY_ENTITLEMENT;
  }

  async purchase(): Promise<PurchaseResult> {
    return { ok: false, entitlement: EMPTY_ENTITLEMENT, message: "Gói trả phí chưa mở trên bản này. Bạn vẫn học miễn phí cấp 1 và đổi xu để mở cấp 2." };
  }

  async restore() {
    return EMPTY_ENTITLEMENT;
  }
}

/** A store transaction, as @capgo/native-purchases returns it (only the fields used here). */
export type StoreTransaction = { productIdentifier: string; purchaseDate?: string; revocationDate?: string; transactionId?: string };

export function packageForStoreId(storeId: string) {
  return PACKAGES.find((pack) => pack.storeId === storeId) ?? null;
}

/**
 * Learning packages from the store's transaction history. 1 tháng and 1 năm are non-renewing:
 * each purchase adds its days after the previous one ends (buying again while active extends it).
 * Trọn đời never expires. Revoked (refunded) transactions are ignored.
 */
export function entitlementFromTransactions(transactions: StoreTransaction[], now = Date.now()): Entitlement {
  const passes = transactions
    .filter((tx) => !tx.revocationDate && packageForStoreId(tx.productIdentifier))
    .map((tx) => ({ pack: packageForStoreId(tx.productIdentifier)!, at: Date.parse(tx.purchaseDate ?? "") || now }))
    .sort((a, b) => a.at - b.at);
  if (passes.length === 0) return EMPTY_ENTITLEMENT;
  const lifetime = passes.find((item) => item.pack.days === null);
  if (lifetime) {
    return { premium: true, productId: lifetime.pack.id, purchasedAt: new Date(lifetime.at).toISOString(), expiresAt: null, source: "app-store" };
  }
  let end = 0;
  let last = passes[0];
  for (const item of passes) {
    const start = Math.max(item.at, end);
    end = start + (item.pack.days ?? 0) * 86400000;
    last = item;
  }
  if (end <= now) return EMPTY_ENTITLEMENT;
  return { premium: true, productId: last.pack.id, purchasedAt: new Date(last.at).toISOString(), expiresAt: new Date(end).toISOString(), source: "app-store" };
}

type NativeModule = typeof import("@capgo/native-purchases");

function nativeApp() {
  if (typeof window === "undefined") return false;
  const cap = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

let nativeModule: Promise<NativeModule | null> | null = null;
function nativePurchases() {
  nativeModule ??= nativeApp() ? import("@capgo/native-purchases").catch(() => null) : Promise.resolve(null);
  return nativeModule;
}

/**
 * Real App Store in-app purchase (StoreKit 2 through @capgo/native-purchases) for the three learning packages.
 * The entitlement is cached on the phone and rebuilt from the Apple ID's transaction history on restore
 * and on every app start, so it follows the buyer to a new phone.
 */
export class AppStorePurchaseProvider implements PurchaseProvider {
  readonly id = "app-store" as const;

  constructor(private readonly store: KeyValueStore) {}

  async getEntitlement() {
    return readEntitlement(this.store);
  }

  private save(entitlement: Entitlement) {
    if (entitlement.premium) this.store.set(ENTITLEMENT_KEY, JSON.stringify(entitlement));
    else this.store.remove(ENTITLEMENT_KEY);
    return entitlement;
  }

  /** Re-reads the Apple ID's purchases without any sign-in prompt. Returns null when the store can't be reached. */
  async refresh(): Promise<Entitlement | null> {
    const mod = await nativePurchases();
    if (!mod) return null;
    try {
      const { purchases } = await mod.NativePurchases.getPurchases({ productType: mod.PURCHASE_TYPE.INAPP });
      return this.save(entitlementFromTransactions(purchases as StoreTransaction[]));
    } catch {
      return null;
    }
  }

  async purchase(productId: ProductId): Promise<PurchaseResult> {
    const pack = PACKAGES.find((item) => item.id === productId) ?? (productId === "goi-day-du" ? PACKAGES[2] : null);
    if (!pack) return { ok: false, entitlement: await this.getEntitlement(), message: "Không có gói này." };
    const mod = await nativePurchases();
    if (!mod) return { ok: false, entitlement: await this.getEntitlement(), message: "Chỉ mua được trong app trên điện thoại." };
    try {
      const tx = await mod.NativePurchases.purchaseProduct({ productIdentifier: pack.storeId, productType: mod.PURCHASE_TYPE.INAPP, quantity: 1, isConsumable: false });
      const fresh = await this.refresh();
      const entitlement = fresh?.premium
        ? fresh
        : this.save(entitlementFromTransactions([{ productIdentifier: pack.storeId, purchaseDate: (tx as StoreTransaction).purchaseDate ?? new Date().toISOString() }]));
      return { ok: true, entitlement, message: "Đã mở gói học. Cảm ơn bạn!" };
    } catch (error) {
      const message = String((error as { message?: string })?.message ?? error);
      const cancelled = /cancel/i.test(message);
      return { ok: false, entitlement: await this.getEntitlement(), message: cancelled ? "Đã hủy mua." : "Chưa mua được. Bạn thử lại sau nhé." };
    }
  }

  async restore() {
    const mod = await nativePurchases();
    if (!mod) return this.getEntitlement();
    try {
      await mod.NativePurchases.restorePurchases();
    } catch {
      // keep going: the history may still be readable
    }
    return (await this.refresh()) ?? this.getEntitlement();
  }
}

export type PurchaseKind = "mock" | "unavailable" | "app-store";
export const PURCHASE_KIND = (process.env.NEXT_PUBLIC_PURCHASE_PROVIDER ?? "mock") as PurchaseKind;
export const PURCHASES_AVAILABLE = PURCHASE_KIND !== "unavailable";
/** Web / test build with the free "mock" purchases (sample screens that would otherwise sell things). */
export const MOCK_PURCHASES = PURCHASE_KIND === "mock";
/** True when the learning packages are sold through the App Store (iPhone builds). */
export const REAL_STORE = PURCHASE_KIND === "app-store";

export function createPurchaseProvider(store: KeyValueStore): PurchaseProvider {
  const kind = PURCHASE_KIND;
  if (kind === "mock") return new MockPurchaseProvider(store);
  if (kind === "unavailable") return new UnavailablePurchaseProvider();
  if (kind === "app-store") return new AppStorePurchaseProvider(store);
  throw new Error(
    `Nhà cung cấp thanh toán "${kind}" chưa được gắn. Thêm adapter trong src/lib/purchase.ts.`,
  );
}

export function createMemoryStore(seed: Record<string, string> = {}): KeyValueStore {
  const data = { ...seed };
  return {
    get: (key) => (key in data ? data[key] : null),
    set: (key, value) => {
      data[key] = value;
    },
    remove: (key) => {
      delete data[key];
    },
  };
}

export function readEntitlement(store: KeyValueStore): Entitlement {
  const raw = store.get(ENTITLEMENT_KEY);
  if (!raw) return EMPTY_ENTITLEMENT;
  try {
    const parsed = JSON.parse(raw) as Partial<Entitlement>;
    const allowed = parsed.productId === "goi-day-du" || PACKAGES.some((item) => item.id === parsed.productId);
    const expiresAt = typeof parsed.expiresAt === "string" ? parsed.expiresAt : null;
    if (parsed.premium !== true || !allowed) return EMPTY_ENTITLEMENT;
    if (expiresAt && !(Date.parse(expiresAt) > Date.now())) return EMPTY_ENTITLEMENT;
    return {
      premium: true,
      productId: parsed.productId ?? null,
      purchasedAt: typeof parsed.purchasedAt === "string" ? parsed.purchasedAt : null,
      expiresAt,
      source: parsed.source === "app-store" || parsed.source === "gateway" ? parsed.source : "mock",
    };
  } catch {
    return EMPTY_ENTITLEMENT;
  }
}

export function browserStore(): KeyValueStore {
  return {
    get: (key) => window.localStorage.getItem(key),
    set: (key, value) => window.localStorage.setItem(key, value),
    remove: (key) => window.localStorage.removeItem(key),
  };
}
