import { Suspense } from "react";
import { ReadingScreen } from "@/components/lesson-screens";

export default function Page() {
  return (
    <Suspense fallback={<p className="px-4 pt-16 text-center font-bold">Đang mở bài khóa...</p>}>
      <ReadingScreen />
    </Suspense>
  );
}
