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
export type KaraokeItem = { key: string; clip?: string; speak?: string };

export const STEP1_SEQUENCE: KaraokeItem[] = [
  { key: "formula-0", clip: "ni" },
  { key: "formula-1", clip: "hao" },
  { key: "formula-2", clip: "ma1" },
  ...INTRO_INITIALS.map((initial) => ({ key: "init-" + initial, clip: "init-" + initial })),
  // Follow-up: the 15 basic finals are read right after the 23 initials.
  ...INTRO_FINALS.map((final) => ({ key: finalClipName(final), clip: finalClipName(final) })),
];

export const STEP2_SEQUENCE: KaraokeItem[] = [1, 2, 3, 4].map((tone) => ({ key: "tone-" + (tone - 1), clip: "ma" + tone }));

export function step3Sequence(greeting: boolean, name: string): KaraokeItem[] {
  return [
    ...(greeting ? [{ key: "greet", clip: "nihao" }] : []),
    { key: "wo", clip: "wo" },
    { key: "jiao", clip: "jiao" },
    { key: "name", speak: name },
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
  try {
    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
  } catch {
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

/** Play one recorded clip on the shared element; resolves when it ends, fails, or is stopped. */
async function playClip(name: string, gen: number) {
  const audio = player();
  if (!audio) return;
  const loaded = blobs.get(name);
  const blob = loaded ? await Promise.race([loaded, new Promise<null>((r) => window.setTimeout(() => r(null), 1500))]) : null;
  if (gen !== generation) return;
  await new Promise<void>((resolve) => {
    let done = false;
    let guard = 0;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(guard);
      audio.removeEventListener("ended", finish);
      audio.removeEventListener("error", finish);
      resolve();
    };
    cancelCurrent = () => {
      try {
        audio.pause();
      } catch {
        // ignore
      }
      finish();
    };
    audio.addEventListener("ended", finish);
    audio.addEventListener("error", finish);
    // Safety net: never hang the karaoke if "ended" does not fire.
    guard = window.setTimeout(finish, 6000);
    try {
      audio.src = blob ?? introClipUrl(name);
      audio.currentTime = 0;
      const pending = audio.play();
      // Blocked (no gesture yet) or failed: keep the highlight briefly, then move on.
      if (pending) pending.catch(() => window.setTimeout(finish, 700));
    } catch {
      window.setTimeout(finish, 700);
    }
  });
}

/** Say the learner's own name with device speech; always resolves within a short safety timeout. */
async function speakName(name: string) {
  const limit = Math.min(4000, 1200 + name.length * 350);
  const startedAt = performance.now();
  await new Promise<void>((resolve) => {
    let done = false;
    let cancelled = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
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
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(name);
      const voice = synth.getVoices().find((v) => /^zh([-_]CN)?/i.test(v.lang));
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang ?? "zh-CN";
      utterance.rate = 0.85;
      utterance.onend = finish;
      utterance.onerror = finish;
      synth.speak(utterance);
    } catch {
      // The safety timeout still resolves.
    }
  });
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
      else await speakName(item.speak ?? "");
      if (gen !== generation) return;
      if (i < items.length - 1) await wait(GAP_MS, gen);
    }
    if (gen !== generation) return;
    handlers.onItem(null);
    handlers.onDone?.();
  })();
}
