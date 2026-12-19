"use client";

import { useSyncExternalStore } from "react";

/**
 * v30: 3-step Beginner Foundation Intro.
 *
 * A separate localStorage key (not a progress field) so cloud backup/restore of progress never changes it.
 * - New users: ProfileSetup writes "pending" together with the profile, so the intro shows right after.
 * - Existing users (profile saved before v30): no key at all, so they are never sent back; they can reopen
 *   the intro from Profile ("Xem lại hướng dẫn nền tảng").
 * Finishing or skipping writes "done".
 */
export const BEGINNER_INTRO_KEY = "tieulong.beginner-intro.v1";
const EVENT = "tieulong-beginner-intro";

export type BeginnerIntroState = "pending" | "done" | null;

function read(): BeginnerIntroState {
  try {
    const raw = localStorage.getItem(BEGINNER_INTRO_KEY);
    return raw === "pending" || raw === "done" ? raw : null;
  } catch {
    return null;
  }
}

function write(value: "pending" | "done") {
  try {
    localStorage.setItem(BEGINNER_INTRO_KEY, value);
  } catch {
    // Storage unavailable: the intro simply does not show automatically.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Called by ProfileSetup when a brand-new learner saves their name. */
export function markBeginnerIntroPending() {
  write("pending");
}

export function markBeginnerIntroDone() {
  write("done");
}

// Reopening from Profile is in memory only.
let reviewOpen = false;

export function openBeginnerIntro() {
  reviewOpen = true;
  window.dispatchEvent(new Event(EVENT));
}

export function closeBeginnerIntro() {
  reviewOpen = false;
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function useBeginnerIntroState() {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function useBeginnerIntroReview() {
  return useSyncExternalStore(subscribe, () => reviewOpen, () => false);
}
