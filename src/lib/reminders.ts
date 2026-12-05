"use client";

import { useSyncExternalStore } from "react";

export type ReminderChoice = {
  status: "off" | "on";
  days: number[];
  time: string;
  lastFired: string;
};

const KEY = "tieulong.reminders.v1";
const EVENT = "tieulong-reminders";

let cache: { raw: string | null; value: ReminderChoice | null } = { raw: null, value: null };

function read(): ReminderChoice | null {
  const raw = localStorage.getItem(KEY);
  if (cache.raw === raw) return cache.value;
  if (!raw) {
    cache = { raw, value: null };
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<ReminderChoice>;
    if (parsed.status !== "on" && parsed.status !== "off") {
      cache = { raw, value: null };
      return null;
    }
    const value: ReminderChoice = {
      status: parsed.status,
      days: Array.isArray(parsed.days) ? parsed.days.filter((day) => day >= 0 && day <= 6) : [],
      time: /^\d{2}:\d{2}$/.test(parsed.time ?? "") ? parsed.time! : "20:00",
      lastFired: parsed.lastFired ?? "",
    };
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

export function saveReminders(choice: ReminderChoice) {
  localStorage.setItem(KEY, JSON.stringify(choice));
  cache = { raw: null, value: null };
  window.dispatchEvent(new Event(EVENT));
}

export function useReminders() {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function reminderDue(choice: ReminderChoice, now = new Date(), today = "") {
  if (choice.status !== "on" || choice.days.length === 0) return false;
  if (choice.lastFired === today) return false;
  if (!choice.days.includes(now.getDay())) return false;
  const [hour, minute] = choice.time.split(":").map(Number);
  const current = now.getHours() * 60 + now.getMinutes();
  return current >= hour * 60 + minute;
}

export function isIos() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent);
}

export function isStandalone() {
  const ios = "standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return ios || window.matchMedia("(display-mode: standalone)").matches;
}

export async function requestReminderPermission() {
  if (!("Notification" in window)) return "unsupported" as const;
  const result = await Notification.requestPermission();
  return result;
}

export async function showStudyNotification(title: string, body: string) {
  if (!("Notification" in window) || Notification.permission !== "granted") return false;
  const registration = await navigator.serviceWorker?.getRegistration();
  if (registration) {
    await registration.showNotification(title, { body, icon: "/icons/icon-192.png?v=panda", lang: document.documentElement.lang });
    return true;
  }
  new Notification(title, { body, icon: "/icons/icon-192.png?v=panda" });
  return true;
}
