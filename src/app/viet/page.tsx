import { Suspense } from "react";
import { QueryGate } from "@/components/unlock-card";
import { WritingHubFromQuery } from "@/components/writing";

export default function Page() {
  return (
    <Suspense fallback={<p className="px-4 pt-16 text-center font-bold">Đang mở bảng chữ...</p>}>
      <QueryGate param="bai"><WritingHubFromQuery /></QueryGate>
    </Suspense>
  );
}
