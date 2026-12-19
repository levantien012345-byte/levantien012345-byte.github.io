"use client";

import { useState } from "react";
import { countryForLanguage } from "@/lib/countries";
import { savePlayerProfile } from "@/lib/player-profile";
import { markBeginnerIntroPending } from "@/lib/beginner-intro";
import { unlockIntroAudio } from "@/lib/intro-audio";
import { useLocale, useText } from "@/i18n/locale";
import { LanguagePicker } from "./language-picker";
import { Mascot } from "./mascot";
import { Button } from "./ui/button";
import { AvatarPicker } from "./avatar-picker";
import { useLearning } from "./providers";

export function ProfileSetup({ onSaveName }: { onSaveName: (name: string) => void }) {
  const text = useText();
  const locale = useLocale();
  const [name, setName] = useState("");
  const { progress, setAvatar } = useLearning();
  const avatar = progress.avatar || "long";
  const ready = name.trim().length > 0;

  return (
    <div className="min-h-dvh bg-[linear-gradient(180deg,#c9eef2,#fff6ea)] px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-8">
      <Mascot className="h-20 w-20" />
      <h1 className="mt-3 text-3xl font-extrabold">{text("Tên của bạn")}</h1>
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
      <Button className="mt-4 w-full" disabled={!ready} onClick={() => { const next = name.trim(); unlockIntroAudio(); markBeginnerIntroPending(); onSaveName(next); savePlayerProfile({ name: next, country: countryForLanguage(locale) }); }}>
        {text("Tiếp tục")}
      </Button>
    </div>
  );
}
