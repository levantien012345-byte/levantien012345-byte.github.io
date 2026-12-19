"use client";

import Link from "next/link";
import { useQueryParam } from "@/lib/query";
import { useState, useSyncExternalStore } from "react";
import { nodesInLevel, visualState } from "@/lib/course";
import { UNLOCK_ALL } from "@/lib/unlock";
import { allTopics, getTopic } from "@/lib/content";
import { isTopicUnlocked } from "@/lib/learn";
import { XU_UNLOCK } from "@/lib/unlock";
import { browserStore } from "@/lib/purchase";
import { createRoomTransport, emptyRooms, readRoomList, subscribeRooms, type RoomSnapshot, type RoomTransport } from "@/lib/rooms";
import type { DialogueLine } from "@/lib/types";
import { Mascot } from "./mascot";
import { Paywall } from "./paywall";
import { ScreenHeader, useLearning } from "./providers";
import { SpeakBox, SpeakButton } from "./speak-box";
import { useText } from "@/i18n/locale";
import { Button } from "./ui/button";
import { NotRealBadge } from "./chat-face";

function lockedHref(slug: string) {
  return XU_UNLOCK ? `/mo-cap/?bai=${slug}` : "/mua-goi/";
}

export function SpeakingHub() {
  const text = useText();
  const { premium, progress } = useLearning();
  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <p className="text-xs font-extrabold tracking-wide text-cinnabar uppercase">{text("Luyện nói")}</p>
      <h1 className="text-3xl font-extrabold">{text("Chào bạn, mình là Tiểu Long")}</h1>
      <p className="mt-1 text-sm leading-6 text-soft">{text("Hôm nay nói một câu ngắn thôi. Mình nghe, bạn nhắc lại.")}</p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm font-extrabold">
        <Link href="/doc/?id=l1-01" className="card p-3">{text("Trả lời câu hỏi")}</Link>
        <Link href="/doc/?id=l1-13" className="card p-3">{text("Miêu tả tranh")}</Link>
        <Link href="/ngu-phap/?id=l1-01" className="card p-3">{text("Sửa câu")}</Link>
      </div>
      <ScenarioList />
      <AskTeacher />
      <p className="mt-1 text-sm leading-6 text-soft">{text("Nghe một câu, nói lại. Máy chấm nếu trình duyệt hỗ trợ. Trên iPhone, bạn thu âm và tự so.")}</p>
      <div className="mt-4 grid gap-2">
        <Link href="/noi/phong/" className="card flex items-center gap-3 p-4">
          <Mascot className="h-14 w-14" />
          <span>
            <span className="block font-extrabold">{text("Phòng luyện")}</span>
            <span className="text-sm text-soft">{text("Tạo mã phòng và nói cùng Tiểu Long. Sẵn chỗ cho nhiều người sau này.")}</span>
          </span>
        </Link>
        <Link href="/noi/hoi-thoai/" className="card p-4 font-extrabold">{text("Hội thoại đóng vai")}</Link>
      </div>
      <h2 className="mt-5 text-sm font-extrabold text-soft">{text("Luyện từng từ")}</h2>
      <ul className="mt-2 space-y-2">
        {allTopics.map((topic) => {
          const unlocked = isTopicUnlocked(topic, premium, progress);
          return (
            <li key={topic.slug}>
              <Link href={unlocked ? `/noi/luyen/?bai=${topic.slug}` : lockedHref(topic.slug)} className="card flex items-center justify-between px-4 py-3">
                <span className="font-extrabold">{text(topic.title)}</span>
                <span className="text-xs font-bold text-soft">{unlocked ? text("{n} từ", { n: topic.words.length }) : text("Khóa")}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const SCENARIO_TOPICS = ["Xã hội", "Cuộc sống", "Công việc", "Du lịch"] as const;
const SCENARIO_BANDS = ["Sơ cấp", "Trung cấp", "Cao cấp"] as const;
const SCENARIOS = [
  { title: "Chào người mới gặp", topic: "Xã hội", band: "Sơ cấp", href: "/doc/?id=l1-01" },
  { title: "Giới thiệu bản thân", topic: "Xã hội", band: "Sơ cấp", href: "/doc/?id=l1-02" },
  { title: "Ăn cơm cùng nhà", topic: "Cuộc sống", band: "Sơ cấp", href: "/doc/?id=l1-07" },
  { title: "Hỏi giá ở quầy", topic: "Cuộc sống", band: "Sơ cấp", href: "/doc/?id=l1-09" },
  { title: "Nói về việc làm", topic: "Công việc", band: "Sơ cấp", href: "/doc/?id=l1-17" },
  { title: "Hỏi đường", topic: "Du lịch", band: "Sơ cấp", href: "/doc/?id=l1-10" },
  { title: "Đổi kế hoạch vì mưa", topic: "Cuộc sống", band: "Trung cấp", href: "/doc/?id=l2-01" },
  { title: "Đi trong thành phố", topic: "Du lịch", band: "Trung cấp", href: "/doc/?id=l2-05" },
  { title: "Gọi món nhà hàng", topic: "Cuộc sống", band: "Trung cấp", href: "/doc/?id=l2-07" },
  { title: "Chuẩn bị chuyến đi", topic: "Du lịch", band: "Trung cấp", href: "/doc/?id=l2-13" },
  { title: "Họp ngắn", topic: "Công việc", band: "Cao cấp", href: "/bai/?id=l4-02" },
  { title: "Nêu ý kiến", topic: "Xã hội", band: "Cao cấp", href: "/bai/?id=l5-01" },
];

function ScenarioList() {
  const text = useText();
  const [topic, setTopic] = useState<(typeof SCENARIO_TOPICS)[number] | "Tất cả">("Tất cả");
  const [band, setBand] = useState<(typeof SCENARIO_BANDS)[number] | "Tất cả">("Tất cả");
  const rows = SCENARIOS.filter((item) => (topic === "Tất cả" || item.topic === topic) && (band === "Tất cả" || item.band === band));
  return (
    <div className="mt-4">
      <div className="flex gap-2 overflow-x-auto pb-2">
        {(["Tất cả", ...SCENARIO_TOPICS] as const).map((item) => (
          <button key={item} type="button" className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold ${topic === item ? "bg-cinnabar text-white" : "bg-white"}`} onClick={() => setTopic(item)}>{text(item)}</button>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        {(["Tất cả", ...SCENARIO_BANDS] as const).map((item) => (
          <button key={item} type="button" className={`rounded-full px-3 py-1 text-xs font-extrabold ${band === item ? "bg-ink text-white" : "bg-white"}`} onClick={() => setBand(item)}>{text(item)}</button>
        ))}
      </div>
      <ul className="mt-3 space-y-2">
        {rows.map((item) => (
          <li key={item.title}>
            <Link href={item.href} className="card flex items-center justify-between px-4 py-3">
              <span className="font-extrabold">{text(item.title)}</span>
              <span className="text-xs font-bold text-soft">{text(item.topic)} · {text(item.band)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AskTeacher() {
  const t = useText();
  const [text, setText] = useState("");
  const [answer, setAnswer] = useState("");
  return (
    <form className="card mt-4 p-3" onSubmit={(event) => { event.preventDefault(); setAnswer(text.trim() ? t("Mình chưa nối mô hình giáo viên. Bạn thử đọc chậm câu 你好 trong bài Chào hỏi. Câu bạn gửi: “{text}”.", { text: text.trim() }) : ""); }}>
      <label className="text-sm font-extrabold" htmlFor="hoi-ai">{t("Hỏi giáo viên AI")}</label>
      <div className="mt-2 flex gap-2">
        <input id="hoi-ai" value={text} onChange={(event) => setText(event.target.value)} placeholder={t("Mình nói câu này được không?")} className="h-12 min-w-0 flex-1 rounded-2xl border border-line px-3 text-base" />
        <button type="submit" className="h-12 rounded-2xl bg-jade px-3 text-sm font-extrabold text-white">{t("Gửi")}</button>
      </div>
      {answer ? <p className="mt-2 text-sm leading-6 text-soft">{answer}</p> : null}
    </form>
  );
}

export function SpeakDrillFromQuery() {
  const slug = useQueryParam("bai") ?? "";
  const fromLesson = useQueryParam("tu") === "bai";
  const back = fromLesson ? `/bai/hoc/?id=${slug}` : "/noi/";
  return <SpeakDrill slug={slug} back={back} />;
}

export function DialogueFromQuery() {
  const slug = useQueryParam("bai");
  const fromLesson = useQueryParam("tu") === "bai";
  if (!slug) return <DialogueList />;
  const back = fromLesson ? `/bai/hoc/?id=${slug}` : "/noi/hoi-thoai/";
  return <DialoguePlay slug={slug} back={back} />;
}

export function SpeakDrill({ slug, back = "/noi/" }: { slug: string; back?: string }) {
  const text = useText();
  const topic = getTopic(slug);
  const { premium, progress } = useLearning();
  const [index, setIndex] = useState(0);
  if (!topic) return null;
  if (!isTopicUnlocked(topic, premium, progress)) {
    return (
      <div>
        <ScreenHeader title="Luyện nói" back={back} />
        <Paywall topicTitle={text(topic.title)} blurb={text(topic.blurb)} slug={topic.slug} />
      </div>
    );
  }
  const word = topic.words[index];
  if (!word) {
    return (
      <div>
        <ScreenHeader title={text(topic.title)} back={back} />
        <div className="px-4 pt-8 text-center">
          <Mascot mood="cheer" className="mx-auto h-24 w-24" />
          <h2 className="mt-2 text-2xl font-extrabold">{text("Hết lượt nói")}</h2>
          <Button className="mt-4" onClick={() => setIndex(0)}>{text("Nói lại từ đầu")}</Button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <ScreenHeader title={text(topic.title)} back={back} />
      <div className="px-4">
        <p className="text-sm font-bold text-soft">{index + 1}/{topic.words.length}</p>
        <div className="card mt-3 px-4 py-6 text-center">
          <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-5xl">{word.hanzi}</p>
          <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin mt-2 text-lg font-extrabold text-jade">{word.pinyin}</p>
          <p className="text-soft">{text(word.meaning)}</p>
        </div>
        <div className="mt-3">
          <SpeakBox target={word.hanzi} itemId={word.id} />
        </div>
        <Button className="mt-3 w-full" variant="outline" onClick={() => setIndex((current) => current + 1)}>{text("Từ tiếp theo")}</Button>
      </div>
    </div>
  );
}

export function DialogueList() {
  const text = useText();
  const { premium, progress } = useLearning();
  return (
    <div>
      <ScreenHeader title="Hội thoại" back="/noi/" />
      <ul className="space-y-2 px-4">
        {allTopics.map((topic) => {
          const unlocked = isTopicUnlocked(topic, premium, progress);
          return (
            <li key={topic.slug}>
              <Link href={unlocked ? `/noi/hoi-thoai/?bai=${topic.slug}` : lockedHref(topic.slug)} className="card block p-4">
                <p className="text-xs font-bold text-soft">{text(topic.title)}</p>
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
  const text = useText();
  const topic = getTopic(slug);
  const { premium, progress, finishDialogue } = useLearning();
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  if (!topic) return null;
  if (!isTopicUnlocked(topic, premium, progress)) {
    return (
      <div>
        <ScreenHeader title="Hội thoại" back={back} />
        <Paywall topicTitle={text(topic.title)} blurb={text(topic.blurb)} slug={topic.slug} />
      </div>
    );
  }
  const line = topic.dialogue.lines[index];
  return (
    <div>
      <ScreenHeader title={text(topic.dialogue.title)} back={back} />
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
            <h2 className="mt-2 text-xl font-extrabold">{text("Hết hội thoại")}</h2>
            <Button className="mt-3" onClick={() => { setIndex(0); setDone(false); }}>{text("Diễn lại")}</Button>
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
      <p lang="zh-Hans" translate="no" data-no-translate className="hanzi text-lg">{line.hanzi}</p>
    </li>
  );
}

function LineTurn({ line, onAdvance }: { line: DialogueLine; onAdvance: (scored: boolean) => void }) {
  const text = useText();
  const mine = line.speaker === "learner";
  return (
    <div className="mt-3">
      <div className={`card p-4 ${mine ? "" : "bg-[#fff8ee]"}`}>
        <p className="text-xs font-extrabold text-soft">{mine ? "Đến lượt bạn nói" : "Tiểu Long nói"}</p>
        <p lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-1 text-3xl">{line.hanzi}</p>
        <p translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin font-bold text-jade">{line.pinyin}</p>
        <p className="text-sm text-soft">{text(line.meaning)}</p>
      </div>
      {mine ? (
        <div className="mt-3">
          <SpeakBox target={line.hanzi} itemId={line.id} onScored={() => undefined} />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => onAdvance(false)}>{text("Bỏ qua")}</Button>
            <Button onClick={() => onAdvance(true)}>{text("Tiếp")}</Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex gap-2">
          <SpeakButton text={line.hanzi} label="Nghe Tiểu Long" />
          <Button onClick={() => onAdvance(false)}>{text("Tiếp")}</Button>
        </div>
      )}
    </div>
  );
}

export function RoomScreen() {
  const text = useText();
  const { progress, premium, finishDialogue } = useLearning();
  const rooms = useSyncExternalStore(subscribeRooms, readRoomList, emptyRooms);
  const [transport, setTransport] = useState<RoomTransport | null>(null);
  const [active, setActive] = useState<RoomSnapshot | null>(null);
  const [code, setCode] = useState("");
  const [slug, setSlug] = useState(allTopics[0]?.slug ?? "");
  const [error, setError] = useState("");
  const level3 = nodesInLevel(3);
  const level3Open = UNLOCK_ALL || (level3.length > 0 && level3.every((node) => visualState(node, level3, progress, premium) === "done"));
  if (!level3Open) {
    return (
      <div>
        <ScreenHeader title="Ghép nhóm" back="/tro-chuyen/" />
        <div className="px-4">
          <p className="text-sm leading-6">{XU_UNLOCK ? "Phòng nói 15 phút mở sau khi bạn học xong cấp 3." : "Phòng nói 15 phút mở sau khi bạn học xong cấp 3. Cấp 3 trở đi cần gói trả phí. Thêm 15 phút với cùng một người là 30.000đ, một bông hoa tặng là 10.000đ — sẽ gắn thanh toán thật sau."}</p>
          <p className="mt-3 text-sm text-soft">{text("Cần máy chủ thời gian thực (WebRTC + signaling, tài khoản người học). Có thể dùng LiveKit hoặc Daily.co. Chưa có khóa nên phòng chỉ hiện giao diện.")}</p>
          {XU_UNLOCK ? null : <a href="/mua-goi/" className="mt-4 inline-flex h-12 items-center rounded-full bg-cinnabar px-5 font-extrabold text-white">{text("Xem gói")}</a>}
        </div>
      </div>
    );
  }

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

  const choices = allTopics.filter((topic) => isTopicUnlocked(topic, premium, progress));
  return (
    <div>
      <ScreenHeader title="Phòng luyện" back="/noi/" />
      <div className="px-4">
        <div className="card p-4">
          <Mascot className="h-16 w-16" />
          <p className="mt-2 text-sm leading-6 text-soft">
            {text("Phòng này luyện với Tiểu Long trên máy bạn. Mã phòng được giữ lại để sau này nối nhiều người khi có máy chủ.")}
          </p>
        </div>
        <label className="mt-4 block text-sm font-extrabold">{text("Chọn hội thoại")}
          <select className="mt-1 h-12 w-full rounded-2xl border border-line bg-white px-3 font-bold" value={slug} onChange={(event) => setSlug(event.target.value)}>
            {choices.map((topic) => (
              <option key={topic.slug} value={topic.slug}>{text(topic.dialogue.title)}</option>
            ))}
          </select>
        </label>
        <Button className="mt-3 w-full" onClick={() => void create()}>{text("Tạo phòng")}</Button>
        <label className="mt-4 block text-sm font-extrabold">{text("Vào bằng mã")}
          <input className="mt-1 h-12 w-full rounded-2xl border border-line bg-white px-3 font-bold tracking-[0.3em] uppercase" value={code} maxLength={6} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="VD: K7Q2MP" />
        </label>
        <Button className="mt-2 w-full" variant="outline" onClick={() => void join(code)}>{text("Vào phòng")}</Button>
        {error ? <p className="mt-2 text-sm font-bold text-cinnabar">{error}</p> : null}
        {rooms.length ? (
          <div className="mt-5">
            <h2 className="text-sm font-extrabold text-soft">{text("Phòng đang lưu")}</h2>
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
  const text = useText();
  const line = room.lines[room.turn];
  return (
    <div>
      <ScreenHeader title={text("Phòng {code}", { code: room.code })} back="/noi/" />
      <div className="px-4">
        <div className="flex gap-2">
          {room.participants.map((person) => (
            <div key={person.id} className="card flex items-center gap-2 px-3 py-2">
              {person.kind === "partner" ? <Mascot className="h-8 w-8" /> : <span className="grid h-8 w-8 place-items-center rounded-full bg-[#ffe1d6] text-sm font-extrabold">{person.name.slice(0, 1)}</span>}
              <span className="text-sm font-extrabold">{person.name}</span>
              {person.kind === "partner" ? <NotRealBadge /> : null}
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-soft">{room.scene}</p>
        {room.status === "done" || !line ? (
          <div className="card mt-4 p-5 text-center">
            <Mascot mood="cheer" className="mx-auto h-20 w-20" />
            <h2 className="mt-2 text-xl font-extrabold">{text("Phòng đã luyện xong")}</h2>
            <Button className="mt-3" onClick={onLeave}>{text("Rời phòng")}</Button>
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
        <button type="button" className="mt-4 w-full text-sm font-bold text-soft" onClick={onLeave}>{text("Rời phòng")}</button>
      </div>
    </div>
  );
}
