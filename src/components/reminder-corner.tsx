"use client";

import { useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { useLocale, useText } from "@/i18n/locale";
import { requestReminderPermission, saveReminders, useReminders, type ReminderChoice } from "@/lib/reminders";
import { IosReminderHint } from "./reminder-clock";

const DAY_KEYS = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"] as const;
const DEFAULT: ReminderChoice = { status: "off", days: [1, 2, 3, 4, 5], time: "20:00", lastFired: "" };

/**
 * v19: study reminders live only here, as a small card in the top-right corner of Cá nhân.
 * Collapsed it is a small bell chip (with the time when reminders are on); tapping it opens
 * the on/off switch, the days and the time. Nothing asks about reminders on first launch.
 */
export function ReminderCorner() {
  const text = useText();
  const locale = useLocale();
  // Short day names in the chosen language (4 Jan 2026 is a Sunday).
  const shortDay = (index: number) => {
    try {
      return new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 0, 4 + index)));
    } catch {
      return String(index);
    }
  };
  const saved = useReminders();
  const choice = saved ?? DEFAULT;
  const on = choice.status === "on";
  const [open, setOpen] = useState(false);
  const days = choice.days.length ? choice.days : DEFAULT.days;

  return (
    <div className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-20 flex flex-col items-end" id="nhac-hoc">
      <button
        type="button"
        className={`flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-extrabold shadow-sm ${on ? "bg-cinnabar text-white" : "bg-white text-soft"}`}
        aria-expanded={open}
        aria-label={text("Nhắc học")}
        onClick={() => setOpen((value) => !value)}
      >
        {on ? <Bell className="h-4 w-4" aria-hidden /> : <BellOff className="h-4 w-4" aria-hidden />}
        <span>{on ? choice.time : text("Nhắc học")}</span>
      </button>
      {open ? (
        <div className="mt-2 w-60 rounded-2xl bg-white p-3 shadow-lg ring-1 ring-line" role="dialog" aria-label={text("Nhắc học")}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-extrabold">{text("Nhắc học")}</p>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              className={`relative h-6 w-11 rounded-full transition-colors ${on ? "bg-cinnabar" : "bg-[#e6d3c3]"}`}
              aria-label={text(on ? "Tắt nhắc học" : "Bật nhắc học")}
              onClick={() => {
                if (on) saveReminders({ ...choice, status: "off" });
                else {
                  void requestReminderPermission();
                  saveReminders({ ...choice, status: "on", days });
                }
              }}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[1.375rem]" : "left-0.5"}`} />
            </button>
          </div>
          {on ? (
            <>
              <div className="mt-2 grid grid-cols-7 gap-1">
                {DAY_KEYS.map((_, index) => {
                  const picked = choice.days.includes(index);
                  return (
                    <button
                      key={index}
                      type="button"
                      aria-label={text(DAY_KEYS[index])}
                      aria-pressed={picked}
                      className={`h-8 rounded-lg text-[11px] font-extrabold ${picked ? "bg-cinnabar text-white" : "bg-[#fff1e6] text-soft"}`}
                      onClick={() => {
                        const next = picked ? choice.days.filter((day) => day !== index) : [...choice.days, index].sort();
                        if (next.length === 0) return;
                        saveReminders({ ...choice, days: next });
                      }}
                    >
                      {shortDay(index)}
                    </button>
                  );
                })}
              </div>
              <label className="mt-2 block text-xs font-extrabold" htmlFor="remind-time-corner">
                {text("Giờ nhắc")}
                <input
                  id="remind-time-corner"
                  type="time"
                  value={choice.time}
                  onChange={(event) => {
                    if (/^\d{2}:\d{2}$/.test(event.target.value)) saveReminders({ ...choice, time: event.target.value });
                  }}
                  className="mt-1 h-10 w-full rounded-xl border border-line bg-white px-2 text-sm"
                />
              </label>
              <IosReminderHint />
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
