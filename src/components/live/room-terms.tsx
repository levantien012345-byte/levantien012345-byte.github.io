"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useText } from "@/i18n/locale";
import { isLevelFinished } from "@/lib/unlock-xu";
import { LIVE_ROOMS_READY, NAME_MAX, ROOMS_GATE_LEVEL, ROOMS_LEVEL_GATE } from "@/lib/live/config";
import { cleanName } from "@/lib/live/moderation";
import { useLearning } from "../providers";
import { ExitButton } from "../exit-button";

const TERMS_KEY = "tieulong.room-terms.v1";
const TERMS_EVENT = "tieulong-room-terms";

/** Sentences of the room rules (EULA). Also shown on /tro-chuyen/dieu-khoan/. */
export const ROOM_RULES = [
  "Phòng trò chuyện có người thật. Bạn nói chuyện bằng giọng nói và tin nhắn với người học khác.",
  "Không chấp nhận nội dung phản cảm hay người dùng quấy rối: không chửi tục, xúc phạm, quấy rối, nội dung tình dục, bạo lực, thù ghét, lừa đảo, quảng cáo, chia sẻ thông tin cá nhân hay đường link.",
  "Lời tục và đường link bị tự động che. Bạn có thể báo cáo hoặc chặn bất kỳ ai. Người bị chặn sẽ bị ẩn tin nhắn và tắt tiếng trên máy bạn.",
  "Chúng tôi xem các báo cáo trong vòng 24 giờ, gỡ nội dung vi phạm và cấm vĩnh viễn người vi phạm khỏi phòng trò chuyện.",
  "Giọng nói đi thẳng giữa các máy, không được ghi lại. Tin nhắn được lưu tạm trên máy chủ để hiện trong phòng và để xem xét khi có báo cáo.",
  "Các quy định này cũng áp dụng cho Bạn bè, tin nhắn và Khoảnh khắc. Bạn xóa được bài, bình luận và tin nhắn của mình bất cứ lúc nào. Người bị chặn không thấy bài của bạn và không nhắn tin được cho bạn.",
  "Phòng dành cho người từ 13 tuổi trở lên.",
];

function readAccepted() {
  return typeof localStorage !== "undefined" && localStorage.getItem(TERMS_KEY) === "1";
}

export function useRoomTermsAccepted() {
  return useSyncExternalStore(
    (listener) => {
      window.addEventListener(TERMS_EVENT, listener);
      return () => window.removeEventListener(TERMS_EVENT, listener);
    },
    readAccepted,
    () => false,
  );
}

function accept() {
  localStorage.setItem(TERMS_KEY, "1");
  window.dispatchEvent(new Event(TERMS_EVENT));
}

export function RoomRulesList() {
  const text = useText();
  return (
    <ul className="space-y-2 text-sm leading-6">
      {ROOM_RULES.map((rule) => (
        <li key={rule} className="flex gap-2"><span aria-hidden>•</span><span>{text(rule)}</span></li>
      ))}
    </ul>
  );
}

/**
 * Everything that must be true before a person enters a real room:
 * the server is configured, the optional level gate, and the rules accepted once with a clean display name.
 */
export function RoomGate({ children }: { children: ReactNode }) {
  const text = useText();
  const { progress, setName } = useLearning();
  const accepted = useRoomTermsAccepted();
  const [agree, setAgree] = useState(false);
  const [name, setDraft] = useState(progress.name);
  const [error, setError] = useState("");
  const [rulesOpen, setRulesOpen] = useState(false);

  if (!LIVE_ROOMS_READY) {
    return (
      <Shell>
        <h1 className="text-xl font-extrabold">{text("Phòng trò chuyện sắp mở")}</h1>
        <p className="mt-2 text-sm leading-6 text-soft">{text("Máy chủ phòng trò chuyện chưa được bật trên bản này. Bạn vẫn học bình thường.")}</p>
      </Shell>
    );
  }
  if (ROOMS_LEVEL_GATE && !isLevelFinished(progress, ROOMS_GATE_LEVEL)) {
    return (
      <Shell>
        <h1 className="text-xl font-extrabold">{text("Học xong cấp {n} để vào phòng", { n: ROOMS_GATE_LEVEL })}</h1>
        <p className="mt-2 text-sm leading-6 text-soft">{text("Phòng trò chuyện mở cho người đã học xong cấp {n}.", { n: ROOMS_GATE_LEVEL })}</p>
      </Shell>
    );
  }
  if (accepted && cleanName(progress.name)) return <>{children}</>;

  return (
    <Shell>
      <h1 className="text-xl font-extrabold">{text("Quy định phòng trò chuyện")}</h1>
      <p className="mt-1 text-sm text-soft">{text("Phòng dành cho người học thật từ 13 tuổi trở lên. Tôn trọng mọi người và giữ nội dung lành mạnh.")}</p>
      <div className="mt-3 rounded-2xl border border-line bg-[#fffbf5]">
        <button
          type="button"
          aria-expanded={rulesOpen}
          onClick={() => setRulesOpen((open) => !open)}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-extrabold text-ink"
        >
          <span>{rulesOpen ? text("Thu gọn quy định") : text("Xem quy định phòng trò chuyện")}</span>
          <span className="text-xs text-soft" aria-hidden>{rulesOpen ? "▴" : "▾"}</span>
        </button>
        {rulesOpen ? (
          <div className="max-h-56 overflow-y-auto border-t border-line px-4 py-3">
            <RoomRulesList />
          </div>
        ) : null}
      </div>
      <label className="mt-4 block text-sm font-extrabold" htmlFor="room-name">{text("Tên hiển thị trong phòng")}</label>
      <input id="room-name" value={name} maxLength={NAME_MAX} onChange={(event) => { setDraft(event.target.value); setError(""); }} className="mt-2 h-12 w-full rounded-2xl border border-line bg-white px-3" />
      {error ? <p className="mt-1 text-sm font-bold text-cinnabar">{error}</p> : null}
      <label className="mt-4 flex items-start gap-3 text-sm font-bold">
        <input type="checkbox" className="mt-1 h-5 w-5" checked={agree} onChange={(event) => setAgree(event.target.checked)} />
        <span>{text("Tôi đồng ý với quy định và Điều khoản sử dụng. Tôi hiểu nội dung phản cảm và hành vi quấy rối không được chấp nhận.")}</span>
      </label>
      <Link href="/tro-chuyen/dieu-khoan/" className="mt-2 block text-sm font-extrabold text-cinnabar">{text("Đọc Điều khoản sử dụng")}</Link>
      <button
        type="button"
        disabled={!agree}
        className="mt-4 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white disabled:opacity-40"
        onClick={() => {
          const clean = cleanName(name, NAME_MAX);
          if (!clean) {
            setError(text("Tên này không dùng được. Bạn chọn tên khác nhé."));
            return;
          }
          if (clean !== progress.name) setName(clean);
          accept();
        }}
      >
        {text("Đồng ý và vào phòng")}
      </button>
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-[#fff8f3] px-4 pt-[max(0.8rem,env(safe-area-inset-top))] pb-10">
      <ExitButton href="/tro-chuyen/" />
      <section className="card mt-4 p-5">{children}</section>
    </div>
  );
}
