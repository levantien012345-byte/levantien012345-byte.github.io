"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { MatchSplash } from "@/components/chat-match";
import { useText } from "@/i18n/locale";
import { CHAT_TOPICS } from "@/lib/chat-script";

export default function Page() {
  const text = useText();
  const router = useRouter();
  const id = useMemo(() => CHAT_TOPICS[Math.floor(Math.random() * CHAT_TOPICS.length)].id, []);
  return (
    <MatchSplash
      caption={text("Đang ghép nhóm...")}
      tip={text("Không cần quá lo lắng nếu bản thân nói không tốt, dần dần bạn sẽ nói tốt lên thôi! :)")}
      onDone={() => router.push(`/tro-chuyen/phong/?id=${id}`)}
    />
  );
}
