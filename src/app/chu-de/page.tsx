import { Suspense } from "react";
import { TopicBrowse } from "@/components/study";

export default function Page() {
  return (
    <Suspense fallback={<p className="px-4 pt-16 text-center font-bold">Đang mở bài...</p>}>
      <TopicBrowse group="daily" />
    </Suspense>
  );
}
