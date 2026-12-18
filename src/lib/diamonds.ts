"use client";

import { useSyncExternalStore } from "react";
import { vipForSpend } from "./rank";

/** 1 kim cương = 1.000đ. One 4-person room entry costs 20.000đ. */
export const DIAMOND_VND = 1000;
export const ROOM_ENTRY_DIAMONDS = 20;
export const ROOM_ENTRY_VND = ROOM_ENTRY_DIAMONDS * DIAMOND_VND;

export const DIAMOND_PACKS = [
  { id: "entry", diamonds: 20, vnd: 20_000, priceLabel: "20.000đ" },
  { id: "small", diamonds: 60, vnd: 50_000, priceLabel: "50.000đ" },
  { id: "large", diamonds: 150, vnd: 120_000, priceLabel: "120.000đ" },
] as const;

const KEY = "tieulong.diamonds.v1";
const SPEND_KEY = "tieulong.diamond-spend-vnd.v1";
const EVENT = "tieulong-diamonds";

type Wallet = { balance: number; spendVnd: number };
const EMPTY: Wallet = { balance: 0, spendVnd: 0 };
let cache: { raw: string; value: Wallet } = { raw: "", value: EMPTY };

export function readDiamondSpend(): number {
  if (typeof window === "undefined") return 0;
  try {
    const n = Number(localStorage.getItem(SPEND_KEY));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function addDiamondSpend(vnd: number) {
  if (typeof window === "undefined" || !Number.isFinite(vnd) || vnd <= 0) return;
  try {
    const next = readDiamondSpend() + Math.floor(vnd);
    localStorage.setItem(SPEND_KEY, String(next));
    cache = { raw: "", value: EMPTY };
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // ignore storage errors
  }
}

function readWallet(): Wallet {
  const rawBal = localStorage.getItem(KEY) ?? "";
  const rawSpend = localStorage.getItem(SPEND_KEY) ?? "";
  const sig = rawBal + "|" + rawSpend;
  if (cache.raw === sig) return cache.value;
  const balance = Number(rawBal);
  const spendVnd = Number(rawSpend);
  const value: Wallet = {
    balance: Number.isFinite(balance) && balance > 0 ? Math.floor(balance) : 0,
    spendVnd: Number.isFinite(spendVnd) && spendVnd > 0 ? Math.floor(spendVnd) : 0,
  };
  cache = { raw: sig, value };
  return value;
}

function writeBalance(balance: number) {
  localStorage.setItem(KEY, String(Math.max(0, Math.floor(balance))));
  cache = { raw: "", value: EMPTY };
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

export function useDiamonds() {
  const wallet = useSyncExternalStore(subscribe, readWallet, () => EMPTY);
  const vip = vipForSpend(wallet.spendVnd);
  return {
    balance: wallet.balance,
    spendVnd: wallet.spendVnd,
    vip: vip.level,
    vipStatus: vip,
    add(amount: number, spendVnd = 0) {
      writeBalance(readWallet().balance + amount);
      if (spendVnd > 0) addDiamondSpend(spendVnd);
    },
    addSpend(vnd: number) {
      addDiamondSpend(vnd);
    },
    spend(amount: number) {
      const current = readWallet().balance;
      if (current < amount) return false;
      writeBalance(current - amount);
      return true;
    },
  };
}
