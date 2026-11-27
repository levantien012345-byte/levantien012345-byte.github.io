"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, Mail, Mic, Armchair, Crown, Flower2 } from "lucide-react";
import { useText } from "@/i18n/locale";
import { useLearning } from "./providers";
import { ONLINE_COUNT, ONLINE_PEOPLE, roomById, useChatRooms } from "@/lib/chat-rooms";
import { ROOM_ENTRY_DIAMONDS, useDiamonds } from "@/lib/diamonds";
import { flagEmoji } from "@/lib/countries";
import { usePlayerProfile } from "@/lib/player-profile";
import { Button } from "./ui/button";

export function ChatHub() {
  const text = useText();
  const { progress } = useLearning();
  const player = usePlayerProfile();
  const [panel, setPanel] = useState<"bell" | "mail" | null>(null);
  return (
    <div className="relative min-h-[70dvh] overflow-hidden px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-8">
      <header className="relative z-10 flex items-start justify-between">
        <div>
          <p className="text-sm font-bold text-soft">{text("Trò chuyện")}</p>
          <h1 className="text-3xl font-extrabold">{player ? flagEmoji(player.country) : ""} {text("Hi {name}", { name: progress.name })}</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-sm hover:bg-[#fff1e6]" aria-label={text("Thông báo")} onClick={() => setPanel(panel === "bell" ? null : "bell")}>
            <Bell className="h-5 w-5" />
          </button>
          <button type="button" className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-sm hover:bg-[#fff1e6]" aria-label={text("Hộp thư")} onClick={() => setPanel(panel === "mail" ? null : "mail")}>
            <Mail className="h-5 w-5" />
          </button>
        </div>
      </header>
      {panel ? (
        <p className="relative z-10 mt-3 rounded-2xl bg-white px-3 py-2 text-sm text-soft shadow-sm">{text("Chưa có thư mới. Bản này là số minh họa.")}</p>
      ) : null}
      <div className="relative mt-2 h-56">
        <Orbit />
        <p className="absolute inset-x-0 bottom-1 z-10 text-center text-sm font-extrabold">{text("Có {n} người đang tham gia", { n: ONLINE_COUNT })}</p>
      </div>
      <div className="relative z-10 mt-3 grid grid-cols-2 gap-3 min-[900px]:grid-cols-4">
        <Tile href="/noi/phong/" emoji="🎙️" title={text("Ghép nhóm")} body={text("Nói trực tiếp với một người, bản giả lập.")} />
        <Tile href="/tro-chuyen/doan-tu/" emoji="🔤" title={text("Đoán từ")} body={text("Chọn chữ Hán đúng với nghĩa.")} />
        <Tile href="/tro-chuyen/khoanh-khac/" emoji="✨" title={text("Khoảnh khắc")} body={text("Bảng tin cộng đồng tiếng Trung.")} />
        <Tile href="/tro-chuyen/chu-de/" emoji="💬" title={text("Chủ đề")} body={text("Phòng 4 người theo một câu hỏi.")} />
      </div>
    </div>
  );
}

function Tile({ href, emoji, title, body }: { href: string; emoji: string; title: string; body: string }) {
  return (
    <Link href={href} className="card block p-3 transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-cinnabar">
      <span className="text-2xl" aria-hidden>{emoji}</span>
      <span className="mt-1 block font-extrabold">{title}</span>
      <span className="mt-1 block text-xs leading-5 text-soft">{body}</span>
    </Link>
  );
}

function Orbit() {
  const spots = [
    { top: "6%", left: "6%" },
    { top: "0%", left: "40%" },
    { top: "8%", left: "72%" },
    { top: "38%", left: "2%" },
    { top: "40%", left: "76%" },
    { top: "58%", left: "22%" },
    { top: "56%", left: "58%" },
    { top: "28%", left: "46%" },
  ];
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <div className="absolute top-6 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full border border-dashed border-[#f0c9a0]" />
      <div className="absolute top-0 left-1/2 h-52 w-52 -translate-x-1/2 rounded-full border border-dashed border-[#f6d7b0]" />
      {ONLINE_PEOPLE.map((person, index) => (
        <span key={person.name} className="absolute grid h-12 w-12 place-items-center rounded-full bg-white text-xl shadow-md" style={spots[index]}>
          {person.avatar}
          <span className="absolute -right-1 -bottom-1 text-sm">{person.flag}</span>
        </span>
      ))}
    </div>
  );
}

export function TopicList() {
  const text = useText();
  const router = useRouter();
  const { rooms, create } = useChatRooms();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">{text("Chủ đề")}</h1>
        <button type="button" className="h-11 rounded-full bg-cinnabar px-4 text-sm font-extrabold text-white hover:bg-cinnabar-deep" onClick={() => setOpen(true)}>
          {text("+ Tạo phòng")}
        </button>
      </div>
      <ul className="mt-4 space-y-3">
        {rooms.map((room) => (
          <li key={room.id}>
            <Link href={`/tro-chuyen/phong/?id=${room.id}`} className="card block p-4 transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cinnabar">
              <RubyText hanzi={room.hanzi} pinyin={room.pinyin} />
              <p className="mt-2 text-sm text-soft">{text({ vi: room.vi, th: room.th })}</p>
              <p className="mt-3 flex items-center gap-2 text-sm font-bold">
                <span>{room.hostFlag}</span>
                <span className="flex -space-x-2">
                  {room.people.slice(0, 4).map((person) => (
                    <span key={person.name} className="grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-[#fff1e6] text-sm">{person.avatar}</span>
                  ))}
                </span>
                <span className="text-soft">{room.count}</span>
              </p>
            </Link>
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
            if (id) router.push(`/tro-chuyen/phong/?id=${id}`);
          }}
        >
          <label className="text-sm font-extrabold" htmlFor="topic-draft">{text("Câu hỏi hoặc chủ đề của bạn")}</label>
          <input id="topic-draft" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={text("Ví dụ: Cuối tuần bạn muốn đi đâu?")} className="mt-2 h-12 w-full rounded-2xl border border-line px-3 text-base" />
          <div className="mt-3 flex gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{text("Hủy")}</Button>
            <Button type="submit">{text("Tạo phòng")}</Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

export function RubyText({ hanzi, pinyin, large = false }: { hanzi: string; pinyin: string; large?: boolean }) {
  const syllables = pinyin.split(/\s+/).filter(Boolean);
  let index = 0;
  return (
    <p className="flex flex-wrap justify-center gap-x-1">
      {[...hanzi].map((char, key) => {
        const han = /\p{Script=Han}/u.test(char);
        const syllable = han ? syllables[index++] ?? "" : "";
        return (
          <span key={key} className="inline-flex min-w-4 flex-col items-center">
            <span className="h-4 text-[10px] font-bold text-jade">{syllable}</span>
            <span className={`hanzi ${large ? "text-3xl" : "text-xl"}`}>{char}</span>
          </span>
        );
      })}
    </p>
  );
}

export function RoomScreen({ id }: { id: string }) {
  const text = useText();
  const router = useRouter();
  const { rooms } = useChatRooms();
  const room = roomById(rooms, id);
  const { premium, progress } = useLearning();
  const player = usePlayerProfile();
  const diamonds = useDiamonds();
  const [joined, setJoined] = useState(false);
  const [note, setNote] = useState("");
  const [left, setLeft] = useState(15 * 60);
  const [draft, setDraft] = useState("");
  const [lines, setLines] = useState<string[]>(["你好，我先说。", "我也想试试。"]);
  const [chatOpen, setChatOpen] = useState(false);
  const [speaker, setSpeaker] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    const id = window.setInterval(() => setSpeaker((value) => (value + 1) % 4), 4000);
    return () => window.clearInterval(id);
  }, []);

  if (!room) return <p className="px-4 pt-16 text-center font-bold">{text("Không thấy bài")}</p>;

  const seats = [0, 1, 2, 3].map((index) => {
    if (joined && index === room.people.length) {
      return { name: progress.name, flag: player ? flagEmoji(player.country) : "🏳️", rank: 1, avatar: "🐲", mine: true };
    }
    return room.people[index] ?? null;
  });
  const clock = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;

  function join() {
    if (joined) return;
    if (premium) {
      setJoined(true);
      setNote(text("Gói học đang mở. Vào phòng không tốn kim cương."));
      return;
    }
    if (!diamonds.spend(ROOM_ENTRY_DIAMONDS)) {
      router.push("/tro-chuyen/kim-cuong/?need=1");
      return;
    }
    setJoined(true);
    setNote(text("Đã trừ 20 kim cương. Bạn đang trong phòng."));
  }

  return (
    <div className="px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-8">
      <p className="text-center text-3xl font-extrabold tabular-nums" aria-live="polite">{clock}</p>
      <div className="card mt-3 px-3 py-4">
        <RubyText hanzi={room.hanzi} pinyin={room.pinyin} large />
        <p className="mt-2 text-center text-sm text-soft">{text({ vi: room.vi, th: room.th })}</p>
      </div>
      <ul
        className="mt-4 grid grid-cols-4 gap-2"
        onKeyDown={(event) => {
          const buttons = event.currentTarget.querySelectorAll("button");
          const index = [...buttons].indexOf(document.activeElement as HTMLButtonElement);
          if (event.key === "ArrowRight" && index >= 0) buttons[Math.min(buttons.length - 1, index + 1)]?.focus();
          if (event.key === "ArrowLeft" && index >= 0) buttons[Math.max(0, index - 1)]?.focus();
        }}
      >
        {seats.map((person, index) => (
          <li key={index}>
            <button type="button" className="flex w-full flex-col items-center rounded-2xl bg-white px-1 py-3 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-cinnabar">
              <span className="relative grid h-14 w-14 place-items-center rounded-full bg-[#fff1e6] text-2xl">
                {person ? person.avatar : <Armchair className="h-6 w-6 text-soft" aria-label={text("Ghế trống")} />}
                {person ? <span className="absolute -left-1 -bottom-1 text-sm">{person.flag}</span> : null}
                {person && index === 0 ? <Crown className="absolute -top-3 h-5 w-5 text-gold-deep" aria-hidden /> : null}
                {person && speaker === index ? <Mic className="absolute -right-1 -bottom-1 h-4 w-4 rounded-full bg-cinnabar p-0.5 text-white" aria-label={text("Đang nói")} /> : null}
              </span>
              {person ? (
                <span className="mt-1 text-[11px] font-extrabold">{person.rank}. {person.name}</span>
              ) : (
                <span className="mt-1 text-[11px] font-bold text-soft">{text("Ghế trống")}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-4 space-y-2">
        {lines.map((line, index) => (
          <p key={index} className="max-w-[80%] rounded-2xl bg-white px-3 py-2 text-sm shadow-sm">{line}</p>
        ))}
      </div>
      {chatOpen ? (
        <form className="mt-3 flex gap-2" onSubmit={(event) => { event.preventDefault(); if (!draft.trim()) return; setLines((current) => [...current, draft.trim()]); setDraft(""); }}>
          <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={text("Viết một câu…")} className="h-12 min-w-0 flex-1 rounded-2xl border border-line px-3 text-base" />
          <Button type="submit" size="sm">{text("Gửi")}</Button>
        </form>
      ) : null}
      <div className="mt-4 flex items-center gap-2">
        <button type="button" className="h-12 rounded-full bg-white px-4 text-sm font-extrabold shadow-sm hover:bg-[#fff1e6]" onClick={() => setChatOpen((value) => !value)}>{text("Nhắn tin")}</button>
        <Button className="h-14 flex-1" onClick={join}>{text("Tham gia trò chuyện")}</Button>
        <button type="button" className="grid h-14 w-14 place-items-center rounded-full bg-white shadow-sm hover:bg-[#fff1e6]" aria-label={text("Tặng hoa")} onClick={() => setNote(text("Đã gửi 1 bông hoa. Bản thử không trừ 10.000đ."))}>
          <Flower2 className="h-6 w-6 text-cinnabar" />
        </button>
      </div>
      {note ? <p className="mt-3 text-sm font-bold text-jade">{note}</p> : null}
    </div>
  );
}

