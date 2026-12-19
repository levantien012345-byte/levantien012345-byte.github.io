"use client";

import type { FaceId } from "@/lib/chat-script";
import { useText } from "@/i18n/locale";

/** v2 section 5: every virtual practice partner is labelled. Real-person rooms never show virtual partners. */
export function NotRealBadge({ className = "" }: { className?: string }) {
  const text = useText();
  return <span data-not-real className={`inline-flex items-center rounded-full bg-[#fff1cc] px-2 py-0.5 text-[11px] font-extrabold text-[#8a5a00] ${className}`}>🤖 {text("Không phải người thật")}</span>;
}

const SKIN: Record<FaceId, { bg: string; ear: string; body: string }> = {
  dragon: { bg: "#e23d2b", ear: "#f0b429", body: "#fff6ee" },
  fox: { bg: "#f4a261", ear: "#e76f51", body: "#fff7f0" },
  panda: { bg: "#f4f1ea", ear: "#2a1b14", body: "#fff" },
  rabbit: { bg: "#f7c1d8", ear: "#f48fb1", body: "#fff5f8" },
  cat: { bg: "#f2c14e", ear: "#e09f3e", body: "#fffaf0" },
  owl: { bg: "#8d6e63", ear: "#5d4037", body: "#fff8f2" },
  bear: { bg: "#c68642", ear: "#8d5524", body: "#fff6ec" },
};

export function ChatFace({
  face,
  size = 56,
  speaking = false,
  crown = false,
  label,
}: {
  face: FaceId;
  size?: number;
  speaking?: boolean;
  crown?: boolean;
  label?: string;
}) {
  const tone = SKIN[face];
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label} translate="no" data-no-translate>
      {speaking ? <span className="chat-pulse absolute inset-0 rounded-full border-4 border-[#7c5cbf]" /> : null}
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
        <circle cx="32" cy="34" r="22" fill={tone.bg} />
        {face === "rabbit" ? (
          <>
            <ellipse cx="18" cy="16" rx="6" ry="14" fill={tone.ear} />
            <ellipse cx="46" cy="16" rx="6" ry="14" fill={tone.ear} />
          </>
        ) : (
          <>
            <circle cx="16" cy="18" r="8" fill={tone.ear} />
            <circle cx="48" cy="18" r="8" fill={tone.ear} />
          </>
        )}
        <circle cx="24" cy="34" r="3.2" fill="#2a1b14" />
        <circle cx="40" cy="34" r="3.2" fill="#2a1b14" />
        <circle cx="25" cy="33" r="1" fill="#fff" />
        <circle cx="41" cy="33" r="1" fill="#fff" />
        <ellipse cx="32" cy="42" rx="4" ry="2.4" fill="#e23d2b" opacity="0.85" />
        {face === "dragon" ? <path d="M22 18c4-8 16-8 20 0" fill="none" stroke={tone.ear} strokeWidth="3" strokeLinecap="round" /> : null}
        {face === "panda" ? (
          <>
            <ellipse cx="22" cy="34" rx="7" ry="8" fill="#2a1b14" />
            <ellipse cx="42" cy="34" rx="7" ry="8" fill="#2a1b14" />
            <circle cx="23" cy="34" r="2.2" fill="#fff" />
            <circle cx="41" cy="34" r="2.2" fill="#fff" />
          </>
        ) : null}
      </svg>
      {crown ? (
        <svg className="absolute -top-2 left-1/2 -translate-x-1/2" width="22" height="14" viewBox="0 0 22 14" aria-hidden>
          <path d="M1 12 L4 4 L8 9 L11 2 L14 9 L18 4 L21 12 Z" fill="#f0b429" stroke="#c98412" strokeWidth="1" />
        </svg>
      ) : null}
    </span>
  );
}
