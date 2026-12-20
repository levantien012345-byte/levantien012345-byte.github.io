import { getCleanMicStream } from "./mic-constraints";
import { vocabClipIdSync } from "./clip-id";
import { loadNeuralChinese } from "./neural-voice";
type RecognitionEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
  error?: string;
};

type RecognitionInstance = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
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
  const host = window as Window & {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
}

export function recognitionSupported() {
  return recognitionCtor() !== null;
}

export function speakSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function pickChineseVoice() {
  const voices = window.speechSynthesis.getVoices();
  const matches = voices.filter((voice) => /zh([-_]CN)?|Chinese|中文|普通话|Ting/i.test(`${voice.lang} ${voice.name}`));
  return matches.find((voice) => /zh[-_]CN/i.test(voice.lang)) ?? matches[0] ?? null;
}

let audioMuted = false;
let mutedNotice: (() => void) | null = null;
let noticedAt = 0;

/** App-wide mute. Web Audio ignores the iPhone ring switch, so this is the switch that actually stops sound. */
export function setAudioMuted(muted: boolean) {
  audioMuted = muted;
  if (muted) stopSpeaking();
}

export function setMutedNotice(notice: (() => void) | null) {
  mutedNotice = notice;
}

function noteMuted() {
  const now = Date.now();
  if (!mutedNotice || now - noticedAt < 1500) return;
  noticedAt = now;
  mutedNotice();
}

export function soundsMuted(muted = false) {
  return audioMuted || muted;
}

const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
let sharedAudio: HTMLAudioElement | null = null;
/** v37: true once a real lesson clip started on the shared element inside this page (the silent unlock played). */
let lessonAudioUnlocked = false;
/** Set when the microphone was used (recognition / getUserMedia); iOS can leave the element wedged afterwards. */
let micUsedSincePlay = false;

function makeLessonAudio() {
  const audio = document.createElement("audio");
  audio.setAttribute("playsinline", "true");
  audio.setAttribute("webkit-playsinline", "true");
  audio.preload = "auto";
  audio.setAttribute("data-lesson-audio", "true");
  audio.style.position = "fixed";
  audio.style.left = "-9999px";
  audio.style.width = "0";
  audio.style.height = "0";
  document.body.appendChild(audio);
  return audio;
}

function lessonAudio() {
  if (typeof window === "undefined") return null;
  if (!sharedAudio) sharedAudio = makeLessonAudio();
  return sharedAudio;
}

/** v37: call when the microphone opens, so the next clip checks the element is still usable. */
export function noteMicUsed() {
  micUsedSincePlay = true;
}

/**
 * v37: after microphone use iPhone Safari can leave the shared <audio> element unable to play.
 * Replace it with a fresh element (kept unlocked by the silent clip when the old one had been unlocked).
 */
export function recreateLessonAudio() {
  if (typeof window === "undefined") return null;
  const old = sharedAudio;
  if (old) {
    try {
      old.pause();
      old.removeAttribute("src");
      old.load();
      old.remove();
    } catch {
      // The old element is dropped either way.
    }
  }
  sharedAudio = makeLessonAudio();
  if (lessonAudioUnlocked) {
    try {
      sharedAudio.src = SILENT_WAV;
      const pending = sharedAudio.play();
      if (pending) pending.catch(() => undefined);
    } catch {
      // Playback is retried by the caller.
    }
  }
  return sharedAudio;
}

/** Listeners a clip player attached to the shared element, moved along when the element is replaced. */
type ClipHooks = { ended: () => void; error: () => void };
const clipHooks = new WeakMap<HTMLAudioElement, ClipHooks>();

/** v37: attach the ended/error handlers of one clip play, replacing any left from an earlier play. */
export function setClipHooks(audio: HTMLAudioElement, hooks: ClipHooks) {
  clearClipHooks(audio);
  clipHooks.set(audio, hooks);
  audio.addEventListener("ended", hooks.ended);
  audio.addEventListener("error", hooks.error);
}

/** v37: remove this play's ended/error handlers so they never fire on a later play. */
export function clearClipHooks(audio: HTMLAudioElement | null) {
  if (!audio) return;
  const hooks = clipHooks.get(audio);
  if (!hooks) return;
  audio.removeEventListener("ended", hooks.ended);
  audio.removeEventListener("error", hooks.error);
  clipHooks.delete(audio);
}

