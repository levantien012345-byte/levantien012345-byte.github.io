"use client";

import Link from "next/link";
import { ChevronLeft, X } from "lucide-react";
import { useText } from "@/i18n/locale";

/** Shared top-left exit control: 44px white circle, dark icon, visible on every immersive screen. Works in the native app (plain link/button, no browser back needed). */
export const EXIT_CLASS = "grid h-11 w-11 shrink-0 place-items-center rounded-full border border-ink/15 bg-white text-ink shadow-md active:scale-95";

export function ExitButton({ href, onClick, icon = "back", className = "" }: { href?: string; onClick?: (event: { preventDefault: () => void }) => void; icon?: "back" | "close"; className?: string }) {
  const text = useText();
  const label = text(icon === "close" ? "Thoát" : "Quay lại");
  const glyph = icon === "close" ? <X className="h-6 w-6" strokeWidth={2.6} /> : <ChevronLeft className="h-7 w-7" strokeWidth={2.6} />;
  const cls = `${EXIT_CLASS} ${className}`;
  if (href) {
    return (
      <Link href={href} className={cls} aria-label={label} data-exit onClick={onClick}>
        {glyph}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} aria-label={label} data-exit onClick={onClick}>
      {glyph}
    </button>
  );
}
