"use client";

import { Mic, Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SELF_SCORES, scoreUtterance } from "@/lib/learn";
import { recognitionSupported, startRecording } from "@/lib/speech";
import { finishActiveListen, listenMandarinV2, micReadyState, subscribeMicReady } from "@/lib/mic-v2";
import { speakClip } from "@/lib/vocab-clip";
import { useText } from "@/i18n/locale";
import { useLearning } from "./providers";
import { Button } from "./ui/button";

export function SpeakButton({ text: phrase, label = "Nghe" }: { text: string; label?: string }) {
  const t = useText();
  const { progress } = useLearning();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => speakClip(phrase, progress.muted)}
    >
      <Volume2 className="h-4 w-4" />
      {t(label)}
    </Button>
  );
}

export function SpeakBox({
  target,
  itemId,
  onScored,
}: {
  target: string;
  itemId: string;
  onScored?: (score: number) => void;
}) {
  const t = useText();
  const { recordSpeak } = useLearning();
  const [hint, setHint] = useState("Nhấn mic và nói rõ từng tiếng.");
  const [canRecognize, setCanRecognize] = useState(false);
  const [phase, setPhase] = useState<"idle" | "listening" | "recording" | "result">("idle");
  const [heard, setHeard] = useState("");
  const [score, setScore] = useState<number | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const [note, setNote] = useState("");
  const stopRef = useRef<null | (() => Promise<Blob>)>(null);
  const audioUrlRef = useRef<string | null>(null);
  const micReady = useSyncExternalStore(subscribeMicReady, micReadyState, () => "idle" as const);
  // v33: ignore a second tap that lands in the same moment as the first (double-tap), but a later tap finishes and scores.
  const listenStartedAt = useRef(0);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  async function finishRecording() {
    const stop = stopRef.current;
    if (!stop) return;
    stopRef.current = null;
    const blob = await stop();
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    const url = URL.createObjectURL(blob);
    audioUrlRef.current = url;
    setAudioUrl(url);
    setPhase("result");
    setScore(null);
  }

  function publish(nextScore: number, transcript: string) {
    setScore(nextScore);
    setHeard(transcript);
    setPhase("result");
    recordSpeak(itemId, nextScore);
    onScored?.(nextScore);
  }

  async function onMic() {
    const supported = canRecognize || recognitionSupported();
    if (!canRecognize && supported) {
      setCanRecognize(true);
      setHint("Máy sẽ nghe và chấm câu bạn nói.");
    }
    if (supported && !stopRef.current) {
      if (phase === "listening") {
        // v33: tapping again while listening scores what was heard instead of opening a second session.
        if (Date.now() - listenStartedAt.current > 400) finishActiveListen();
        return;
      }
      listenStartedAt.current = Date.now();
      setPhase("listening");
      setNote("");
      // v33: no parallel getUserMedia here. On iPhone Safari a second mic stream opened next to
      // SpeechRecognition makes the first read come back empty, so the learner had to read 2–3 times.
      const heard = await listenMandarinV2({ target, scorer: (expected, line) => scoreUtterance(expected, line) });
      if (!heard.ok) {
        setCanRecognize(false);
        setPhase("idle");
        setHint(heard.reason === "denied" ? "Bật micro trong Cài đặt rồi thử lại." : "Không nghe rõ bằng nhận dạng giọng nói. Bạn thu âm và tự so với mẫu.");
        return;
      }
      if (!heard.alternatives.length) {
        setPhase("idle");
        setNote("Chưa nghe rõ. Bạn nói lại nhé.");
        return;
      }
      const best = heard.alternatives.reduce((top, item) => (scoreUtterance(target, item) > scoreUtterance(target, top) ? item : top), heard.alternatives[0]);
      publish(scoreUtterance(target, best), best);
      return;
    }
    if (stopRef.current) {
      await finishRecording();
      return;
    }
    try {
      const recording = await startRecording(setLevel);
      stopRef.current = recording.stop;
      setPhase("recording");
      window.setTimeout(() => {
        void finishRecording();
      }, 7000);
    } catch {
      setNote("Chưa dùng được micro. Hãy cho phép micro trong Cài đặt Safari.");
    }
  }

  const tone = score === null ? "" : score >= 85 ? "Rất giống" : score >= 60 ? "Tạm được" : "Nói lại nhé";

  return (
    <div className="card p-4">
      <p className="text-sm leading-6 text-soft">{t(hint)}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <SpeakButton text={target} label="Nghe mẫu" />
        <Button type="button" variant={phase === "recording" ? "gold" : "jade"} onClick={() => void onMic()}>
          {phase === "recording" ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          {phase === "listening" ? (micReady === "opening" ? t("Đang mở mic") : t("Đang nghe...")) : phase === "recording" ? t("Dừng") : canRecognize ? t("Nói") : t("Thu âm")}
        </Button>
      </div>
      {phase === "recording" ? (
        <div className="mt-3 flex h-8 items-end gap-1" aria-hidden>
          {Array.from({ length: 12 }, (_, index) => (
            <span
              key={index}
              className="w-1.5 rounded-full bg-jade"
              style={{ height: `${8 + ((level * 40 + index * 7) % 28)}px` }}
            />
          ))}
        </div>
      ) : null}
      {audioUrl ? (
        <audio className="mt-3 w-full" controls src={audioUrl} />
      ) : null}
      {score !== null ? (
        <p className="mt-3 text-lg font-extrabold text-jade">
          {t("{score} điểm · {tone}", { score, tone: t(tone) })}
          {heard ? <span className="mt-1 block text-sm font-semibold text-soft">{t("Máy nghe được: {text}", { text: heard })}</span> : null}
        </p>
      ) : null}
      {!canRecognize && phase === "result" && score === null ? (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {SELF_SCORES.map((item) => (
            <button
              key={item.id}
              type="button"
              className="rounded-2xl bg-[#e7f6f1] px-2 py-3 text-sm font-extrabold text-jade-deep"
              onClick={() => publish(item.score, "")}
            >
              {t(item.label)}
            </button>
          ))}
        </div>
      ) : null}
      {note ? <p className="mt-2 text-sm font-semibold text-cinnabar">{t(note)}</p> : null}
    </div>
  );
}
