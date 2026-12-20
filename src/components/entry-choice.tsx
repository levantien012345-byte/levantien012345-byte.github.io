"use client";

import Link from "next/link";
import { useText } from "@/i18n/locale";
import { unlockLessonAudio } from "@/lib/speech";

/**
 * Entry choice shown when opening a lesson that has saved progress ("resume")
 * or that was already finished ("completed"). Cream card, dark text, 56px buttons.
 */
export function EntryChoiceDialog({
  kind,
  hint,
  backHref,
  onContinue,
  onRestart,
}: {
  kind: "resume" | "completed";
  hint?: string;
  backHref: string;
  onContinue: () => void;
  onRestart: () => void;
}) {
  const text = useText();
  const primary = "mt-5 h-14 w-full rounded-full bg-cinnabar text-lg font-extrabold text-white active:scale-[0.98]";
  const secondary = "mt-3 grid h-14 w-full place-items-center rounded-full border-2 border-ink/25 bg-white text-lg font-extrabold text-ink active:scale-[0.98]";
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/55 px-6" role="dialog" aria-modal="true" aria-labelledby="entry-choice-title" data-entry-choice={kind}>
      <div className="w-full max-w-xs rounded-3xl border border-ink/10 bg-[#fff6ea] p-5 text-center text-ink shadow-xl">
        <h2 id="entry-choice-title" className="text-xl font-extrabold leading-7">
          {kind === "resume" ? text("Bạn muốn học tiếp không?") : text("Bạn đã học xong chủ đề này")}
        </h2>
        {hint ? <p className="mt-2 text-base font-bold text-ink/75">{hint}</p> : null}
        {kind === "resume" ? (
          <>
            <button type="button" className={primary} onClick={() => { unlockLessonAudio(); onContinue(); }}>{text("Học tiếp")}</button>
            <button type="button" className={secondary} onClick={() => { unlockLessonAudio(); onRestart(); }}>{text("Học lại từ đầu")}</button>
          </>
        ) : (
          <>
            <button type="button" className={primary} onClick={() => { unlockLessonAudio(); onRestart(); }}>{text("Ôn lại từ đầu")}</button>
            <Link href={backHref} className={secondary}>{text("Quay lại")}</Link>
          </>
        )}
      </div>
    </div>
  );
}
