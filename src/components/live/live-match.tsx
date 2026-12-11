"use client";

import { roomAvatar } from "@/lib/avatar-photo";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useText } from "@/i18n/locale";
import { roomService } from "@/lib/live/client";
import { CHAT_TOPICS } from "@/lib/chat-script";
import { faceFor, pickTopic } from "@/lib/live/logic";
import { MatchSplash } from "../chat-match";
import { useLearning } from "../providers";
import { rememberRoom } from "../chat-hub";

/** Ghép nhóm: put this person in a random 4-person room with real learners (a new room gets a topic picked by the system). */
export function LiveMatch() {
  const text = useText();
  const router = useRouter();
  const { progress } = useLearning();
  const [error, setError] = useState("");
  const started = useRef(false);

  async function run() {
    setError("");
    try {
      const svc = await roomService();
      if (await svc.isBanned()) {
        setError(text("Tài khoản này đã bị cấm vào phòng trò chuyện vì vi phạm quy định."));
        return;
      }
      const blocked = await svc.loadBlocks();
      const result = await svc.matchRoom({ name: progress.name, face: faceFor(svc.uid), photo: roomAvatar(faceFor(svc.uid)) }, blocked, pickTopic(CHAT_TOPICS).id);
      if (!result.ok) {
        setError(text("Chưa ghép được phòng. Bạn thử lại nhé."));
        return;
      }
      rememberRoom(result.rid, text("Ghép nhóm"));
      router.replace(`/tro-chuyen/phong/?id=${result.rid}`);
    } catch {
      setError(text("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại nhé."));
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-[#fff8f3] px-6 text-center">
        <p className="font-extrabold">{error}</p>
        <button type="button" className="h-12 rounded-full bg-cinnabar px-6 font-extrabold text-white" onClick={() => void run()}>{text("Thử lại")}</button>
        <button type="button" className="h-11 font-extrabold text-soft" onClick={() => router.push("/tro-chuyen/")}>{text("Về sảnh")}</button>
      </div>
    );
  }
  return (
    <MatchSplash
      caption={text("Đang ghép nhóm...")}
      tip={text("Không cần quá lo lắng nếu bản thân nói không tốt, dần dần bạn sẽ nói tốt lên thôi! :)")}
      onDone={() => undefined}
      waitMs={600_000}
    />
  );
}
