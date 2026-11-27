"use client";

import { useSyncExternalStore } from "react";

/** 1 kim cương = 1.000đ. One 4-person room entry costs 20.000đ. */
export const DIAMOND_VND = 1000;
export const ROOM_ENTRY_DIAMONDS = 20;
export const ROOM_ENTRY_VND = ROOM_ENTRY_DIAMONDS * DIAMOND_VND;

export const DIAMOND_PACKS = [
  { id: "entry", diamonds: 20, priceLabel: "20.000đ" },
  { id: "small", diamonds: 60, priceLabel: "50.000đ" },
  { id: "large", diamonds: 150, priceLabel: "120.000đ" },
] as const;

const KEY = "tieulong.diamonds.v1";
const EVENT = "tieulong-diamonds";

type Wallet = { balance: number };
const EMPTY: Wallet = { balance: 0 };
let cache: { raw: string | null; value: Wallet } = { raw: null, value: EMPTY };

function read(): Wallet {
  const raw = localStorage.getItem(KEY);
  if (cache.raw === raw) return cache.value;
  const balance = Number(raw);
  const value = { balance: Number.isFinite(balance) && balance > 0 ? Math.floor(balance) : 0 };
  cache = { raw, value };
  return value;
}

function write(balance: number) {
  localStorage.setItem(KEY, String(balance));
  cache = { raw: null, value: EMPTY };
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

export function useDiamonds() {
  const wallet = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    balance: wallet.balance,
    add(amount: number) {
      write(read().balance + amount);
    },
    spend(amount: number) {
      const current = read().balance;
      if (current < amount) return false;
      write(current - amount);
      return true;
    },
  };
}
