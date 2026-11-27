"use client";

import { useSyncExternalStore } from "react";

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
