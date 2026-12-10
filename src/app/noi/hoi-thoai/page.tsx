"use client";

import { useText } from "@/i18n/locale";
import { Suspense } from "react";
import { DialogueFromQuery } from "@/components/speaking";

export default function Page() {
  const text = useText();
  return (
    <Suspense fallback={<p className="px-4 pt-16 text-center font-bold">{text("Đang mở hội thoại...")}</p>}>
      <DialogueFromQuery />
    </Suspense>
  );
}
