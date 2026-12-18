"use client";

import { useSyncExternalStore } from "react";

export type ProfilePrivacy = {
  hideLevel: boolean;
  hideStudy: boolean;
};

const KEY = "tieulong.profile-privacy.v1";
const EVENT = "tieulong-profile-privacy";
const DEFAULT: ProfilePrivacy = { hideLevel: false, hideStudy: false };
let cache: { raw: string | null; value: ProfilePrivacy } = { raw: null, value: DEFAULT };

export function readProfilePrivacy(): ProfilePrivacy {
  if (typeof window === "undefined") return DEFAULT;
  try {
    const raw = localStorage.getItem(KEY);
    if (cache.raw === raw) return cache.value;
    if (!raw) {
      cache = { raw, value: DEFAULT };
      return DEFAULT;
    }
    const parsed = JSON.parse(raw) as Partial<ProfilePrivacy>;
    const value: ProfilePrivacy = {
      hideLevel: Boolean(parsed?.hideLevel),
      hideStudy: Boolean(parsed?.hideStudy),
    };
    cache = { raw, value };
    return value;
  } catch {
    return DEFAULT;
  }
}

export function writeProfilePrivacy(next: ProfilePrivacy) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ hideLevel: Boolean(next.hideLevel), hideStudy: Boolean(next.hideStudy) }));
    cache = { raw: null, value: DEFAULT };
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // ignore storage errors
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function useProfilePrivacy() {
  const value = useSyncExternalStore(subscribe, readProfilePrivacy, () => DEFAULT);
  return {
    ...value,
    setHideLevel(hideLevel: boolean) {
      writeProfilePrivacy({ ...readProfilePrivacy(), hideLevel });
    },
    setHideStudy(hideStudy: boolean) {
      writeProfilePrivacy({ ...readProfilePrivacy(), hideStudy });
    },
  };
}