function moveClipHooks(from: HTMLAudioElement, to: HTMLAudioElement) {
  const hooks = clipHooks.get(from);
  if (!hooks) return;
  clearClipHooks(from);
  setClipHooks(to, hooks);
}

/**
 * v37: play a clip on the shared lesson element from its start.
 * Always rewinds to 0. When play() fails for a reason other than autoplay being refused (a wedged element
 * after microphone use, an iOS audio-session change), the element is reset and, if that fails too, replaced
 * by a fresh one, and playback is retried once. Resolves with the element that is actually playing.
 */
export function playLessonClip(
  audio: HTMLAudioElement,
  src: string,
  options: { rate?: number; onFail?: (error: unknown) => void } = {},
): { cancel: () => void; element: () => HTMLAudioElement } {
  let cancelled = false;
  let current = audio;
  const rewind = (element: HTMLAudioElement) => {
    try {
      element.currentTime = 0;
    } catch {
      // A seek before metadata can be refused; playback then starts at the beginning anyway.
    }
  };
  const attempt = (element: HTMLAudioElement, stage: number) => {
    if (cancelled) return;
    try {
      element.pause();
    } catch {
      // ignore
    }
    if (element.getAttribute("src") !== src || element.error) {
      element.src = src;
      try {
        element.load();
      } catch {
        // ignore
      }
    }
    rewind(element);
    if (options.rate) element.playbackRate = options.rate;
    if (element.muted) element.muted = false;
    let pending: Promise<void> | undefined;
    try {
      pending = element.play();
    } catch (error) {
      recover(element, stage, error);
      return;
    }
    const started = () => {
      if (cancelled) return;
      lessonAudioUnlocked = true;
      micUsedSincePlay = false;
    };
    if (!pending) {
      started();
      return;
    }
    pending.then(started).catch((error: unknown) => {
      if (cancelled) return;
      const name = error instanceof Error ? error.name : "";
      // A newer play() or a deliberate stop interrupted this one.
      if (name === "AbortError") return;
      recover(element, stage, error);
    });
  };
  const recover = (element: HTMLAudioElement, stage: number, error: unknown) => {
    const name = error instanceof Error ? error.name : "";
    if (stage >= 2 || name === "NotAllowedError") {
      options.onFail?.(error);
      return;
    }
    if (stage === 0) {
      // First retry: reset the same element so it reloads the clip.
      try {
        element.removeAttribute("src");
        element.load();
      } catch {
        // ignore
      }
      element.src = src;
      attempt(element, 1);
      return;
    }
    // Second retry: a fresh element, carrying this play's listeners.
    const fresh = recreateLessonAudio();
    if (!fresh) {
      options.onFail?.(error);
      return;
    }
    moveClipHooks(element, fresh);
    fresh.dataset.clipId = element.dataset.clipId ?? "";
    fresh.dataset.clipSlow = element.dataset.clipSlow ?? "0";
    fresh.dataset.clipSrc = src;
    current = fresh;
    attempt(fresh, 2);
  };
  // After microphone use, an element left in an error state is replaced before the first attempt.
  if (micUsedSincePlay && (audio.error || audio.muted)) {
    const fresh = recreateLessonAudio();
    if (fresh && fresh !== audio) {
      moveClipHooks(audio, fresh);
      current = fresh;
    }
  }
  attempt(current, micUsedSincePlay && current !== audio ? 1 : 0);
  return {
    cancel: () => {
      cancelled = true;
    },
    element: () => current,
  };
}

/**
 * Call from the tap that enters a card. Resumes the audio context and the
 * speech engine only. A speak-then-cancel here leaves iPhone Safari's queue
 * paused, so the word that auto-plays next is silent while the card still
 * looks like it is reading.
 */
export function unlockLessonAudio() {
  primeAudio();
  const audio = lessonAudio();
  if (audio) {
    audio.src = SILENT_WAV;
    const pending = audio.play();
    if (pending) pending.then(() => { lessonAudioUnlocked = true; }).catch(() => undefined);
    else lessonAudioUnlocked = true;
  }
  if (!speakSupported()) return;
  try {
    window.speechSynthesis.getVoices();
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
  } catch {
    // The audio element play() above is the unlock if speech is refused.
  }
}

let speakGeneration = 0;
let speakTimer = 0;
let spokenText = "";
let spokenAt = 0;

