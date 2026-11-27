"use client";

import { useSyncExternalStore } from "react";

export type PlayerProfile = { name: string; country: string };

const KEY = "tieulong.profile.v1";
const EVENT = "tieulong-profile";
const EMPTY: PlayerProfile | null = null;

let cache: { raw: string | null; value: PlayerProfile | null } = { raw: null, value: null };

function read(): PlayerProfile | null {
  const raw = localStorage.getItem(KEY);
  if (cache.raw === raw) return cache.value;
  if (!raw) {
    cache = { raw, value: null };
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const name = parsed.name?.trim() ?? "";
    const country = parsed.country?.toUpperCase() ?? "";
    const value = name && /^[A-Z]{2}$/.test(country) ? { name, country } : null;
    cache = { raw, value };
    return value;
  } catch {
    cache = { raw, value: null };
    return null;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

export function savePlayerProfile(profile: PlayerProfile) {
  localStorage.setItem(KEY, JSON.stringify({ name: profile.name.trim(), country: profile.country.toUpperCase() }));
  cache = { raw: null, value: null };
  window.dispatchEvent(new Event(EVENT));
}

export function usePlayerProfile() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
