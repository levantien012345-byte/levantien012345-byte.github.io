"use client";

import { useEffect, useState } from "react";
import { useText } from "@/i18n/locale";
import type { SectionXuKind } from "@/lib/unlock-xu";
import { useLearning } from "./providers";

const PENDING_KEY = "sayhi.sectionXuNotice";

/** Remembers a +1 xu award so the lesson page can show it after a completion that navigates away. */
export function rememberSectionXu(xu: number) {
  if (xu <= 0 || typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(PENDING_KEY, String(xu));
  } catch {
    // Storage can be unavailable in private mode; the xu is still saved in progress.
  }
}

/** Gold pill in the same style as the Vocabulary xu note. */
export function SectionXuPill({ xu }: { xu: number }) {
  const text = useText();
  if (xu <= 0) return null;
  return (
    <p data-section-xu={xu} className="mx-auto mt-4 inline-flex rounded-full bg-[#fff6e0] px-4 py-2 text-lg font-extrabold text-[#c98412]">
      {text("Nhận {n} xu", { n: xu })}
    </p>
  );
}

/** Awards +1 xu once for finishing a section and shows the pill when it was paid. */
export function useSectionXu(slug: string, section: SectionXuKind, complete: boolean) {
  const { finishSection } = useLearning();
  const [xu, setXu] = useState(0);
  useEffect(() => {
    if (!complete || !slug) return;
    setXu(finishSection(slug, section));
  }, [complete, slug, section, finishSection]);
  return xu;
}

/** Lesson page: shows the +1 xu remembered by a section that navigated back here, once. */
export function PendingSectionXuNotice() {
  const [xu, setXu] = useState(0);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(PENDING_KEY);
      if (!raw) return;
      sessionStorage.removeItem(PENDING_KEY);
      setXu(Number(raw) || 0);
    } catch {
      // ignore
    }
  }, []);
  useEffect(() => {
    if (!xu) return;
    const timer = window.setTimeout(() => setXu(0), 4000);
    return () => window.clearTimeout(timer);
  }, [xu]);
  if (!xu) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(0.8rem,env(safe-area-inset-top))] z-[90] flex justify-center">
      <SectionXuPill xu={xu} />
    </div>
  );
}
