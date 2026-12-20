/** Levels 1–7 use the longer recognizer, first-try scoring, and manual usage advance. */
import { scoreSpoken } from "./spoken-score";

const RELEASE_LESSONS = /^l[1-7]-/;

export function usageManualNextEnabled(lessonId?: string | null) {
  return Boolean(lessonId && RELEASE_LESSONS.test(lessonId));
}

export function scoreV2Enabled(lessonId?: string | null) {
  return Boolean(lessonId && RELEASE_LESSONS.test(lessonId));
}

/** v33: silence after the last heard line before scoring (was 1200 ms). */
export const MIC_V2_SILENCE_MS = 550;
/** v33: slightly longer pause allowed for sentences longer than 4 Chinese characters. */
export const MIC_V2_SILENCE_LONG_MS = 650;
export const MIC_V2_MAX_MS = 6000;
/** v33: cap for short targets (4 Chinese characters or fewer). */
export const MIC_V2_MAX_SHORT_MS = 4500;
/** v33: after a final result on a longer sentence, wait this briefly for a simultaneous final chunk. */
export const MIC_V2_FINAL_DEBOUNCE_MS = 180;
/** v33: a result scoring at least this against the target finishes at once. */
export const MIC_V2_EARLY_SCORE = 85;
/** v33: if the browser never fires onaudiostart, treat the mic as open after this long. */
export const MIC_V2_READY_FALLBACK_MS = 350;
/** v33: targets up to this many Chinese characters finish as soon as a final result arrives. */
export const MIC_V2_SHORT_TARGET_CHARS = 4;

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
  onaudiostart?: (() => void) | null;
  onstart?: (() => void) | null;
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
let warmStream: MediaStream | null = null;
let recognitionsActive = 0;

function stopTracks(stream: MediaStream | null) {
  try { stream?.getTracks().forEach((track) => track.stop()); } catch { /* already stopped */ }
}

/** v33: true while a speech recognition session owns the microphone. */
export function micRecognitionActive() {
  return recognitionsActive > 0;
}

/** v33: release any warm-up stream so it never holds the mic while recognition runs (iPhone drops the first read otherwise). */
export function releaseMicWarmup() {
  stopTracks(warmStream);
  warmStream = null;
}

