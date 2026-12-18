/** Levels 1–7 use the longer recognizer, first-try scoring, and manual usage advance. */
const RELEASE_LESSONS = /^l[1-7]-/;

export function usageManualNextEnabled(lessonId?: string | null) {
  return Boolean(lessonId && RELEASE_LESSONS.test(lessonId));
}

export function scoreV2Enabled(lessonId?: string | null) {
  return Boolean(lessonId && RELEASE_LESSONS.test(lessonId));
}

export const MIC_V2_SILENCE_MS = 1200;
export const MIC_V2_MAX_MS = 6000;

export function micV2Enabled(lessonId?: string | null) {
  return Boolean(lessonId && RELEASE_LESSONS.test(lessonId));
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
  const pending = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false, channelCount: 1 } });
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

/** Most alternatives handed to the scorer from one listen. */
export const MIC_V2_MAX_ALTERNATIVES = 20;

/**
 * Build 16: every distinct line the recognizer offered, final lines first. Interim lines are kept too
 * (a later, worse interim line no longer overwrites an earlier good one), and when the recognizer split the
 * reading into several results their joined top lines are added, so the scorer can pick the best match.
 */
export function createAlternativeBag() {
  const finals: string[] = [];
  const interims: string[] = [];
  const add = (texts: string[], isFinal: boolean) => {
    let added = false;
    for (const raw of texts) {
      const text = raw.trim();
      if (!text) continue;
      if (isFinal) {
        if (finals.includes(text)) continue;
        finals.push(text);
        const at = interims.indexOf(text);
        if (at >= 0) interims.splice(at, 1);
        added = true;
      } else if (!finals.includes(text) && !interims.includes(text)) {
        interims.push(text);
        added = true;
      }
    }
    return added;
  };
  const list = () => [...finals, ...interims].slice(0, MIC_V2_MAX_ALTERNATIVES);
  return { add, list };
}

/**
 * Listen through an early empty end. One silent restart, then every final and
 * interim line heard. Silence after speech ends the turn; six seconds is the cap.
 */
export function listenMandarinV2(): Promise<ListenOutcome> {
  const forced = forcedHeard();
  if (forced) return Promise.resolve(forced);
  const Ctor = recognitionCtor();
  if (!Ctor) return Promise.resolve({ ok: false, reason: "unsupported" });
  return new Promise((resolve) => {
    let settled = false;
    let attempts = 0;
    const bag = createAlternativeBag();
    const heardAny = () => bag.list().length > 0;
    let silenceTimer = 0;
    let active: RecognitionInstance | null = null;
    const started = performance.now();
    const finish = (value: ListenOutcome) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(maxTimer);
      window.clearTimeout(silenceTimer);
      try {
        if (value.ok && value.alternatives.length > 0) active?.stop();
        else active?.abort();
      } catch { /* already stopped */ }
      resolve(value);
    };
    const maxTimer = window.setTimeout(() => finish({ ok: true, alternatives: bag.list() }), MIC_V2_MAX_MS);
    const armSilence = () => {
      window.clearTimeout(silenceTimer);
      silenceTimer = window.setTimeout(() => finish({ ok: true, alternatives: bag.list() }), MIC_V2_SILENCE_MS);
    };
    const remember = (texts: string[], isFinal: boolean) => {
      if (!texts.length) return;
      bag.add(texts, isFinal);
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
        const tops: string[] = [];
        let allFinal = true;
        for (let index = 0; index < event.results.length; index += 1) {
          const result = event.results[index];
          const texts = transcriptsOf(result);
          if (texts[0]) tops.push(texts[0]);
          allFinal = allFinal && Boolean(result?.isFinal);
          remember(texts, Boolean(result?.isFinal));
        }
        if (tops.length > 1) remember([tops.join("")], allFinal);
      };
      recognition.onerror = (event) => {
        const code = event.error || "";
        if (code === "not-allowed" || code === "service-not-allowed") finish({ ok: false, reason: "denied" });
        else if (code === "audio-capture" || code === "network") finish({ ok: true, alternatives: bag.list() });
      };
      recognition.onend = () => {
        if (settled || active !== recognition) return;
        if (heardAny()) {
          finish({ ok: true, alternatives: bag.list() });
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
