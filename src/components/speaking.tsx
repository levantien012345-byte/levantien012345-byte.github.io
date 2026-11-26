"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { allTopics, getTopic } from "@/lib/content";
import { isTopicUnlocked } from "@/lib/learn";
import { browserStore } from "@/lib/purchase";
import { createRoomTransport, emptyRooms, readRoomList, subscribeRooms, type RoomSnapshot, type RoomTransport } from "@/lib/rooms";
import type { DialogueLine } from "@/lib/types";
import { Mascot } from "./mascot";
import { Paywall } from "./paywall";
import { ScreenHeader, useLearning } from "./providers";
import { SpeakBox, SpeakButton } from "./speak-box";
import { Button } from "./ui/button";

export function SpeakingHub() {
  const { premium } = useLearning();
  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <p className="text-xs font-extrabold tracking-wide text-cinnabar uppercase">Phòng luyện nói</p>
      <h1 className="text-3xl font-extrabold">Nói theo Tiểu Long</h1>
      <p className="mt-1 text-sm leading-6 text-soft">Nghe một câu, nói lại. Máy chấm nếu trình duyệt hỗ trợ. Trên iPhone, bạn thu âm và tự so.</p>
      <div className="mt-4 grid gap-2">
        <Link href="/noi/phong/" className="card flex items-center gap-3 p-4">
          <Mascot className="h-14 w-14" />
          <span>
            <span className="block font-extrabold">Phòng luyện</span>
            <span className="text-sm text-soft">Tạo mã phòng và nói cùng Tiểu Long. Sẵn chỗ cho nhiều người sau này.</span>
          </span>
        </Link>
        <Link href="/noi/hoi-thoai/" className="card p-4 font-extrabold">Hội thoại đóng vai</Link>
      </div>
      <h2 className="mt-5 text-sm font-extrabold text-soft">Luyện từng từ</h2>
      <ul className="mt-2 space-y-2">
        {allTopics.map((topic) => {
          const unlocked = isTopicUnlocked(topic, premium);
          return (
            <li key={topic.slug}>
              <Link href={unlocked ? `/noi/luyen/?bai=${topic.slug}` : "/mua-goi/"} className="card flex items-center justify-between px-4 py-3">
                <span className="font-extrabold">{topic.title}</span>
                <span className="text-xs font-bold text-soft">{unlocked ? `${topic.words.length} từ` : "Khóa"}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function SpeakDrillFromQuery() {
  const params = useSearchParams();
  const slug = params.get("bai") ?? "";
  const back = params.get("tu") === "bai" ? `/bai/hoc/?id=${slug}` : "/noi/";
  return <SpeakDrill slug={slug} back={back} />;
}

export function DialogueFromQuery() {
  const params = useSearchParams();
  const slug = params.get("bai");
  if (!slug) return <DialogueList />;
  const back = params.get("tu") === "bai" ? `/bai/hoc/?id=${slug}` : "/noi/hoi-thoai/";
  return <DialoguePlay slug={slug} back={back} />;
}

export function SpeakDrill({ slug, back = "/noi/" }: { slug: string; back?: string }) {
  const topic = getTopic(slug);
  const { premium } = useLearning();
  const [index, setIndex] = useState(0);
  if (!topic) return null;
  if (!isTopicUnlocked(topic, premium)) {
    return (
      <div>
        <ScreenHeader title="Luyện nói" back={back} />
        <Paywall topicTitle={topic.title} blurb={topic.blurb} />
      </div>
    );
  }
  const word = topic.words[index];
  if (!word) {
    return (
      <div>
        <ScreenHeader title={topic.title} back={back} />
        <div className="px-4 pt-8 text-center">
          <Mascot mood="cheer" className="mx-auto h-24 w-24" />
          <h2 className="mt-2 text-2xl font-extrabold">Hết lượt nói</h2>
          <Button className="mt-4" onClick={() => setIndex(0)}>Nói lại từ đầu</Button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <ScreenHeader title={topic.title} back={back} />
      <div className="px-4">
        <p className="text-sm font-bold text-soft">{index + 1}/{topic.words.length}</p>
        <div className="card mt-3 px-4 py-6 text-center">
          <p className="hanzi text-5xl">{word.hanzi}</p>
          <p className="mt-2 text-lg font-extrabold text-jade">{word.pinyin}</p>
          <p className="text-soft">{word.meaning}</p>
        </div>
        <div className="mt-3">
          <SpeakBox target={word.hanzi} itemId={word.id} />
        </div>
        <Button className="mt-3 w-full" variant="outline" onClick={() => setIndex((current) => current + 1)}>Từ tiếp theo</Button>
      </div>
    </div>
  );
}

export function DialogueList() {
  const { premium } = useLearning();
  return (
    <div>
      <ScreenHeader title="Hội thoại" back="/noi/" />
      <ul className="space-y-2 px-4">
        {allTopics.map((topic) => {
          const unlocked = isTopicUnlocked(topic, premium);
          return (
            <li key={topic.slug}>
              <Link href={unlocked ? `/noi/hoi-thoai/?bai=${topic.slug}` : "/mua-goi/"} className="card block p-4">
                <p className="text-xs font-bold text-soft">{topic.title}</p>
                <p className="font-extrabold">{unlocked ? topic.dialogue.title : "Bài trong gói học"}</p>
                <p className="mt-1 text-sm text-soft">{unlocked ? topic.dialogue.scene : "Mở khóa để vào hội thoại này."}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function DialoguePlay({ slug, back = "/noi/hoi-thoai/" }: { slug: string; back?: string }) {
  const topic = getTopic(slug);
  const { premium, finishDialogue } = useLearning();
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  if (!topic) return null;
  if (!isTopicUnlocked(topic, premium)) {
    return (
      <div>
        <ScreenHeader title="Hội thoại" back={back} />
        <Paywall topicTitle={topic.title} blurb={topic.blurb} />
      </div>
    );
  }
  const line = topic.dialogue.lines[index];
  return (
    <div>
      <ScreenHeader title={topic.dialogue.title} back={back} />
      <div className="px-4">
        <p className="text-sm text-soft">{topic.dialogue.scene}</p>
        <ol className="mt-3 space-y-2">
          {topic.dialogue.lines.slice(0, index).map((item) => (
            <Bubble key={item.id} line={item} />
          ))}
        </ol>
        {done || !line ? (
          <div className="card mt-4 p-5 text-center">
            <Mascot mood="cheer" className="mx-auto h-20 w-20" />
            <h2 className="mt-2 text-xl font-extrabold">Hết hội thoại</h2>
            <Button className="mt-3" onClick={() => { setIndex(0); setDone(false); }}>Diễn lại</Button>
          </div>
        ) : (
          <LineTurn
            line={line}
            onAdvance={(scored) => {
              if (index + 1 >= topic.dialogue.lines.length) {
                if (scored) finishDialogue(topic.slug);
                setDone(true);
              }
              setIndex((current) => current + 1);
            }}
          />
        )}
      </div>
    </div>
  );
}

function Bubble({ line }: { line: DialogueLine }) {
  const mine = line.speaker === "learner";
  return (
    <li className={`max-w-[85%] rounded-3xl px-4 py-3 ${mine ? "ml-auto bg-cinnabar text-white" : "bg-white"}`}>
      <p className="text-xs font-bold opacity-70">{mine ? "Bạn" : "Tiểu Long"}</p>
      <p className="hanzi text-lg">{line.hanzi}</p>
    </li>
  );
}

function LineTurn({ line, onAdvance }: { line: DialogueLine; onAdvance: (scored: boolean) => void }) {
  const mine = line.speaker === "learner";
  return (
    <div className="mt-3">
      <div className={`card p-4 ${mine ? "" : "bg-[#fff8ee]"}`}>
        <p className="text-xs font-extrabold text-soft">{mine ? "Đến lượt bạn nói" : "Tiểu Long nói"}</p>
        <p className="hanzi mt-1 text-3xl">{line.hanzi}</p>
        <p className="font-bold text-jade">{line.pinyin}</p>
        <p className="text-sm text-soft">{line.meaning}</p>
      </div>
      {mine ? (
        <div className="mt-3">
          <SpeakBox target={line.hanzi} itemId={line.id} onScored={() => undefined} />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => onAdvance(false)}>Bỏ qua</Button>
            <Button onClick={() => onAdvance(true)}>Tiếp</Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex gap-2">
          <SpeakButton text={line.hanzi} label="Nghe Tiểu Long" />
          <Button onClick={() => onAdvance(false)}>Tiếp</Button>
        </div>
      )}
    </div>
  );
}

export function RoomScreen() {
  const { progress, premium, finishDialogue } = useLearning();
  const rooms = useSyncExternalStore(subscribeRooms, readRoomList, emptyRooms);
  const [transport, setTransport] = useState<RoomTransport | null>(null);
  const [active, setActive] = useState<RoomSnapshot | null>(null);
  const [code, setCode] = useState("");
  const [slug, setSlug] = useState(allTopics[0]?.slug ?? "");
  const [error, setError] = useState("");

  function ensureTransport() {
    const current = transport ?? createRoomTransport(browserStore());
    if (!transport) setTransport(current);
    return current;
  }

  async function create() {
    const topic = getTopic(slug);
    if (!topic) return;
    setError("");
    const room = await ensureTransport().create({ learnerName: progress.name, topic });
    setActive(room);
  }

  async function join(roomCode: string) {
    setError("");
    try {
      setActive(await ensureTransport().join(roomCode, progress.name));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không vào được phòng.");
    }
  }

  if (active && transport) {
    return (
      <ActiveRoom
        room={active}
        transport={transport}
        onChange={setActive}
        onLeave={async () => {
          if (active.status === "done") finishDialogue(active.lessonSlug);
          await transport.leave(active.code);
          setActive(null);
        }}
      />
    );
  }

  const choices = allTopics.filter((topic) => isTopicUnlocked(topic, premium));
  return (
    <div>
      <ScreenHeader title="Phòng luyện" back="/noi/" />
      <div className="px-4">
        <div className="card p-4">
          <Mascot className="h-16 w-16" />
          <p className="mt-2 text-sm leading-6 text-soft">
            Phòng này luyện với Tiểu Long trên máy bạn. Mã phòng được giữ lại để sau này nối nhiều người khi có máy chủ.
          </p>
        </div>
        <label className="mt-4 block text-sm font-extrabold">Chọn hội thoại
          <select className="mt-1 h-12 w-full rounded-2xl border border-line bg-white px-3 font-bold" value={slug} onChange={(event) => setSlug(event.target.value)}>
            {choices.map((topic) => (
              <option key={topic.slug} value={topic.slug}>{topic.dialogue.title}</option>
            ))}
          </select>
        </label>
        <Button className="mt-3 w-full" onClick={() => void create()}>Tạo phòng</Button>
        <label className="mt-4 block text-sm font-extrabold">Vào bằng mã
          <input className="mt-1 h-12 w-full rounded-2xl border border-line bg-white px-3 font-bold tracking-[0.3em] uppercase" value={code} maxLength={6} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="VD: K7Q2MP" />
        </label>
        <Button className="mt-2 w-full" variant="outline" onClick={() => void join(code)}>Vào phòng</Button>
        {error ? <p className="mt-2 text-sm font-bold text-cinnabar">{error}</p> : null}
        {rooms.length ? (
          <div className="mt-5">
            <h2 className="text-sm font-extrabold text-soft">Phòng đang lưu</h2>
            <ul className="mt-2 space-y-2">
              {rooms.map((room) => (
                <li key={room.code}>
                  <button type="button" className="card w-full px-4 py-3 text-left" onClick={() => void join(room.code)}>
                    <span className="font-extrabold">{room.lessonTitle}</span>
                    <span className="mt-1 block text-xs font-bold text-soft">Mã {room.code} · {room.transport === "local" ? "trên máy này" : "nhiều người"}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ActiveRoom({
  room,
  transport,
  onChange,
  onLeave,
}: {
  room: RoomSnapshot;
  transport: RoomTransport;
  onChange: (room: RoomSnapshot) => void;
  onLeave: () => void;
}) {
  const line = room.lines[room.turn];
  return (
    <div>
      <ScreenHeader title={`Phòng ${room.code}`} back="/noi/" />
      <div className="px-4">
        <div className="flex gap-2">
          {room.participants.map((person) => (
            <div key={person.id} className="card flex items-center gap-2 px-3 py-2">
              {person.kind === "partner" ? <Mascot className="h-8 w-8" /> : <span className="grid h-8 w-8 place-items-center rounded-full bg-[#ffe1d6] text-sm font-extrabold">{person.name.slice(0, 1)}</span>}
              <span className="text-sm font-extrabold">{person.name}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-soft">{room.scene}</p>
        {room.status === "done" || !line ? (
          <div className="card mt-4 p-5 text-center">
            <Mascot mood="cheer" className="mx-auto h-20 w-20" />
            <h2 className="mt-2 text-xl font-extrabold">Phòng đã luyện xong</h2>
            <Button className="mt-3" onClick={onLeave}>Rời phòng</Button>
          </div>
        ) : (
          <LineTurn
            line={{ ...line, speaker: line.speaker }}
            onAdvance={async (scored) => {
              let next = room;
              if (scored && line.speaker === "learner") {
                const best = line.score ?? 70;
                next = await transport.scoreLine(room.code, line.id, best);
              }
              next = await transport.advance(next.code);
              onChange(next);
            }}
          />
        )}
        <button type="button" className="mt-4 w-full text-sm font-bold text-soft" onClick={onLeave}>Rời phòng</button>
      </div>
    </div>
  );
}
