"use client";
import { ExitButton } from "./exit-button";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useText } from "@/i18n/locale";
import { CHAT_TOPICS, type FaceId } from "@/lib/chat-script";
import { useChatRooms } from "@/lib/chat-rooms";
import { rememberRoom } from "./chat-hub";
import { ChatFace } from "./chat-face";
import { Button } from "./ui/button";

export function TopicList() {
  const text = useText();
  const router = useRouter();
  const { rooms, create } = useChatRooms();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const custom = rooms.filter((room) => room.mine);
  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-28">
      <div className="flex items-center gap-3">
        <ExitButton href="/tro-chuyen/" onClick={(event) => { if (open && draft.trim() && !window.confirm(text("Thoát và bỏ nội dung đang nhập?"))) event.preventDefault(); }} />
        <h1 className="text-2xl font-extrabold">{text("Chủ đề")}</h1>
      </div>
      <p className="mt-1 text-sm text-soft">{text("Phòng giả lập, không có người thật.")}</p>
      <ul className="mt-4 space-y-3">
        {custom.map((room) => (
          <li key={room.id}>
            <TopicCard href={`/tro-chuyen/phong/?id=${room.id}`} pinyin={room.pinyin} hanzi={room.hanzi} vi={room.vi} th={room.th} faces={room.people.map((person) => person.face)} onOpen={() => rememberRoom(room.id)} />
          </li>
        ))}
        {CHAT_TOPICS.map((topic, index) => (
          <li key={topic.id}>
            <TopicCard
              href={`/tro-chuyen/phong/?id=${topic.id}`}
              pinyin={topic.pinyin}
              hanzi={topic.hanzi}
              vi={topic.vi}
              th={topic.th}
              faces={rooms.find((room) => room.id === topic.id)?.people.map((person) => person.face) ?? []}
              onOpen={() => rememberRoom(topic.id)}
            />
            <span className="sr-only">{index}</span>
          </li>
        ))}
      </ul>
      {open ? (
        <form
          className="card mt-4 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            const id = create(draft);
            setDraft("");
            setOpen(false);
            if (id) {
              rememberRoom(id);
              router.push(`/tro-chuyen/phong/?id=${id}`);
            }
          }}
        >
          <p className="text-sm font-extrabold">{text("Chọn một chủ đề có sẵn hoặc tự viết.")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {CHAT_TOPICS.slice(0, 4).map((topic) => (
              <button key={topic.id} type="button" className="rounded-full bg-[#fff1e6] px-3 py-2 text-xs font-extrabold" onClick={() => { rememberRoom(topic.id); router.push(`/tro-chuyen/phong/?id=${topic.id}`); }}>
                {text({ vi: topic.vi, th: topic.th })}
              </button>
            ))}
          </div>
          <label className="mt-3 block text-sm font-extrabold" htmlFor="topic-draft">{text("Câu hỏi hoặc chủ đề của bạn")}</label>
          <input id="topic-draft" value={draft} onChange={(event) => setDraft(event.target.value)} className="mt-2 h-12 w-full rounded-2xl border border-line bg-white px-3" />
          <div className="mt-3 flex gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{text("Hủy")}</Button>
            <Button type="submit">{text("Tạo phòng")}</Button>
          </div>
        </form>
      ) : (
        <button type="button" className="fixed bottom-6 left-1/2 z-20 h-12 -translate-x-1/2 rounded-full bg-[#3b82f6] px-5 text-sm font-extrabold text-white shadow-lg" onClick={() => setOpen(true)}>
          {text("+ Tạo phòng")}
        </button>
      )}
    </div>
  );
}

function TopicCard({ href, pinyin, hanzi, vi, th, faces, onOpen }: { href: string; pinyin: string; hanzi: string; vi: string; th: string; faces: FaceId[]; onOpen: () => void }) {
  const text = useText();
  return (
    <Link href={href} onClick={onOpen} className="card block p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cinnabar">
      {pinyin ? <p className="text-xs font-bold text-jade">{pinyin}</p> : null}
      <p className="hanzi mt-1 text-xl leading-8">{hanzi}</p>
      <p className="mt-2 text-sm text-soft">{text({ vi, th })}</p>
      <p className="mt-3 flex -space-x-2">
        {faces.slice(0, 3).map((face) => (
          <ChatFace key={face} face={face} size={32} />
        ))}
      </p>
    </Link>
  );
}
