"use client";

import { useSyncExternalStore } from "react";
import type { PackageId } from "@/lib/economy";

/* ------------------------------------------------------------------ */
/* Old 2-hour new-user sale (kept for the legacy banner / tests).        */
/* ------------------------------------------------------------------ */

export const PROMO_MS = 2 * 60 * 60 * 1000;
const KEY = "tieulong.promo.v1";
const EVENT = "tieulong-promo";

export const PROMO_PRICES = {
  thang: { original: "150.000đ", sale: "135.000đ" },
  nam: { original: "500.000đ", sale: "450.000đ" },
  doi: { original: "2.000.000đ", sale: "1.800.000đ" },
} as const;

export function promoActive(startedAt: number | null, now = Date.now()) {
  return startedAt != null && now < startedAt + PROMO_MS;
}

export function promoRemaining(startedAt: number | null, now = Date.now()) {
  if (!promoActive(startedAt, now) || startedAt == null) return 0;
  return startedAt + PROMO_MS - now;
}

export function formatCountdown(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

let cache: { raw: string | null; value: number | null } = { raw: null, value: null };

function read(): number | null {
  const raw = localStorage.getItem(KEY);
  if (cache.raw === raw) return cache.value;
  const startedAt = raw ? Number(raw) : NaN;
  const value = Number.isFinite(startedAt) ? startedAt : null;
  cache = { raw, value };
  return value;
}

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

export function startPromoIfNeeded() {
  if (localStorage.getItem(KEY)) return;
  localStorage.setItem(KEY, String(Date.now()));
  cache = { raw: null, value: null };
  window.dispatchEvent(new Event(EVENT));
}

export function usePromoStart() {
  return useSyncExternalStore(subscribe, read, () => null);
}

/* ------------------------------------------------------------------ */
/* v24: 5% discount, 24-hour live countdown, 1 day ON / 3 days OFF.     */
/* Starts the first time a free learner reaches the package paywall.   */
/* ------------------------------------------------------------------ */

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;
/** One promo window lasts 24 hours. */
export const ON_MS = DAY_MS;
/** Then 3 days at the regular price, and the 24-hour window comes back (4-day period). */
export const PERIOD_MS = 4 * DAY_MS;
export const PROMO_PERCENT = 5;
export const PROMO_V24_KEY = "cs_promo_first_seen_at";
const V24_EVENT = "cs-promo-v24";

/** Default highlighted package everywhere: Trọn đời (with the "Phổ biến" badge). */
export const DEFAULT_PACKAGE: PackageId = "doi";

/** Regular VND prices of the three packages (same as PACKAGES in economy.ts). */
export const PACKAGE_PRICE_VND: Record<PackageId, number> = { thang: 150_000, nam: 500_000, doi: 2_000_000 };

/** Exact -5% prices: 142.500đ, 475.000đ, 1.900.000đ. */
export function discountedVnd(amount: number, percent = PROMO_PERCENT) {
  return Math.round(amount * (100 - percent)) / 100;
}

export function formatVnd(amount: number) {
  const whole = Math.floor(amount);
  const frac = Math.round((amount - whole) * 100);
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return grouped + (frac ? "," + String(frac).padStart(2, "0").replace(/0$/, "") : "") + "đ";
}

export const PROMO5_PRICES: Record<PackageId, { regular: string; sale: string }> = {
  thang: { regular: formatVnd(PACKAGE_PRICE_VND.thang), sale: formatVnd(discountedVnd(PACKAGE_PRICE_VND.thang)) },
  nam: { regular: formatVnd(PACKAGE_PRICE_VND.nam), sale: formatVnd(discountedVnd(PACKAGE_PRICE_VND.nam)) },
  doi: { regular: formatVnd(PACKAGE_PRICE_VND.doi), sale: formatVnd(discountedVnd(PACKAGE_PRICE_VND.doi)) },
};

export type PromoV24 = {
  /** The learner has reached the paywall at least once. */
  started: boolean;
  /** The 24-hour -5% window is running right now. */
  active: boolean;
  /** Milliseconds left in the current 24-hour window (0 when not active). */
  remainingMs: number;
};

/**
 * Pure cycle math. Inactive before the paywall was reached or once the learner owns a paid package.
 * Otherwise pos = (now - startedAt) % 4 days; active while pos < 24 h.
 */
export function promoV24State(startedAt: number | null, now: number, paid: boolean): PromoV24 {
  if (startedAt == null || !Number.isFinite(startedAt)) return { started: false, active: false, remainingMs: 0 };
  if (paid) return { started: true, active: false, remainingMs: 0 };
  const elapsed = Math.max(0, now - startedAt);
  const pos = elapsed % PERIOD_MS;
  if (pos < ON_MS) return { started: true, active: true, remainingMs: ON_MS - pos };
  return { started: true, active: false, remainingMs: 0 };
}

/** Should reaching the paywall start the promo? Only the first time, and only for a free learner. */
export function shouldStartPromoV24(startedAt: number | null, paid: boolean) {
  return !paid && (startedAt == null || !Number.isFinite(startedAt));
}

let v24Cache: { raw: string | null; value: number | null } = { raw: null, value: null };

export function readPromoV24Start(): number | null {
  if (typeof localStorage === "undefined") return null;
  const raw = localStorage.getItem(PROMO_V24_KEY);
  if (v24Cache.raw === raw) return v24Cache.value;
  const startedAt = raw ? Number(raw) : NaN;
  const value = Number.isFinite(startedAt) && startedAt > 0 ? startedAt : null;
  v24Cache = { raw, value };
  return value;
}

function subscribeV24(listener: () => void) {
  window.addEventListener(V24_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(V24_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function usePromoV24Start() {
  return useSyncExternalStore(subscribeV24, readPromoV24Start, () => null);
}

/**
 * Called when the learner reaches the package paywall (locked lesson past L1-7 Sinh nhật / package gate).
 * Records startedAt once. Returns true when this call started the promo (first time).
 */
export function reachPaywallV24(paid: boolean, now = Date.now()) {
  if (typeof localStorage === "undefined") return false;
  if (!shouldStartPromoV24(readPromoV24Start(), paid)) return false;
  localStorage.setItem(PROMO_V24_KEY, String(now));
  v24Cache = { raw: null, value: null };
  window.dispatchEvent(new Event(V24_EVENT));
  return true;
}

/* ---- Compact 3-package sheet (global, opened from the banner, the paywall or the profile card) ---- */

export type PackageSheetRequest = { open: boolean; selected: PackageId; gate: boolean };
let sheetState: PackageSheetRequest = { open: false, selected: DEFAULT_PACKAGE, gate: false };
const SHEET_EVENT = "cs-package-sheet";
const CLOSED_SHEET: PackageSheetRequest = { open: false, selected: DEFAULT_PACKAGE, gate: false };

export function openPackageSheet(selected: PackageId = DEFAULT_PACKAGE, gate = false) {
  sheetState = { open: true, selected, gate };
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SHEET_EVENT));
}

export function closePackageSheet() {
  if (!sheetState.open) return;
  sheetState = { ...sheetState, open: false };
  window.dispatchEvent(new Event(SHEET_EVENT));
}

function subscribeSheet(listener: () => void) {
  window.addEventListener(SHEET_EVENT, listener);
  return () => window.removeEventListener(SHEET_EVENT, listener);
}

export function usePackageSheetRequest() {
  return useSyncExternalStore(subscribeSheet, () => sheetState, () => CLOSED_SHEET);
}