/** True when this exact line was just started from a tap, so auto-play must not say it again. */
export function spokenJustNow(text: string) {
  return text !== "" && spokenText === text && performance.now() - spokenAt < 4000;
}

function clearSpeechQueue() {
  window.clearTimeout(speakTimer);
  speakTimer = 0;
  if (!speakSupported()) return;
  const synth = window.speechSynthesis;
  if (synth.paused) synth.resume();
  synth.cancel();
}

/** Must be called from a tap. iOS Safari drops speech that waits on a promise. */
export function speakChinese(text: string, muted = false, rate = 0.86) {
  if (audioMuted) {
    noteMuted();
    return false;
  }
  if (muted || !text.trim()) return false;
  beginSpeech(text, rate, {});
  return true;
}

export function stopSpeaking() {
  speakGeneration += 1;
  clearSpeechQueue();
  sharedAudio?.pause();
}

/** Bump the speech owner and stop whatever is playing. Returns the new token. */
export function claimSpeechTurn(text: string) {
  speakGeneration += 1;
  spokenText = text;
  spokenAt = performance.now();
  sharedAudio?.pause();
  if (speakSupported()) window.speechSynthesis.cancel();
  return speakGeneration;
}

export function speechIsCurrent(token: number) {
  return speakGeneration === token;
}

export function takeLessonAudio() {
  return lessonAudio();
}

/**
 * One owner for the model voice. A newer call drops the previous timer, so a
 * word is spoken once. cancel() in the same turn as speak() makes iPhone Safari
 * drop the utterance or play it twice, so a busy queue is cleared and the new
 * line waits a beat. An idle queue speaks immediately, still inside a tap.
 */

/**
 * Standard voice. Lines without a studio clip are read by the neural Chinese voice
 * (sayhi-name-tts MP3) on the shared lesson <audio> element. The device speechSynthesis
 * voice is used only when that audio cannot be fetched or decoded (offline).
 */
function beginSpeech(
  text: string,
  rate: number,
  hooks: { onStart?: () => void; onEnd?: () => void; onError?: (error: string) => void; prepare?: (utterance: SpeechSynthesisUtterance) => void },
) {
  const mine = ++speakGeneration;
  spokenText = text;
  spokenAt = performance.now();
  window.clearTimeout(speakTimer);
  const lastResort = () => {
    if (mine !== speakGeneration) return;
    speakGeneration -= 1;
    beginSystemSpeech(text, rate, hooks);
  };
  const audio = lessonAudio();
  if (!audio || !text.trim() || (typeof navigator !== "undefined" && navigator.onLine === false)) {
    lastResort();
    return;
  }
  void loadNeuralChinese(text).then((url) => {
    if (mine !== speakGeneration) return;
    if (!url) {
      lastResort();
      return;
    }
    audio.pause();
    audio.src = url;
    audio.dataset.clipId = vocabClipIdSync(text);
    audio.dataset.clipSlow = "0";
    audio.dataset.clipSrc = audio.src;
    audio.playbackRate = Math.max(0.25, Math.min(4, rate / 0.86));
    let done = false;
    const finish = () => {
      if (done || mine !== speakGeneration) return;
      done = true;
      hooks.onEnd?.();
    };
    audio.onended = finish;
    audio.onerror = () => {
      if (done || mine !== speakGeneration) return;
      done = true;
      lastResort();
    };
    const pending = audio.play();
    if (pending) {
      pending.then(() => {
        if (mine === speakGeneration) hooks.onStart?.();
      }).catch((error: unknown) => {
        if (done || mine !== speakGeneration) return;
        const name = error && typeof error === "object" && "name" in error ? String((error as { name: unknown }).name) : "";
        done = true;
        // Autoplay refused: report it so the card shows its tap hint. Never switch to the device voice.
        if (name === "NotAllowedError") hooks.onError?.("not-allowed");
        else lastResort();
      });
    } else {
      hooks.onStart?.();
    }
  });
}

