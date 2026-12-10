"use client";

import { useText } from "@/i18n/locale";

/** "Opening…" line shown while a screen's code loads. */
export function LoadingNote({ label }: { label: string }) {
  const text = useText();
  return <p className="px-4 pt-16 text-center font-bold">{text(label)}</p>;
}
