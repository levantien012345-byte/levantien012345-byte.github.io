import { Suspense } from "react";
import { SpeakDrillFromQuery } from "@/components/speaking";

export default function Page() {
  return (
    <Suspense fallback={<p className="px-4 pt-16 text-center font-bold">Đang mở luyện nói...</p>}>
      <SpeakDrillFromQuery />
    </Suspense>
  );
}
