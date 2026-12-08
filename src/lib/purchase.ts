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
 * Set NEXT_PUBLIC_PURCHASE_PROVIDER=unavailable for App Store / TestFlight builds.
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

export const PURCHASES_AVAILABLE = (process.env.NEXT_PUBLIC_PURCHASE_PROVIDER ?? "mock") !== "unavailable";

export function createPurchaseProvider(store: KeyValueStore): PurchaseProvider {
  const kind = process.env.NEXT_PUBLIC_PURCHASE_PROVIDER ?? "mock";
  if (kind === "mock") return new MockPurchaseProvider(store);
  if (kind === "unavailable") return new UnavailablePurchaseProvider();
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
    if (expiresAt && Date.parse(expiresAt) < Date.now()) return EMPTY_ENTITLEMENT;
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