/** Open the mic once during a tap, then release it so lesson audio can play. Never while recognition is listening. */
export function prewarmLessonMic() {
  if (warmed || typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
  // v33: opening getUserMedia next to an active SpeechRecognition session makes iPhone Safari lose the first utterance.
  if (recognitionsActive > 0) return;
  warmed = true;
  const pending = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false, channelCount: 1 } });
  void pending.then((stream) => {
    if (recognitionsActive > 0) {
      stopTracks(stream);
      warmed = false;
      return;
    }
    warmStream = stream;
    globalThis.setTimeout(() => {
      if (warmStream === stream) warmStream = null;
      stopTracks(stream);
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
  const tap = (event: Event) => {
    // v33: the mic button's own tap starts recognition right after pointerdown, so do not open getUserMedia for it.
    const target = event.target as (Element & { closest?: (selector: string) => Element | null }) | null;
    if (target && typeof target.closest === "function" && target.closest("[data-mic-button]")) return;
    prewarmLessonMic();
  };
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

export type ListenMandarinV2Options = {
  /** Expected reading. Enables early finish on a high-scoring match and picks the timings. */
  target?: string;
  /** Scores one heard line against the target (0–100). Defaults to the lesson scorer when a target is given. */
  scorer?: (target: string, heard: string) => number;
  /** Abort the listen; resolves with whatever was heard. */
  signal?: AbortSignal;
  /** Called once when the microphone is actually open (onaudiostart, or a short fallback). */
  onReady?: () => void;
  stopEarlyScore?: number;
  silenceMs?: number;
  maxMs?: number;
};

export type ListenHandle = Promise<ListenOutcome> & {
  /** Finish now and return what has been heard so far. */
  finishNow: () => void;
  /** Same as finishNow (kept for callers that think of it as cancelling the wait). */
  abort: () => void;
};

function defaultScorer(target: string, heard: string) {
  return scoreSpoken(target, heard).score;
}

function hanziCount(text: string) {
  return [...text].filter((char) => /[\u3400-\u9fff\uf900-\ufaff]/.test(char)).length;
}

let activeSession: { finishNow: () => void; promise: ListenHandle } | null = null;

/** v33: true while a v2 listen is running (the mic button can then finish it instead of starting another). */
export function isListenActive() {
  return activeSession !== null;
}

/**
 * v33: tap-to-score. If a listen is running, finish it now with what was heard and return true,
 * so the caller must NOT start a second, overlapping recognition session.
 */
export function finishActiveListen() {
  if (!activeSession) return false;
  activeSession.finishNow();
  return true;
}

// v33: readiness of the microphone, shared with the UI ("Đang mở mic" until the mic is really open).
type ReadyState = "idle" | "opening" | "ready";
let readyState: ReadyState = "idle";
const readyListeners = new Set<() => void>();
function setReadyState(next: ReadyState) {
  if (readyState === next) return;
  readyState = next;
  readyListeners.forEach((listener) => listener());
}
export function micReadyState() {
  return readyState;
}
export function subscribeMicReady(listener: () => void) {
  readyListeners.add(listener);
  return () => {
    readyListeners.delete(listener);
  };
}

/**
 * Listen through an early empty end. One silent restart, then every final and
 * interim line heard.
 *
 * v33: with a target, any heard line scoring >= 85 finishes at once; a final result finishes at once
 * for short targets (or after 180 ms for longer sentences); otherwise 550 ms (650 ms for long
 * sentences) of silence after the last heard line ends the turn. The cap is 4.5 s for short targets
 * and 6 s otherwise. Calling it again while a listen runs finishes that listen instead of starting
 * a second session.
 */
export function listenMandarinV2(options: ListenMandarinV2Options = {}): ListenHandle {
  const forced = forcedHeard();
  if (forced) {
    options.onReady?.();
    return attachHandle(Promise.resolve(forced), () => undefined);
  }
  if (activeSession) {
    const running = activeSession;
    running.finishNow();
    return running.promise;
  }
  const Ctor = recognitionCtor();
  if (!Ctor) return attachHandle(Promise.resolve({ ok: false, reason: "unsupported" }), () => undefined);

  const target = options.target?.trim() ?? "";
  const chars = hanziCount(target);
  const short = !target || chars <= MIC_V2_SHORT_TARGET_CHARS;
  const silenceMs = options.silenceMs ?? (short ? MIC_V2_SILENCE_MS : MIC_V2_SILENCE_LONG_MS);
  const maxMs = options.maxMs ?? (target && short ? MIC_V2_MAX_SHORT_MS : MIC_V2_MAX_MS);
  const earlyScore = options.stopEarlyScore ?? MIC_V2_EARLY_SCORE;
  const scorer = options.scorer ?? (target ? defaultScorer : null);

  let finishNow: () => void = () => undefined;
  let handle: ListenHandle | null = null;
  const promise = new Promise<ListenOutcome>((resolve) => {
    let settled = false;
    let attempts = 0;
    const bag = createAlternativeBag();
    const heardAny = () => bag.list().length > 0;
    let silenceTimer = 0;
    let finalTimer = 0;
    let readyTimer = 0;
    let ready = false;
    let active: RecognitionInstance | null = null;
    const started = performance.now();
    recognitionsActive += 1;
    releaseMicWarmup();
    setReadyState("opening");
    const markReady = () => {
      if (ready || settled) return;
      ready = true;
      window.clearTimeout(readyTimer);
      setReadyState("ready");
      try { options.onReady?.(); } catch { /* UI callback */ }
    };
    const finish = (value: ListenOutcome) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(maxTimer);
      window.clearTimeout(silenceTimer);
      window.clearTimeout(finalTimer);
      window.clearTimeout(readyTimer);
      options.signal?.removeEventListener("abort", onAbort);
      recognitionsActive = Math.max(0, recognitionsActive - 1);
      setReadyState("idle");
      if (handle && activeSession?.promise === handle) activeSession = null;
      try {
        if (value.ok && value.alternatives.length > 0) active?.stop();
        else active?.abort();
      } catch { /* already stopped */ }
      resolve(value);
    };
    const finishHeard = () => finish({ ok: true, alternatives: bag.list() });
    finishNow = finishHeard;
    const onAbort = () => finishHeard();
    options.signal?.addEventListener("abort", onAbort);
    const maxTimer = window.setTimeout(finishHeard, maxMs);
    readyTimer = window.setTimeout(markReady, MIC_V2_READY_FALLBACK_MS);
    const armSilence = () => {
      window.clearTimeout(silenceTimer);
      silenceTimer = window.setTimeout(finishHeard, silenceMs);
    };
    const remember = (texts: string[], isFinal: boolean) => {
      if (!texts.length) return;
      bag.add(texts, isFinal);
      armSilence();
    };
    const matchesTarget = (texts: string[]) => {
      if (!target || !scorer) return false;
      return texts.some((text) => {
        try { return scorer(target, text) >= earlyScore; } catch { return false; }
      });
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
      recognition.onaudiostart = () => {
        if (active === recognition) markReady();
      };
      recognition.onresult = (event) => {
        if (settled || active !== recognition) return;
        markReady();
        const tops: string[] = [];
        let allFinal = true;
        let sawFinal = false;
        const batch: string[] = [];
        for (let index = 0; index < event.results.length; index += 1) {
          const result = event.results[index];
          const texts = transcriptsOf(result);
          if (texts[0]) tops.push(texts[0]);
          allFinal = allFinal && Boolean(result?.isFinal);
          if (result?.isFinal && texts.length) sawFinal = true;
          batch.push(...texts);
          remember(texts, Boolean(result?.isFinal));
        }
        if (tops.length > 1) {
          const joined = tops.join("");
          batch.push(joined);
          remember([joined], allFinal);
        }
        // v33: a strong match (interim or final) is scored at once, with no silence wait.
        if (matchesTarget(batch) || matchesTarget(bag.list())) {
          finishHeard();
          return;
        }
        // v33: a final result ends the turn promptly instead of waiting for the silence timer.
        if (sawFinal) {
          if (short || !target) {
            finishHeard();
            return;
          }
          window.clearTimeout(finalTimer);
          finalTimer = window.setTimeout(finishHeard, MIC_V2_FINAL_DEBOUNCE_MS);
        }
      };
      recognition.onerror = (event) => {
        const code = event.error || "";
        if (code === "not-allowed" || code === "service-not-allowed") finish({ ok: false, reason: "denied" });
        else if (code === "audio-capture" || code === "network") finishHeard();
      };
      recognition.onend = () => {
        if (settled || active !== recognition) return;
        if (heardAny()) {
          finishHeard();
          return;
        }
        if (attempts < 2 && performance.now() - started < maxMs) {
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
  handle = attachHandle(promise, () => finishNow());
  // A synchronous failure (start threw) may already have settled the listen.
  void promise.then(
    () => {
      if (activeSession?.promise === handle) activeSession = null;
    },
    () => undefined,
  );
  let done = false;
  void promise.then(() => { done = true; }, () => { done = true; });
  if (!done) activeSession = { finishNow: () => finishNow(), promise: handle };
  return handle;
}

function attachHandle(promise: Promise<ListenOutcome>, finishNow: () => void): ListenHandle {
  const handle = promise as ListenHandle;
  handle.finishNow = finishNow;
  handle.abort = finishNow;
  return handle;
}
