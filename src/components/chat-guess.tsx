"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useText } from "@/i18n/locale";
import { GUESS_WORDS, PARTNERS, guessHit } from "@/lib/chat-script";
import { listenOnce } from "@/lib/speech";
import { speakClip } from "@/lib/vocab-clip";
import { MatchSplash } from "./chat-match";
import { ChatFace } from "./chat-face";
import { useLearning } from "./providers";

const ROUND_MS = 5 * 60 * 1000;

function clock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function GuessGame() {
  const text = useText();
  const router = useRouter();
  const { grantXu } = useLearning();
  const [phase, setPhase] = useState<"match" | "lobby" | "play" | "done">("match");
  const [readyLeft, setReadyLeft] = useState(15);
  const [endsAt, setEndsAt] = useState(0);
  const [left, setLeft] = useState(ROUND_MS);
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [note, setNote] = useState("");
  const [leftEarly, setLeftEarly] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const word = GUESS_WORDS[index % GUESS_WORDS.length];
  const partner = PARTNERS[index % PARTNERS.length];

  useEffect(() => {
    if (phase !== "lobby") return;
    setReadyLeft(15);
    const id = window.setInterval(() => {
      setReadyLeft((value) => {
        if (value <= 1) {
          window.clearInterval(id);
          setLeftEarly(true);
          window.setTimeout(() => router.push("/tro-chuyen/"), 900);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, router]);

  useEffect(() => {
    if (phase !== "play") return;
    const id = window.setInterval(() => {
      const remain = endsAt - Date.now();
      setLeft(remain);
      if (remain <= 0) setPhase("done");
    }, 500);
    return () => window.clearInterval(id);
  }, [phase, endsAt]);

  function mark(hit: boolean, choice: string) {
    if (picked) return;
    setPicked(choice);
    if (hit) {
      setCorrect((value) => value + 1);
      const gained = grantXu(2);
      setNote(text("Đúng rồi! +{n} xu", { n: gained }));
    } else setNote(text("Chưa đúng. Thử từ khác."));
  }

  async function say() {
    setNote("");
    try {
      const transcript = await listenOnce(7000);
      mark(guessHit(transcript, word), transcript || "…");
    } catch {
      setNote(text("Máy này không nghe được. Bấm nút bên dưới để tự chấm."));
    }
  }

  if (phase === "match") {
    return (
      <MatchSplash
        caption={text("Sau khi vào phòng chat bạn có thể nói theo số thứ tự trong phòng nhé!")}
        waitMs={2600}
        onDone={() => setPhase("lobby")}
      />
    );
  }

  if (phase === "lobby") {
    return (
      <div className="min-h-[100dvh] bg-gradient-to-b from-[#d7f6ff] to-[#ffe7f3] px-5 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <div className="mt-8 flex justify-center gap-8">
          <ChatFace face={partner.face} size={72} label={partner.name} />
          <ChatFace face="dragon" size={72} label={text("Bạn")} />
        </div>
        <p className="card mt-8 p-4 text-center text-sm leading-6 font-bold">{text("Mỗi người chơi có 5 phút để đoán các từ mà người chơi khác miêu tả")}</p>
        <p className="mt-4 text-center text-sm leading-6 text-cinnabar">{text("Trong vòng 15 giây nếu bạn không bấm vào nút \"sẵn sàng\" thì sẽ tự động rời khỏi phòng chat")}</p>
        <p className="mt-2 text-center text-sm font-extrabold tabular-nums">{readyLeft}</p>
        <button
          type="button"
          className="mt-6 h-14 w-full rounded-full bg-[#3b82f6] text-lg font-extrabold text-white"
          onClick={() => { setEndsAt(Date.now() + ROUND_MS); setLeft(ROUND_MS); setPhase("play"); }}
        >
          {text("Sẵn sàng")}
        </button>
        {leftEarly ? <p className="mt-3 text-center text-sm font-bold">{text("Rời phòng vì chưa sẵn sàng.")}</p> : null}
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className="px-5 pt-16 text-center">
        <p className="text-xl font-extrabold">{text("Hết giờ. Bạn đoán đúng {n} từ.", { n: correct })}</p>
        <button type="button" className="mt-6 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white" onClick={() => { setIndex(0); setCorrect(0); setPicked(null); setNote(""); setPhase("lobby"); }}>{text("Chơi lại")}</button>
        <button type="button" className="mt-2 h-12 w-full font-extrabold text-soft" onClick={() => router.push("/tro-chuyen/")}>{text("Về sảnh")}</button>
      </div>
    );
  }

  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-8">
      <p className="text-center text-sm font-extrabold tabular-nums">{text("Còn {time}", { time: clock(left) })}</p>
      <div className="mt-3 flex items-center gap-3">
        <ChatFace face={partner.face} size={48} speaking label={partner.name} />
        <p className="text-sm font-extrabold">{partner.name} · {text("Mô tả của đối tác")}</p>
      </div>
      <button type="button" className="card mt-3 w-full p-4 text-left" onClick={() => speakClip(word.clue.hanzi)}>
        <p className="text-xs font-bold text-jade">{word.clue.pinyin}</p>
        <p className="hanzi mt-1 text-lg leading-8">{word.clue.hanzi}</p>
        <p className="mt-2 text-sm text-soft">{text({ vi: word.clue.vi, th: word.clue.th })}</p>
      </button>
      <p className="mt-4 text-sm font-extrabold">{text("Chọn từ")}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {word.options.map((option) => {
          const right = picked && option === word.hanzi;
          const wrong = picked === option && option !== word.hanzi;
          return (
            <button key={option} type="button" className={`hanzi h-14 rounded-2xl text-xl ${right ? "bg-jade text-white" : wrong ? "bg-cinnabar text-white" : "bg-white"}`} onClick={() => mark(option === word.hanzi, option)}>
              {option}
            </button>
          );
        })}
      </div>
      <button type="button" className="mt-3 h-12 w-full rounded-full bg-white font-extrabold shadow-sm" onClick={() => void say()}>{text("Nói từ đó")}</button>
      {note ? <p className="mt-3 text-center text-sm font-bold">{note}</p> : null}
      {picked ? (
        <button type="button" className="mt-3 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white" onClick={() => { setPicked(null); setNote(""); setIndex((value) => value + 1); }}>{text("Câu tiếp")}</button>
      ) : null}
    </div>
  );
}
