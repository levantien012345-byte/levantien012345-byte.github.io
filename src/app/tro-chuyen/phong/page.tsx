"use client";

import { RoomScreen } from "@/components/chat-screens";
import { useText } from "@/i18n/locale";
import { useQueryParam } from "@/lib/query";

export default function Page() {
  const text = useText();
  const id = useQueryParam("id");
  if (!id) return <p className="px-4 pt-16 text-center font-bold">{text("Đang mở bài...")}</p>;
  return <RoomScreen id={id} />;
}
