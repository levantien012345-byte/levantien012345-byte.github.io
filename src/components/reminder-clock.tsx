"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { dateKey } from "@/lib/learn";
import { isIos, isStandalone, reminderDue, saveReminders, showStudyNotification, useReminders } from "@/lib/reminders";
import { useText } from "@/i18n/locale";

export function ReminderClock() {
  const text = useText();
  const choice = useReminders();
  const [banner, setBanner] = useState("");

  useEffect(() => {
    if (!choice || choice.status !== "on") return;
    const tick = () => {
      const now = new Date();
      const today = dateKey(now);
      if (!reminderDue(choice, now, today)) return;
      const title = text("Đến giờ học Chinese SayHi");
      const body = text("Mở một bài ngắn hôm nay.");
      void showStudyNotification(title, body).then((shown) => {
        if (!shown) setBanner(text("Đến giờ học rồi. Mở một bài ngắn hôm nay."));
      });
      saveReminders({ ...choice, lastFired: today });
    };
    tick();
    const id = window.setInterval(tick, 20000);
    return () => window.clearInterval(id);
  }, [choice, text]);

  if (!banner) return null;
  return (
    <button type="button" className="mx-3 mt-2 block w-[calc(100%-1.5rem)] rounded-2xl bg-jade px-3 py-2 text-left text-sm font-extrabold text-white" onClick={() => setBanner("")}>
      {banner}
      {isIos() && !isStandalone() ? <span className="mt-1 block text-xs font-bold text-white/80">{text("Trên iPhone, thêm Chinese SayHi vào Màn hình chính (iOS 16.4 trở lên) thì thông báo mới hiện khi app đóng.")}</span> : null}
    </button>
  );
}

export function IosReminderHint() {
  const text = useText();
  const show = useSyncExternalStore(() => () => undefined, () => isIos() && !isStandalone(), () => false);
  if (!show) return null;
  return <p className="mt-2 text-xs leading-5 text-soft">{text("Trên iPhone, thêm Chinese SayHi vào Màn hình chính (iOS 16.4 trở lên) thì thông báo mới hiện khi app đóng.")}</p>;
}
