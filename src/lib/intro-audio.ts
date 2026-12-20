/**
 * v31: studio-quality recorded audio + karaoke sequencing for the 3-step Beginner Foundation Intro.
 *
 * All clips are pre-recorded MP3s (edge-tts zh-CN-XiaoxiaoNeural, same voice and encoder as the course clips)
 * under /audio/intro/. Every clip plays on ONE shared <audio> element. That element is unlocked
 * synchronously inside the learner's tap (ProfileSetup "Tiếp tục", Profile "Xem lại hướng dẫn nền tảng",
 * and every tap inside the intro), and the karaoke sequence chains the next clip from the same element's
 * "ended" event, so iPhone Safari lets the whole sequence play without another tap.
 *
 * Another language app swaps INTRO_CLIPS (its own recorded sounds) and keeps this player.
 */

export const INTRO_INITIALS = ["b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "zh", "ch", "sh", "r", "z", "c", "s", "y", "w"] as const;
export const INTRO_FINALS = ["a", "o", "e", "i", "u", "ü", "ai", "ei", "ao", "ou", "an", "en", "ang", "eng", "ong"] as const;

/** File name (without .mp3) of the final's clip. ü is stored as "v" so the path stays ASCII. */
export function finalClipName(final: string) {
  return "final-" + (final === "ü" ? "v" : final);
}

/** Every recorded intro clip: file name -> the Chinese text it says. */
export const INTRO_CLIPS: Record<string, string> = {
  ni: "你",
  hao: "好",
  ma1: "妈",
  ma2: "麻",
  ma3: "马",
  ma4: "骂",
  ...Object.fromEntries(
    Object.entries({ b: "玻", p: "坡", m: "摸", f: "佛", d: "得", t: "特", n: "讷", l: "勒", g: "哥", k: "科", h: "喝", j: "基", q: "欺", x: "希", zh: "知", ch: "吃", sh: "诗", r: "日", z: "资", c: "雌", s: "思", y: "衣", w: "乌" }).map(([k, v]) => ["init-" + k, v]),
  ),
  ...Object.fromEntries(
    Object.entries({ a: "啊", o: "喔", e: "鹅", i: "衣", u: "乌", ü: "迂", ai: "哀", ei: "诶", ao: "熬", ou: "欧", an: "安", en: "恩", ang: "昂", eng: "鞥", ong: "轰" }).map(([k, v]) => [finalClipName(k), v]),
  ),
  nihao: "你好",
  wo: "我",
  jiao: "叫",
  wojiao: "我叫",
  nihaowojiao: "你好，我叫",
};

export function introClipUrl(name: string) {
  return "/audio/intro/" + name + ".mp3";
}

/** One karaoke item: a recorded clip, or the learner's own name (device speech, with a safety timeout). */
export type KaraokeItem = { key: string; clip?: string; speak?: string; locale?: string };

// Top-to-bottom order of Step 1: the letters card (23 initials, then 15 finals) sits above the 3 formula cards.
export const STEP1_SEQUENCE: KaraokeItem[] = [
  ...INTRO_INITIALS.map((initial) => ({ key: "init-" + initial, clip: "init-" + initial })),
  ...INTRO_FINALS.map((final) => ({ key: finalClipName(final), clip: finalClipName(final) })),
  { key: "formula-0", clip: "ni" },
  { key: "formula-1", clip: "hao" },
  { key: "formula-2", clip: "ma1" },
];

export const STEP2_SEQUENCE: KaraokeItem[] = [1, 2, 3, 4].map((tone) => ({ key: "tone-" + (tone - 1), clip: "ma" + tone }));

export function step3Sequence(greeting: boolean, name: string, locale?: string): KaraokeItem[] {
  return [
    ...(greeting ? [{ key: "greet", clip: "nihao" }] : []),
    { key: "wo", clip: "wo" },
    { key: "jiao", clip: "jiao" },
    { key: "name", speak: name, locale },
  ];
}

const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
const GAP_MS = 140;

let element: HTMLAudioElement | null = null;
let unlocked = false;
let generation = 0;
let cancelCurrent: (() => void) | null = null;
const blobs = new Map<string, Promise<string | null>>();

function player() {
  if (typeof window === "undefined") return null;
  if (!element) {
    element = document.createElement("audio");
    element.setAttribute("playsinline", "true");
    element.setAttribute("webkit-playsinline", "true");
    element.preload = "auto";
    element.setAttribute("data-intro-audio", "true");
    element.style.position = "fixed";
    element.style.left = "-9999px";
    element.style.width = "0";
    element.style.height = "0";
    document.body.appendChild(element);
  }
  return element;
}

function loadClip(name: string) {
  let job = blobs.get(name);
  if (!job) {
    job = fetch(introClipUrl(name))
      .then(async (response) => (response.ok ? URL.createObjectURL(await response.blob()) : null))
      .catch(() => null);
    blobs.set(name, job);
  }
  return job;
}

/** Fetch every intro clip into memory so each karaoke step starts instantly. */
export function preloadIntroAudio() {
  if (typeof window === "undefined") return;
  for (const name of Object.keys(INTRO_CLIPS)) void loadClip(name);
}

/**
 * Call synchronously from a user tap. Plays a silent sound on the shared intro element once, which
 * unlocks it for later programmatic playback on iOS Safari. Also starts preloading the clips.
 */
export function unlockIntroAudio() {
  const audio = player();
  if (!audio) return;
  preloadIntroAudio();
  unlockIntroSpeech();
  if (unlocked) return;
  unlocked = true;
  try {
    audio.src = SILENT_WAV;
    const pending = audio.play();
    if (pending)
      pending.catch(() => {
        unlocked = false;
      });
  } catch {
    unlocked = false;
  }
}

let speechUnlocked = false;

/**
 * iOS Safari only allows speechSynthesis.speak() later (after the recorded clips finish) if speak() was
 * first called synchronously inside a user tap. Say one silent blank once, from the tap, to unlock it.
 */
function unlockIntroSpeech() {
  if (speechUnlocked) return;
  try {
    if (!("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    synth.getVoices();
    speechUnlocked = true;
    const silent = new SpeechSynthesisUtterance(" ");
    silent.volume = 0;
    silent.rate = 10;
    synth.speak(silent);
  } catch {
    speechUnlocked = false;
    // Speech is only used for the learner's name; the recordings do not need it.
  }
}

/** Stop whatever the intro is playing (sequence or single clip) and clear the highlight. */
export function stopIntroAudio() {
  generation += 1;
  cancelCurrent?.();
  cancelCurrent = null;
  try {
    element?.pause();
  } catch {
    // ignore
  }
  try {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

function wait(ms: number, gen: number) {
  return new Promise<void>((resolve) => {
    const id = window.setTimeout(resolve, ms);
    cancelCurrent = () => {
      window.clearTimeout(id);
      resolve();
    };
    if (gen !== generation) cancelCurrent();
  });
}

/**
 * Play one URL (blob: or https:) on the shared intro <audio> element.
 * Resolves "ended" when it finished normally, "failed" if it could not be played, "stopped" if cancelled.
 */
async function playUrlOnSharedElement(src: string, gen: number, guardMs = 6000): Promise<"ended" | "failed" | "stopped"> {
  const audio = player();
  if (!audio) return "failed";
  if (gen !== generation) return "stopped";
  return new Promise((resolve) => {
    let done = false;
    let guard = 0;
    const finish = (why: "ended" | "failed" | "stopped") => {
      if (done) return;
      done = true;
      window.clearTimeout(guard);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      resolve(why);
    };
    const onEnded = () => finish("ended");
    const onError = () => finish("failed");
    cancelCurrent = () => {
      try {
        audio.pause();
      } catch {
        // ignore
      }
      finish("stopped");
    };
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);
    // Safety net: never hang the karaoke if "ended" does not fire.
    guard = window.setTimeout(() => finish("ended"), guardMs);
    try {
      audio.src = src;
      audio.currentTime = 0;
      const pending = audio.play();
      // Blocked (no gesture yet) or failed.
      if (pending) pending.catch(() => window.setTimeout(() => finish("failed"), 700));
    } catch {
      window.setTimeout(() => finish("failed"), 700);
    }
  });
}

/** Play one recorded clip on the shared element; resolves when it ends, fails, or is stopped. */
async function playClip(name: string, gen: number) {
  const loaded = blobs.get(name);
  const blob = loaded ? await Promise.race([loaded, new Promise<null>((r) => window.setTimeout(() => r(null), 1500))]) : null;
  if (gen !== generation) return;
  await playUrlOnSharedElement(blob ?? introClipUrl(name), gen);
}

/** BCP-47 language for each app UI locale, used to read a Latin/Vietnamese learner name. */
export const NAME_SPEECH_LANG: Record<string, string> = {
  vi: "vi-VN",
  en: "en-US",
  th: "th-TH",
  ja: "ja-JP",
  ko: "ko-KR",
  id: "id-ID",
  ms: "ms-MY",
  fil: "fil-PH",
  km: "km-KH",
  lo: "lo-LA",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
  pt: "pt-BR",
  it: "it-IT",
  ru: "ru-RU",
  ar: "ar-SA",
  tr: "tr-TR",
  pl: "pl-PL",
  hi: "hi-IN",
};

export function hasChinese(text: string) {
  return /[\u3400-\u9fff]/.test(text);
}

/**
 * Choose the language (and an installed voice, if any) for reading the learner's name.
 * Chinese names use zh-CN. Any other name (Aaa, Tiên, John) uses the app locale's language,
 * falling back to the browser language and then en-US. zh-CN is never forced on Latin text.
 */
export function pickNameSpeech(name: string, locale?: string, voices: { lang: string; name?: string }[] = [], browserLanguage?: string): { lang: string; voiceIndex: number } {
  const norm = (l: string) => l.replace("_", "-").toLowerCase();
  const find = (lang: string) => {
    const want = norm(lang);
    const exact = voices.findIndex((v) => norm(v.lang) === want);
    if (exact >= 0) return exact;
    const prefix = want.split("-")[0];
    return voices.findIndex((v) => norm(v.lang).split("-")[0] === prefix);
  };
  if (hasChinese(name)) {
    const zh = voices.findIndex((v) => /^zh(-|_)?(cn|hans)?$/i.test(v.lang));
    return { lang: zh >= 0 ? voices[zh].lang : "zh-CN", voiceIndex: zh };
  }
  const candidates = [locale ? NAME_SPEECH_LANG[locale] ?? locale : undefined, browserLanguage, "en-US"].filter((l): l is string => Boolean(l));
  for (const lang of candidates) {
    if (/^zh/i.test(lang)) continue; // never force zh-CN on non-Chinese names
    const i = find(lang);
    if (i >= 0) return { lang: voices[i].lang, voiceIndex: i };
  }
  const fallback = candidates.find((l) => !/^zh/i.test(l)) ?? "en-US";
  return { lang: fallback, voiceIndex: -1 };
}

/**
 * Cloudflare Worker that returns an MP3 of any learner name (see workers/sayhi-name-tts in the repo).
 * Playing the name as a real MP3 on the shared <audio> element uses the iPhone media channel, so it is
 * heard loudly even when the iPhone silent switch is on (speechSynthesis is muted by that switch).
 */
export const NAME_TTS_ENDPOINT = process.env.NEXT_PUBLIC_NAME_TTS_URL || "https://sayhi-name-tts.tienlegames.workers.dev";

export function nameAudioUrl(name: string, locale?: string) {
  const text = name.replace(/\s+/g, " ").trim().slice(0, 30).trim();
  const lang = hasChinese(text) ? "zh-CN" : locale || "en";
  return NAME_TTS_ENDPOINT.replace(/\/+$/, "") + "/?text=" + encodeURIComponent(text) + "&lang=" + encodeURIComponent(lang);
}

const nameBlobs = new Map<string, Promise<string | null>>();

/** Fetch the learner's name MP3 into memory (blob URL) so Step 3 can play it instantly. */
export function preloadNameAudio(name: string, locale?: string): Promise<string | null> {
  if (typeof window === "undefined" || !name.trim()) return Promise.resolve(null);
  const url = nameAudioUrl(name, locale);
  let job = nameBlobs.get(url);
  if (!job) {
    job = fetch(url)
      .then(async (response) => {
        if (!response.ok) return null;
        const blob = await response.blob();
        if (blob.size < 500) return null;
        return URL.createObjectURL(blob);
      })
      .catch(() => null);
    // Allow a retry later if the network failed.
    void job.then((result) => {
      if (!result) nameBlobs.delete(url);
    });
    nameBlobs.set(url, job);
  }
  return job;
}

async function playNameMp3(name: string, locale: string | undefined, gen: number): Promise<boolean> {
  const job = preloadNameAudio(name, locale);
  const blob = await Promise.race([job, new Promise<null>((r) => window.setTimeout(() => r(null), 2500))]);
  if (gen !== generation) return true; // stopped by the learner: do not start a fallback
  const sources = blob ? [blob, nameAudioUrl(name, locale)] : [nameAudioUrl(name, locale)];
  for (const src of sources) {
    const result = await playUrlOnSharedElement(src, gen, 8000);
    if (result === "ended" || result === "stopped") return true;
    if (gen !== generation) return true;
  }
  return false;
}

// Keep a reference to the active fallback utterance so iOS Safari does not garbage-collect it mid-speech.
let activeUtterance: SpeechSynthesisUtterance | null = null;
void activeUtterance;

/** Say the learner's own name with device speech (offline fallback); always resolves within a short safety timeout. */
async function speakNameFallback(name: string, locale?: string) {
  const limit = Math.min(4000, 1200 + name.length * 350);
  const startedAt = performance.now();
  await new Promise<void>((resolve) => {
    let done = false;
    let cancelled = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      if (cancelled) activeUtterance = null;
      // Keep the name tile lit for a moment even if device speech ends (or fails) immediately.
      const left = cancelled ? 0 : Math.max(0, 900 - (performance.now() - startedAt));
      window.setTimeout(resolve, left);
    };
    const timer = window.setTimeout(finish, limit);
    cancelCurrent = () => {
      cancelled = true;
      try {
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      finish();
    };
    try {
      if (!("speechSynthesis" in window) || !name.trim()) {
        window.clearTimeout(timer);
        window.setTimeout(finish, 600);
        return;
      }
      const synth = window.speechSynthesis;
      // iOS Safari bug: cancel() right before speak() on an idle queue can swallow the new utterance.
      if (synth.speaking || synth.pending) synth.cancel();
      const voices = synth.getVoices();
      const choice = pickNameSpeech(name, locale, voices, typeof navigator !== "undefined" ? navigator.language : undefined);
      const utterance = new SpeechSynthesisUtterance(name);
      if (choice.voiceIndex >= 0) utterance.voice = voices[choice.voiceIndex];
      utterance.lang = choice.lang;
      utterance.rate = 0.9;
      utterance.onend = finish;
      utterance.onerror = finish;
      activeUtterance = utterance;
      // iOS Safari can leave the queue paused after cancel().
      if (synth.paused) synth.resume();
      synth.speak(utterance);
      if (synth.paused) synth.resume();
    } catch {
      // The safety timeout still resolves.
    }
  });
}

/** Play the learner's name: real MP3 on the shared unlocked <audio> first, device speech only if that fails. */
async function speakName(name: string, locale: string | undefined, gen: number) {
  if (!name.trim()) return;
  const played = await playNameMp3(name, locale, gen);
  if (played || gen !== generation) return;
  await speakNameFallback(name, locale);
}

export type KaraokeHandlers = {
  onItem: (key: string | null) => void;
  onDone?: () => void;
};

/**
 * Play items one after another on the shared intro element, lighting each item's key while it plays.
 * Any earlier intro playback is stopped first. Returns immediately; playback is asynchronous.
 */
export function playIntroSequence(items: KaraokeItem[], handlers: KaraokeHandlers, muted = false) {
  stopIntroAudio();
  const gen = generation;
  void (async () => {
    for (let i = 0; i < items.length; i++) {
      if (gen !== generation) return;
      const item = items[i];
      handlers.onItem(item.key);
      if (muted) await wait(650, gen);
      else if (item.clip) await playClip(item.clip, gen);
      else await speakName(item.speak ?? "", item.locale, gen);
      if (gen !== generation) return;
      if (i < items.length - 1) await wait(GAP_MS, gen);
    }
    if (gen !== generation) return;
    handlers.onItem(null);
    handlers.onDone?.();
  })();
}

/** Play a Chinese name (Hanzi) in Mandarin on the shared unlocked <audio> element. */
export function playChineseName(hanzi: string) {
  if (!hanzi.trim()) return;
  unlockIntroAudio();
  playIntroSequence([{ key: "chinese-name", speak: hanzi, locale: "zh-CN" }], { onItem: () => undefined });
}
