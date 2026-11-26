import { Suspense } from "react";
import { WritingFromQuery } from "@/components/writing";

export default function Page() {
  return (
    <Suspense fallback={<p className="px-4 pt-16 text-center font-bold">Đang mở chữ...</p>}>
      <WritingFromQuery />
    </Suspense>
  );
}
