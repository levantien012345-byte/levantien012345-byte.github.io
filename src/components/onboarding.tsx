"use client";

import { useMemo, useState } from "react";
import { countryOptions } from "@/lib/countries";
import { savePlayerProfile } from "@/lib/player-profile";
import { requestReminderPermission, saveReminders, type ReminderChoice } from "@/lib/reminders";
import { useLocale, useText } from "@/i18n/locale";
import { LanguagePicker } from "./language-picker";
import { Mascot } from "./mascot";
import { Button } from "./ui/button";
import { AvatarPicker } from "./avatar-picker";
import { useLearning } from "./providers";

const DAY_KEYS = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"] as const;

export function ProfileSetup({ onSaveName }: { onSaveName: (name: string) => void }) {
  const text = useText();
  const locale = useLocale();
  const countries = useMemo(() => countryOptions(locale), [locale]);
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("VN");
  const { progress, setAvatar } = useLearning();
  const avatar = progress.avatar || "long";
  const filtered = countries.filter((item) => item.name.toLowerCase().includes(query.trim().toLowerCase()) || item.code.toLowerCase().includes(query.trim().toLowerCase()));
  const ready = name.trim().length > 0 && /^[A-Z]{2}$/.test(country);

  return (
    <div className="min-h-dvh bg-[linear-gradient(180deg,#c9eef2,#fff6ea)] px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-8">
      <Mascot className="h-20 w-20" />
      <h1 className="mt-3 text-3xl font-extrabold">{text("Tên và quốc gia")}</h1>
      <p className="mt-1 text-sm leading-6 text-soft">{text("Cờ quốc gia hiện cạnh ảnh của bạn trong phòng nói và bảng xếp hạng.")}</p>
      <section className="mt-4">
        <h2 className="text-sm font-extrabold">{text("Ngôn ngữ")}</h2>
        <LanguagePicker />
      </section>
      <label className="mt-4 block text-sm font-extrabold" htmlFor="player-name">
        {text("Tên hiển thị")}
        <input id="player-name" value={name} maxLength={24} onChange={(event) => setName(event.target.value)} className="mt-1 h-12 w-full rounded-2xl border border-line bg-white px-3 text-base font-bold" />
      </label>
      <section className="mt-4">
        <h2 className="text-sm font-extrabold">{text("Ảnh đại diện")}</h2>
        <p className="mt-0.5 text-xs text-soft">{text("Chọn một ảnh có sẵn hoặc chọn ảnh từ thư viện. Bạn đổi lại được trong mục Cá nhân.")}</p>
        <div className="mt-2">
          <AvatarPicker avatar={avatar} onPickSystem={setAvatar} preview />
        </div>
      </section>
      <label className="mt-3 block text-sm font-extrabold" htmlFor="country-search">
        {text("Quốc gia")}
        <input id="country-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={text("Tìm quốc gia")} className="mt-1 h-12 w-full rounded-2xl border border-line bg-white px-3 text-base" />
      </label>
      <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto rounded-2xl bg-white p-2" aria-label={text("Quốc gia")}>
        {filtered.map((item) => (
          <li key={item.code}>
            <button type="button" className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-bold hover:bg-[#fff1e6] ${item.code === country ? "bg-[#ffe1d6]" : ""}`} onClick={() => setCountry(item.code)} aria-pressed={item.code === country}>
              <span className="text-xl" aria-hidden>{item.flag}</span>
              {item.name}
            </button>
          </li>
        ))}
      </ul>
      <Button className="mt-4 w-full" disabled={!ready} onClick={() => { const next = name.trim(); onSaveName(next); savePlayerProfile({ name: next, country }); }}>
        {text("Tiếp tục")}
      </Button>
    </div>
  );
}

export function ReminderPrompt({ onDone }: { onDone: () => void }) {
  const text = useText();
  const [choice, setChoice] = useState<ReminderChoice>({ status: "off", days: [1, 2, 3, 4, 5], time: "20:00", lastFired: "" });
  const [asking, setAsking] = useState(true);

  return (
    <div className="min-h-dvh bg-paper px-6 pt-[max(2rem,env(safe-area-inset-top))]">
      <Mascot mood="think" className="h-20 w-20" />
      <h1 className="mt-3 text-3xl font-extrabold">{text("Nhắc học")}</h1>
      <p className="mt-1 text-sm leading-6 text-soft">{text("Bạn có muốn được nhắc học không? Chọn ngày và giờ. Có thể đổi sau ở Cá nhân.")}</p>
      {asking ? (
        <div className="mt-4 grid gap-2">
          <Button onClick={() => setAsking(false)}>{text("Có, nhắc tôi")}</Button>
          <Button variant="outline" onClick={() => { saveReminders({ status: "off", days: [], time: "20:00", lastFired: "" }); onDone(); }}>{text("Không, cảm ơn")}</Button>
        </div>
      ) : (
        <ReminderFields choice={choice} onChange={setChoice} onSave={() => { void requestReminderPermission(); saveReminders({ ...choice, status: "on" }); onDone(); }} />
      )}
    </div>
  );
}

export function ReminderFields({ choice, onChange, onSave }: { choice: ReminderChoice; onChange: (next: ReminderChoice) => void; onSave: () => void }) {
  const text = useText();
  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        {DAY_KEYS.map((label, index) => {
          const on = choice.days.includes(index);
          return (
            <button key={label} type="button" className={`h-10 rounded-full px-3 text-sm font-extrabold ${on ? "bg-cinnabar text-white" : "bg-white"}`} aria-pressed={on} onClick={() => onChange({ ...choice, days: on ? choice.days.filter((day) => day !== index) : [...choice.days, index].sort() })}>
              {text(label)}
            </button>
          );
        })}
      </div>
      <label className="mt-3 block text-sm font-extrabold" htmlFor="remind-time">
        {text("Giờ nhắc")}
        <input id="remind-time" type="time" value={choice.time} onChange={(event) => onChange({ ...choice, time: event.target.value })} className="mt-1 h-12 w-full rounded-2xl border border-line bg-white px-3 text-base" />
      </label>
      <Button className="mt-4 w-full" disabled={choice.days.length === 0} onClick={onSave}>{text("Lưu nhắc học")}</Button>
    </div>
  );
}
