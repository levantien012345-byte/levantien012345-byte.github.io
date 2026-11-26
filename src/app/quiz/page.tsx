import { Suspense } from "react";
import { QuizRoute } from "@/components/study";

export default function Page() {
  return (
    <Suspense fallback={<p className="px-4 pt-16 text-center font-bold">Đang mở quiz...</p>}>
      <QuizRoute />
    </Suspense>
  );
}