function beginSystemSpeech(
  text: string,
  rate: number,
  hooks: { onStart?: () => void; onEnd?: () => void; onError?: (error: string) => void; prepare?: (utterance: SpeechSynthesisUtterance) => void },
) {
  const mine = ++speakGeneration;
  spokenText = text;
  spokenAt = performance.now();
  window.clearTimeout(speakTimer);
  if (!speakSupported()) {
    hooks.onError?.("synthesis-unavailable");
    return;
  }
  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  utterance.rate = rate;
  const voice = pickChineseVoice();
  if (voice) utterance.voice = voice;
  hooks.prepare?.(utterance);
  utterance.onstart = () => {
    if (mine === speakGeneration) hooks.onStart?.();
  };
  utterance.onend = () => {
    if (mine === speakGeneration) hooks.onEnd?.();
  };
  utterance.onerror = (event) => {
    if (mine !== speakGeneration) return;
    if (event.error === "interrupted" || event.error === "canceled") return;
    hooks.onError?.(event.error);
  };
  const go = () => {
    if (mine !== speakGeneration) return;
    try {
      if (synth.paused) synth.resume();
      synth.speak(utterance);
      speakTimer = window.setTimeout(() => {
        if (mine === speakGeneration && synth.paused) synth.resume();
      }, 50);
    } catch (error) {
      hooks.onError?.(error instanceof Error ? error.message : "failed");
    }
  };
  // An idle engine speaks inside the tap. A stuck "speaking" flag is cleared
  // and the new line is spoken once, on the next beat, so cancel() does not
  // eat it or play it twice.
  if (synth.speaking || synth.pending) {
    if (synth.paused) synth.resume();
    synth.cancel();
    speakTimer = window.setTimeout(go, 80);
  } else {
    go();
  }
}

/**
 * Play the model line on the unlocked speech engine. A new utterance is required
 * because the text changes; the synthesis object and the shared audio element stay
 * the ones unlocked on the way into the lesson. onBlocked only when speak/play is
 * actually refused. A muted call ends immediately without speaking.
 */
export function playModel(
  text: string,
  options: { muted?: boolean; rate?: number; defer?: boolean; onEnd?: () => void; onBlocked?: () => void } = {},
) {
  let settled = false;
  let spokenAt = 0;
  let cap = 0;
  const finish = (kind: "end" | "blocked") => {
    if (settled) return;
    settled = true;
    window.clearTimeout(cap);
    if (kind === "end") options.onEnd?.();
    else options.onBlocked?.();
  };
  const mine = speakGeneration + 1;
  const cancel = () => {
    if (settled) return;
    settled = true;
    window.clearTimeout(cap);
    if (speakGeneration === mine) stopSpeaking();
  };
  if (audioMuted || options.muted || !text.trim()) {
    finish("end");
    return cancel;
  }
  if (typeof window === "undefined") {
    finish("blocked");
    return cancel;
  }
  const rate = options.rate || 0.86;
  const han = [...text].filter((char) => /[\u3400-\u9fff]/.test(char)).length || 1;
  const per = Math.max(170, Math.round(320 / rate));
  if (options.defer && spokenJustNow(text)) {
    cap = window.setTimeout(() => finish("end"), per * han + 700);
    return cancel;
  }
  const launch = () => {
    beginSpeech(text, rate, {
      onStart: () => {
        spokenAt = performance.now();
      },
      onEnd: () => {
        if (settled) return;
        if (spokenAt > 0 && performance.now() - spokenAt < 250) return;
        finish("end");
      },
      onError: (error) => {
        if (settled) return;
        if (error === "not-allowed" || error === "synthesis-unavailable" || error === "audio-busy") finish("blocked");
      },
    });
    cap = window.setTimeout(() => finish("end"), per * han + 700);
  };
  // Auto-play waits a beat so a remount cleanup can cancel it before speak().
  // Otherwise the first speak has already started and the second one plays too.
  if (options.defer) {
    const timer = window.setTimeout(launch, 40);
    const deferred = cancel;
    return () => {
      window.clearTimeout(timer);
      deferred();
    };
  }
  launch();
  return cancel;
}

/**
 * Speak one line and reveal hanzi one at a time.
 * Nothing is revealed at the start. iOS Safari often emits a single boundary at the
 * end of the utterance, so that event is ignored and a clock drives the reveal instead.
 * Orderly per-character boundaries, when the browser actually sends them, pull the reveal forward.
 */
