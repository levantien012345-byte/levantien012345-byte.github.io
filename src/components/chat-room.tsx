"use client";
import { ExitButton } from "./exit-button";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Gift, Lightbulb, Mic, Smile } from "lucide-react";
import { useNameText, useText } from "@/i18n/locale";
import { roomById, useChatRooms } from "@/lib/chat-rooms";
import { useDiamonds } from "@/lib/diamonds";
import { PURCHASES_AVAILABLE } from "@/lib/purchase";
import { marksFromTranscript, scoreFromMarks } from "@/lib/pronunciation";
import { stopSpeaking } from "@/lib/speech";
import { listenMandarinV2 } from "@/lib/mic-v2";
import { speakClip } from "@/lib/vocab-clip";
import { rememberRoom } from "./chat-hub";
import { ChatFace } from "./chat-face";
import { useLearning } from "./providers";

const STICKERS = ["👏", "❤️", "😄", "👍"];

export function RoomScreen({ id }: { id: string }) {
  const text = useText();
  const nameText = useNameText();
  const router = useRouter();
  const { rooms } = useChatRooms();
  const room = roomById(rooms, id);
  const { progress } = useLearning();
  const diamonds = useDiamonds();
  const [lineIndex, setLineIndex] = useState(0);
  const [phase, setPhase] = useState<"partner" | "you" | "done">("partner");
  const [showVi, setShowVi] = useState(false);
  const [hintOn, setHintOn] = useState(false);
  const [hintAt, setHintAt] = useState(0);
  const [score, setScore] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [stickers, setStickers] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [heard, setHeard] = useState(false);
  const [micBlocked, setMicBlocked] = useState(false);

  useEffect(() => {
    rememberRoom(id);
  }, [id]);

  const line = room?.lines[lineIndex];
  const speaker = room ? lineIndex % room.people.length : 0;

  useEffect(() => {
    if (!line || phase !== "partner") return;
    setShowVi(false);
    setScore(null);
    speakClip(line.hanzi);
    const wait = Math.min(7000, 1600 + [...line.hanzi].length * 180);
    const timer = window.setTimeout(() => setPhase("you"), wait);
    return () => {
      window.clearTimeout(timer);
      stopSpeaking();
    };
  }, [line, phase]);

  if (!room || !line) return <p className="px-4 pt-16 text-center font-bold">{text("Không thấy bài")}</p>;
  const current = room;
  const hint = current.hints[hintAt % current.hints.length];
  const seats = [
    ...room.people.slice(0, 3).map((person, index) => ({ ...person, mine: false, host: index === 0 })),
    { id: "me", name: progress.name, face: "dragon" as const, rank: 4, mine: true, host: false },
  ];

  async function answer() {
    setHeard(true);
    setNote("");
    try {
      const mic = navigator.mediaDevices?.getUserMedia ? navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null) : null;
      const heard = await listenMandarinV2();
      if (mic) void mic.then((stream) => stream?.getTracks().forEach((track) => track.stop()));
      if (!heard.ok) {
        setMicBlocked(true);
        setNote(text("Máy này không nghe được. Bấm nút bên dưới để tự chấm."));
        return;
      }
      const transcript = heard.alternatives.join(" ");
      if (!transcript) {
        setNote(text("Chưa nghe rõ. Bạn nói lại nhé."));
        return;
      }
      const marks = marksFromTranscript(hint.hanzi, transcript);
      const next = scoreFromMarks(marks);
      setScore(next);
      setMicBlocked(false);
      setNote(text("Điểm phát âm: {n}", { n: next }));
    } catch {
      setMicBlocked(true);
      setNote(text("Máy này không nghe được. Bấm nút bên dưới để tự chấm."));
    } finally {
      setHeard(false);
    }
  }

  function nextLine() {
    stopSpeaking();
    setHintOn(false);
    if (lineIndex + 1 >= current.lines.length) {
      setPhase("done");
      return;
    }
    setLineIndex((value) => value + 1);
    setPhase("partner");
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#fff8f3] px-4 pt-[max(0.6rem,env(safe-area-inset-top))] pb-4">
      <div className="flex items-center justify-between">
        <ExitButton icon="close" onClick={() => setLeaving(true)} />
        <p className="text-xs font-extrabold text-soft">{text("Phòng giả lập, không có người thật.")}</p>
        <span className="w-11" />
      </div>
      <section className="card mt-3 px-3 py-4 text-center">
        {room.pinyin ? <p className="text-xs font-bold text-jade">{room.pinyin}</p> : null}
        <p className="hanzi mt-1 text-2xl leading-9">{room.hanzi}</p>
        <p className="mt-2 text-sm text-soft">{text({ vi: room.vi, th: room.th })}</p>
      </section>
      <ul className="mt-4 grid grid-cols-4 gap-2">
        {seats.map((person, index) => (
          <li key={person.id}>
            {person.mine ? (
              <div className="flex flex-col items-center text-center">
                <ChatFace face="dragon" size={56} speaking={false} label={progress.name} />
                <span className="mt-1 text-[11px] font-extrabold">{text("Bạn")}</span>
              </div>
            ) : (
              <Link href={`/tro-chuyen/tin/?who=${person.id}`} className="flex flex-col items-center rounded-2xl text-center">
                <ChatFace face={person.face} size={56} crown={person.host} speaking={phase === "partner" && speaker === index} label={nameText(person.name)} />
                <span className="mt-1 max-w-full truncate text-[11px] font-extrabold">{person.host ? text("Chủ phòng") : nameText(person.name)}</span>
              </Link>
            )}
          </li>
        ))}
      </ul>
      <section className="card mt-4 flex-1 p-4" aria-live="polite">
        {phase === "done" ? (
          <p className="text-center font-extrabold">{text("Xong")}</p>
        ) : (
          <>
            <p className="text-xs font-extrabold text-[#7c5cbf]">{phase === "you" ? text("Đến lượt bạn") : text("Đang nói")}</p>
            <p className="mt-2 text-xs font-bold text-jade">{line.pinyin}</p>
            <p className="hanzi mt-1 text-xl leading-8">{line.hanzi}</p>
            <button type="button" className="mt-2 text-sm font-extrabold text-cinnabar" onClick={() => setShowVi((value) => !value)}>
              {showVi ? text("Ẩn tiếng Việt") : text("Hiện tiếng Việt")}
            </button>
            {showVi ? <p className="mt-1 text-sm text-soft">{text({ vi: line.vi, th: line.th })}</p> : null}
            <button type="button" className="mt-3 text-sm font-extrabold" onClick={() => speakClip(line.hanzi)}>{text("Nghe câu này")}</button>
          </>
        )}
        {hintOn && phase !== "done" ? (
          <div className="mt-3 rounded-2xl bg-[#fff4d8] p-3">
            <p className="text-xs font-extrabold">{text("Câu mẫu")}</p>
            <p className="hanzi mt-1 text-lg">{hint.hanzi}</p>
            <p className="text-xs font-bold text-jade">{hint.pinyin}</p>
            <p className="mt-1 text-sm">{text({ vi: hint.vi, th: hint.th })}</p>
            <button type="button" className="mt-2 text-sm font-extrabold text-cinnabar" onClick={() => speakClip(hint.hanzi)}>{text("Nghe câu này")}</button>
          </div>
        ) : null}
        {score != null ? <p className="mt-3 text-sm font-extrabold text-jade">{text("Điểm phát âm: {n}", { n: score })}</p> : null}
        {note ? <p className="mt-2 text-sm font-bold">{note}</p> : null}
      </section>
      <div className="mt-3 flex items-center justify-between gap-2">
        <Round label={text("Nhắn tin")} onClick={() => setStickers((value) => !value)}><Smile className="h-5 w-5" /></Round>
        <button type="button" className="grid h-16 w-16 place-items-center rounded-full bg-cinnabar text-white shadow-md disabled:opacity-50" aria-label={text("Mic")} disabled={heard || phase === "done"} onClick={() => void answer()}>
          <Mic className="h-7 w-7" />
        </button>
        <Round label={text("Gợi ý")} onClick={() => { setHintOn(true); setHintAt((value) => value + 1); }}><Lightbulb className="h-5 w-5" /></Round>
        <Round label={text("Quà")} onClick={() => {
          if (PURCHASES_AVAILABLE && diamonds.balance > 0) diamonds.spend(1);
          setNote(text("Đã tặng một bông hoa."));
        }}><Gift className="h-5 w-5" /></Round>
      </div>
      {stickers ? (
        <div className="mt-2 flex justify-center gap-2">
          {STICKERS.map((sticker) => (
            <button key={sticker} type="button" className="grid h-11 w-11 place-items-center rounded-full bg-white text-xl shadow-sm" onClick={() => { setNote(sticker); setStickers(false); }}>{sticker}</button>
          ))}
        </div>
      ) : null}
      {phase === "you" ? (
        <button type="button" className="mt-3 h-11 text-sm font-extrabold text-soft" onClick={nextLine}>{text("Bỏ qua lượt")}</button>
      ) : null}
      {phase === "done" ? (
        <button type="button" className="mt-3 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white" onClick={() => router.push("/tro-chuyen/")}>{text("Về sảnh")}</button>
      ) : null}
      {micBlocked ? (
        <button type="button" className="mt-1 h-11 text-sm font-extrabold text-cinnabar" onClick={() => { setScore(70); setMicBlocked(false); setNote(text("Điểm phát âm: {n}", { n: 70 })); }}>{text("Nói lại")}</button>
      ) : null}
      {leaving ? (
        <div className="fixed inset-0 z-40 grid place-items-end bg-ink/40 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]" role="dialog" aria-modal="true" aria-labelledby="leave-title">
          <div className="mx-auto w-full max-w-sm rounded-3xl bg-white p-5 text-center">
            <h2 id="leave-title" className="text-lg font-extrabold">{text("Xác nhận thoát ra?")}</h2>
            <button type="button" className="mt-4 h-12 w-full rounded-full bg-[#3b82f6] font-extrabold text-white" onClick={() => setLeaving(false)}>{text("Tiếp tục trò chuyện")}</button>
            <button type="button" className="mt-2 h-12 w-full rounded-full font-extrabold text-soft" onClick={() => { stopSpeaking(); router.push("/tro-chuyen/"); }}>{text("Thoát")}</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Round({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm" aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}
