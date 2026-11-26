import { Suspense } from "react";
import { FlashRoute } from "@/components/study";

export default function Page() {
  return (
    <Suspense fallback={<p className="px-4 pt-16 text-center font-bold">Đang mở thẻ...</p>}>
      <FlashRoute />
    </Suspense>
  );
}