export function speakLine(
  text: string,
  options: { muted?: boolean; rate?: number; onReveal?: (count: number) => void; onEnd?: () => void; notice?: boolean },
) {
  const hanAt: number[] = [];
  [...text].forEach((char, index) => {
    if (/[\u3400-\u9fff]/.test(char)) hanAt.push(index);
  });
  const rate = options.rate || 0.86;
  const per = Math.max(170, Math.round(280 / rate));
  let ended = false;
  let revealed = 0;
  let raf = 0;
  let cap = 0;
  let started = performance.now();
  const revealTo = (count: number) => {
    const next = Math.max(revealed, Math.min(hanAt.length, count));
    if (next === revealed) return;
    revealed = next;
    options.onReveal?.(next);
  };
  const frame = (now: number) => {
    if (ended) return;
    revealTo(Math.floor((now - started) / per));
    if (revealed < hanAt.length) raf = requestAnimationFrame(frame);
  };
  const finish = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    window.clearTimeout(cap);
    revealTo(hanAt.length);
    options.onEnd?.();
  };
  const cancel = () => {
    ended = true;
    cancelAnimationFrame(raf);
    window.clearTimeout(cap);
    stopSpeaking();
  };
  let clocked = false;
  const startClock = () => {
    if (clocked || ended) return;
    clocked = true;
    started = performance.now();
    raf = requestAnimationFrame(frame);
    cap = window.setTimeout(finish, per * hanAt.length + 900);
  };
  if (audioMuted && options.notice) noteMuted();
  if (!audioMuted && !options.muted && text.trim()) {
    window.setTimeout(startClock, 400);
    beginSpeech(text, rate, {
      onStart: startClock,
      onError: startClock,
      onEnd: finish,
      prepare: (utterance) => {
        utterance.onboundary = (event) => {
          if (ended) return;
          const at = event.charIndex;
          if (typeof at !== "number" || at < 0) return;
          const count = hanAt.filter((index) => index <= at).length;
          const elapsed = performance.now() - started;
          if (elapsed < 50 || count - revealed > 1) return;
          if (elapsed < (count - 1) * per * 0.4) return;
          revealTo(count);
        };
      },
    });
  } else {
    startClock();
  }
  return cancel;
}

let audioCtx: AudioContext | null = null;

export function primeSpeech() {
  if (!speakSupported()) return;
  window.speechSynthesis.getVoices();
}

export function primeAudio() {
  primeSpeech();
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  void audioCtx.resume().catch(() => undefined);
}

function tone(freq: number, start: number, duration: number, volume: number, type: OscillatorType = "sine") {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** Short cues synthesized in the browser. Call after primeAudio() from a tap so iOS Safari can play them. */
export function playCue(kind: "ting" | "soft" | "jingle" | "celebrate", muted: boolean) {
  if (audioMuted || muted) return;
  primeAudio();
  if (!audioCtx) return;
  const run = () => {
    if (!audioCtx) return;
    try {
      const t = audioCtx.currentTime + 0.02;
      if (kind === "ting") {
        tone(880, t, 0.12, 0.07);
        tone(1320, t + 0.09, 0.18, 0.05);
      } else if (kind === "soft") {
        tone(311, t, 0.28, 0.035, "triangle");
      } else if (kind === "jingle") {
        [523, 659, 784, 1046].forEach((freq, index) => tone(freq, t + index * 0.09, 0.22, 0.06));
      } else {
        [523, 659, 784, 1046, 784, 1174].forEach((freq, index) => tone(freq, t + index * 0.13, 0.28, 0.06));
      }
    } catch {
      // A browser without an audio device rejects playback. The lesson still continues.
    }
  };
  if (audioCtx.state === "suspended") void audioCtx.resume().then(run).catch(run);
  else run();
}

export function playChime(kind: "ok" | "bad" | "xp", muted: boolean) {
  if (audioMuted || muted || !audioCtx) return;
  const notes = kind === "bad" ? [196] : kind === "xp" ? [523, 659, 784] : [494, 659];
  notes.forEach((freq, index) => {
    const osc = audioCtx!.createOscillator();
    const gain = audioCtx!.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(audioCtx!.destination);
    const start = audioCtx!.currentTime + index * 0.07;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.05, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    osc.start(start);
    osc.stop(start + 0.18);
  });
}

export type ListenOutcome =
  | { ok: true; alternatives: string[] }
  | { ok: false; reason: "unsupported" | "denied" };

type HeardHook = string | string[] | "silence" | "denied" | "unsupported";

function forcedHeard(): ListenOutcome | null {
  if (typeof window === "undefined") return null;
  const hook = (window as Window & { __introHeard?: HeardHook }).__introHeard;
  if (hook == null) return null;
  if (hook === "denied") return { ok: false, reason: "denied" };
  if (hook === "unsupported") return { ok: false, reason: "unsupported" };
  if (hook === "silence") return { ok: true, alternatives: [] };
  return { ok: true, alternatives: (Array.isArray(hook) ? hook : [hook]).map((item) => item.trim()).filter(Boolean) };
}

/** True when this device can recognise speech at all. iPhone app web views often cannot. */
export function speechRecognitionAvailable() {
  return recognitionCtor() !== null;
}

/** Listen once for Mandarin. Starts synchronously so iOS Safari keeps the user gesture. */
export function listenChinese(timeoutMs = 8000): Promise<ListenOutcome> {
  const forced = forcedHeard();
  if (forced) return Promise.resolve(forced);
  const Ctor = recognitionCtor();
  if (!Ctor) return Promise.resolve({ ok: false, reason: "unsupported" });
  return new Promise((resolve) => {
    const recognition = new Ctor();
    let settled = false;
    let alternatives: string[] = [];
    const finish = (value: ListenOutcome) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      try { recognition.abort(); } catch { /* already stopped */ }
      resolve(value);
    };
    const timer = window.setTimeout(() => finish({ ok: true, alternatives }), timeoutMs);
    recognition.lang = "zh-CN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 5;
    recognition.onresult = (event) => {
      const latest = event.results[event.results.length - 1];
      const next: string[] = [];
      if (latest) {
        for (let index = 0; index < latest.length; index += 1) {
          const transcript = latest[index]?.transcript?.trim();
          if (transcript) next.push(transcript);
        }
      }
      if (next.length) alternatives = next;
    };
    recognition.onerror = (event) => {
      const code = event.error || "";
      if (code === "not-allowed" || code === "service-not-allowed") finish({ ok: false, reason: "denied" });
      else if (code === "no-speech") finish({ ok: true, alternatives: [] });
    };
    recognition.onend = () => finish({ ok: true, alternatives });
    try {
      recognition.start();
    } catch {
      finish({ ok: false, reason: "unsupported" });
    }
  });
}

