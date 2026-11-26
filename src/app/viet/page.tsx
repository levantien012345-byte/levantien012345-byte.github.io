import { Suspense } from "react";
import { WritingHubFromQuery } from "@/components/writing";

export default function Page() {
  return (
    <Suspense fallback={<p className="px-4 pt-16 text-center font-bold">Đang mở bảng chữ...</p>}>
      <WritingHubFromQuery />
    </Suspense>
  );
}
