"use client";

import { useEffect, useState } from "react";
import { nodesInLevel, visualState } from "@/lib/course";
import { UNLOCK_ALL } from "@/lib/unlock";
import { createVoiceBackend, type VoiceSession } from "@/lib/voice-room";
import { useLocale, useText } from "@/i18n/locale";
import { countryForLanguage, flagEmoji } from "@/lib/countries";
import { XU_UNLOCK } from "@/lib/unlock";
import { MOCK_PURCHASES } from "@/lib/purchase";
import { usePlayerProfile } from "@/lib/player-profile";
import { useStorePrices } from "@/lib/use-store-prices";
import { ScreenHeader, useLearning } from "./providers";

const backend = createVoiceBackend();

function secondsLeft(session: VoiceSession) {
  return Math.max(0, Math.ceil((session.endsAt - Date.now()) / 1000));
}

export function VoiceMatch() {
  const text = useText();
  const locale = useLocale();
  const price = useStorePrices();
  const player = usePlayerProfile();
  const { progress, premium } = useLearning();
  const level3 = nodesInLevel(3);
  const open = UNLOCK_ALL || (level3.length > 0 && level3.every((node) => visualState(node, level3, progress, premium) === "done"));
  const [phase, setPhase] = useState<"idle" | "matching" | "live">("idle");
  const [session, setSession] = useState<VoiceSession | null>(null);
  const [left, setLeft] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!session) return;
    const id = window.setInterval(() => setLeft(secondsLeft(session)), 1000);
    return () => window.clearInterval(id);
  }, [session]);

  async function match() {
    if (!open) return;
    setPhase("matching");
    setNote("");
    const next = await backend.match();
    setSession(next);
    setLeft(secondsLeft(next));
    setPhase("live");
  }

  async function extend() {
    if (!session) return;
    const next = await backend.extend(session);
    setSession(next);
    setLeft(secondsLeft(next));
    setNote(MOCK_PURCHASES ? "Thêm 15 phút với cùng một người. Bản thử không trừ 30.000đ." : "Thêm 15 phút với cùng một người.");
  }

  async function flower() {
    if (!session) return;
    setNote(await backend.sendFlower(session));
  }

  const clock = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;

  return (
    <div>
      <ScreenHeader title="Ghép nhóm" back="/tro-chuyen/" />
      <div className="px-4 pb-8">
        <p className="text-sm text-soft">{text("Mỗi lượt nói 15 phút.")}</p>
        {open ? null : (
          <p className="mt-3 rounded-2xl bg-[#fff4d8] px-3 py-3 text-sm leading-6">
            {text(XU_UNLOCK ? "Phòng mở sau khi học xong cấp 3. Hiện chỉ có phòng mô phỏng, chưa có người thật." : "Phòng mở sau khi học xong cấp 3. Cấp 3 cần gói trả phí. Âm thanh thật cần máy chủ WebRTC (LiveKit hoặc Daily). Hiện chỉ ghép giả lập trên máy này.")}
          </p>
        )}
        {phase !== "live" ? (
          <button type="button" className="mt-4 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white disabled:opacity-50" disabled={!open || phase === "matching"} onClick={() => void match()}>
            {phase === "matching" ? text("Đang ghép...") : text("Ghép ngẫu nhiên")}
          </button>
        ) : (
          <div className="card mt-4 p-4 text-center">
            <p className="text-xs font-extrabold text-soft" data-no-translate>{player ? `${flagEmoji(countryForLanguage(locale))} ${progress.name}` : progress.name} · {text("Đang nói với")}</p>
            <p className="mt-1 text-2xl font-extrabold">{session?.partnerName}</p>
            <p className="mt-2 text-4xl font-extrabold tabular-nums">{clock}</p>
            <p className="mt-2 text-sm text-soft">{text(MOCK_PURCHASES ? "Micro hai chiều chưa nối. Cần LIVEKIT_URL, LIVEKIT_API_KEY và LIVEKIT_API_SECRET trên máy chủ, rồi NEXT_PUBLIC_VOICE_ROOM_URL trỏ tới endpoint phát token." : "Đây là phòng nói mô phỏng, chưa có người thật. Bạn vẫn có thể tập nói theo.")}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" className="rounded-2xl bg-white py-3 text-sm font-extrabold" onClick={() => void extend()}>{MOCK_PURCHASES ? text("+15 phút · {price}", { price: price("voice-extend") }) : text("+15 phút")}</button>
              <button type="button" className="rounded-2xl bg-white py-3 text-sm font-extrabold" onClick={() => void flower()}>{MOCK_PURCHASES ? text("Tặng hoa · {price}", { price: price("voice-flower") }) : text("Tặng hoa")}</button>
            </div>
          </div>
        )}
        {note ? <p className="mt-3 text-sm font-bold text-jade">{text(note)}</p> : null}
      </div>
    </div>
  );
}