export function listenOnce(timeoutMs = 8000) {
  const Ctor = recognitionCtor();
  if (!Ctor) return Promise.reject(new Error("unsupported"));
  return new Promise<string>((resolve, reject) => {
    const recognition = new Ctor();
    let settled = false;
    const finish = (action: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      action();
    };
    const timer = window.setTimeout(() => {
      recognition.abort();
      finish(() => reject(new Error("timeout")));
    }, timeoutMs);
    recognition.lang = "zh-CN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      finish(() => resolve(transcript));
    };
    recognition.onerror = (event) => {
      finish(() => reject(new Error(event.error || "speech-error")));
    };
    recognition.onend = () => {
      finish(() => reject(new Error("no-speech")));
    };
    try {
      recognition.start();
    } catch (error) {
      finish(() => reject(error instanceof Error ? error : new Error("speech-error")));
    }
  });
}

export async function startRecording(onLevel?: (level: number) => void) {
  const stream = await getCleanMicStream();
  const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
    ? "audio/webm;codecs=opus"
    : MediaRecorder.isTypeSupported("audio/mp4")
      ? "audio/mp4"
      : "";
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const chunks: Blob[] = [];
  recorder.addEventListener("dataavailable", (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  });

  const audio = new AudioContext();
  const source = audio.createMediaStreamSource(stream);
  const analyser = audio.createAnalyser();
  analyser.fftSize = 256;
  source.connect(analyser);
  const bins = new Uint8Array(analyser.frequencyBinCount);
  let frame = 0;
  const watch = () => {
    analyser.getByteFrequencyData(bins);
    const average = bins.reduce((sum, value) => sum + value, 0) / bins.length / 255;
    onLevel?.(average);
    frame = window.requestAnimationFrame(watch);
  };
  frame = window.requestAnimationFrame(watch);
  recorder.start();

  return {
    stop: () =>
      new Promise<Blob>((resolve) => {
        recorder.addEventListener("stop", () => {
          window.cancelAnimationFrame(frame);
          stream.getTracks().forEach((track) => track.stop());
          void audio.close();
          resolve(new Blob(chunks, { type: recorder.mimeType || "audio/mp4" }));
        }, { once: true });
        if (recorder.state !== "inactive") recorder.stop();
        else resolve(new Blob(chunks, { type: recorder.mimeType || "audio/mp4" }));
      }),
  };
}
