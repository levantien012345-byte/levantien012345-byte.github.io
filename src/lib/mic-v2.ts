/** Pilot. Other lessons keep the shorter one-shot recognizer and the old scoring. */
export const MIC_V2_LESSONS = ["l1-01"] as const;
export const SCORE_V2_LESSONS = ["l1-01"] as const;
export const USAGE_MANUAL_NEXT_LESSONS = ["l1-01"] as const;

export function usageManualNextEnabled(lessonId?: string | null) {
  return Boolean(lessonId && (USAGE_MANUAL_NEXT_LESSONS as readonly string[]).includes(lessonId));
}

export function scoreV2Enabled(lessonId?: string | null) {
  return Boolean(lessonId && (SCORE_V2_LESSONS as readonly string[]).includes(lessonId));
}

export const MIC_V2_SILENCE_MS = 1200;
export const MIC_V2_MAX_MS = 6000;

export function micV2Enabled(lessonId?: string | null) {
  return Boolean(lessonId && (MIC_V2_LESSONS as readonly string[]).includes(lessonId));
}

type ResultLike = ArrayLike<{ transcript?: string }> & { isFinal?: boolean };
type RecognitionEvent = { results: ArrayLike<ResultLike>; error?: string };
type RecognitionInstance = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => RecognitionInstance;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const host = window as Window & { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
}

export type ListenOutcome =
  | { ok: true; alternatives: string[] }
  | { ok: false; reason: "unsupported" | "denied" };

let warmed = false;

/** Open the mic once during a tap, then release it so lesson audio can play. */
export function prewarmLessonMic() {
  if (warmed || typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
  warmed = true;
  const pending = navigator.mediaDevices.getUserMedia({ audio: true });
  void pending.then((stream) => {
    globalThis.setTimeout(() => {
      stream.getTracks().forEach((track) => track.stop());
    }, 0);
  }).catch(() => {
    warmed = false;
  });
}

export function resetMicWarmup() {
  warmed = false;
}

/** First tap anywhere in an enabled lesson. Returns a remover. */
export function bindMicWarmup(lessonId?: string | null) {
  if (!micV2Enabled(lessonId) || typeof document === "undefined") return () => undefined;
  const tap = () => prewarmLessonMic();
  document.addEventListener("pointerdown", tap, true);
  return () => document.removeEventListener("pointerdown", tap, true);
}

function forcedHeard(): ListenOutcome | null {
  if (typeof window === "undefined") return null;
  const hook = (window as Window & { __introHeard?: string | string[] | "silence" | "denied" | "unsupported" }).__introHeard;
  if (hook == null) return null;
  if (hook === "denied") return { ok: false, reason: "denied" };
  if (hook === "unsupported") return { ok: false, reason: "unsupported" };
  if (hook === "silence") return { ok: true, alternatives: [] };
  return { ok: true, alternatives: (Array.isArray(hook) ? hook : [hook]).map((item) => item.trim()).filter(Boolean) };
}

function transcriptsOf(result: ResultLike) {
  const texts: string[] = [];
  for (let index = 0; index < result.length; index += 1) {
    const transcript = result[index]?.transcript?.trim();
    if (transcript) texts.push(transcript);
  }
  return texts;
}

/**
 * Listen through an early empty end. One silent restart, then the best
 * final or interim line. Silence after speech ends the turn; six seconds is the cap.
 */
export function listenMandarinV2(): Promise<ListenOutcome> {
  const forced = forcedHeard();
  if (forced) return Promise.resolve(forced);
  const Ctor = recognitionCtor();
  if (!Ctor) return Promise.resolve({ ok: false, reason: "unsupported" });
  return new Promise((resolve) => {
    let settled = false;
    let attempts = 0;
    let best: string[] = [];
    let bestFinal = false;
    let silenceTimer = 0;
    let active: RecognitionInstance | null = null;
    const started = performance.now();
    const finish = (value: ListenOutcome) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(maxTimer);
      window.clearTimeout(silenceTimer);
      try { active?.abort(); } catch { /* already stopped */ }
      resolve(value);
    };
    const maxTimer = window.setTimeout(() => finish({ ok: true, alternatives: best }), MIC_V2_MAX_MS);
    const armSilence = () => {
      window.clearTimeout(silenceTimer);
      silenceTimer = window.setTimeout(() => finish({ ok: true, alternatives: best }), MIC_V2_SILENCE_MS);
    };
    const remember = (texts: string[], isFinal: boolean) => {
      if (!texts.length) return;
      if (bestFinal && !isFinal) return;
      best = texts;
      bestFinal = bestFinal || isFinal;
      armSilence();
    };
    const begin = () => {
      if (settled) return;
      attempts += 1;
      const recognition = new Ctor();
      active = recognition;
      recognition.lang = "zh-CN";
      recognition.interimResults = true;
      recognition.maxAlternatives = 5;
      try { recognition.continuous = true; } catch { /* Safari may reject the flag */ }
      recognition.onresult = (event) => {
        for (let index = 0; index < event.results.length; index += 1) {
          const result = event.results[index];
          remember(transcriptsOf(result), Boolean(result?.isFinal));
        }
      };
      recognition.onerror = (event) => {
        const code = event.error || "";
        if (code === "not-allowed" || code === "service-not-allowed") finish({ ok: false, reason: "denied" });
      };
      recognition.onend = () => {
        if (settled || active !== recognition) return;
        if (best.length) {
          finish({ ok: true, alternatives: best });
          return;
        }
        if (attempts < 2 && performance.now() - started < MIC_V2_MAX_MS) {
          begin();
          return;
        }
        finish({ ok: true, alternatives: [] });
      };
      try {
        recognition.start();
      } catch {
        finish({ ok: false, reason: "unsupported" });
      }
    };
    begin();
  });
}
