import { vocabClipIdSync, vocabClipUrl, vocabSlowUrl } from "./clip-id";
import { clearClipHooks, playLessonClip, playModel, setClipHooks, soundsMuted, speakChinese, takeLessonAudio, unlockLessonAudio } from "./speech";
import { releaseMicWarmup } from "./mic-v2";
import { SLOW_CLIP_IDS } from "./slow-clip-ids";
import { VOCAB_CLIP_IDS } from "./vocab-clip-ids";

export type ClipEvent = "load" | "error" | "timeout";

/** What the bài khóa picture shows after a load, a broken file, or a wait that ran out. */
export function resolveClip(input: { still: string; motion: string; playing: boolean; src: string; event: ClipEvent }) {
  if (input.event === "load" || input.event === "timeout") return { src: input.src, loading: false };
  if (input.src && input.src === input.still && input.motion && input.motion !== input.still) return { src: input.motion, loading: true };
  return { src: "", loading: false };
}

export function initialClip(still: string, motion: string, playing: boolean) {
  const src = playing && motion ? motion : still || motion;
  return { src, loading: Boolean(src) };
}

/** Reading starts when both pictures have settled, or when the wait runs out. */
export function readingMayStart(pictures: "pending" | "ready" | "error", waitedMs: number, limitMs = 3000) {
  if (pictures === "ready" || pictures === "error") return true;
  return waitedMs >= limitMs;
}

/** Resolves by calling done. Cancel so a newer tap does not start the old line. */
export function waitForPictures(urls: string[], timeoutMs: number, done: () => void) {
  const list = [...new Set(urls.filter(Boolean))];
  let settled = false;
  let pending = list.length;
  let failed = 0;
  const started = performance.now();
  const finish = (pictures: "pending" | "ready" | "error") => {
    const waitedMs = pictures === "pending" ? Math.max(performance.now() - started, timeoutMs) : performance.now() - started;
    if (settled || !readingMayStart(pictures, waitedMs, timeoutMs)) return;
    settled = true;
    window.clearTimeout(timer);
    done();
  };
  const timer = window.setTimeout(() => finish("pending"), timeoutMs);
  if (!list.length) {
    finish("ready");
    return () => {
      settled = true;
      window.clearTimeout(timer);
    };
  }
  const images: HTMLImageElement[] = [];
  const one = (ok: boolean) => {
    if (!ok) failed += 1;
    pending -= 1;
    if (pending > 0) return;
    finish(failed === list.length ? "error" : "ready");
  };
  for (const url of list) {
    const image = new Image();
    image.onload = () => one(true);
    image.onerror = () => one(false);
    image.src = url;
    images.push(image);
  }
  return () => {
    settled = true;
    window.clearTimeout(timer);
    for (const image of images) {
      image.onload = null;
      image.onerror = null;
    }
  };
}

const blobs = new Map<string, string>();
const missing = new Set<string>();
let playToken = 0;

const usePack = process.env.NEXT_PUBLIC_VOCAB_PACK === "1";
type AudioPack = { bytes: Uint8Array; index: Record<string, [number, number]> };
let normalPacks: AudioPack[] | null = null;
let slowPacksLoaded: AudioPack[] | null = null;
let packTask: Promise<boolean> | null = null;
let slowTask: Promise<boolean> | null = null;

function packOrigins(list: string | undefined, fallback: string) {
  const items = (list ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  return items.length ? items : [fallback];
}

const normalOrigins = packOrigins(process.env.NEXT_PUBLIC_AUDIO_PACKS, process.env.NEXT_PUBLIC_AUDIO_ORIGIN ?? "");
const slowOrigins = packOrigins(process.env.NEXT_PUBLIC_SLOW_PACKS, process.env.NEXT_PUBLIC_SLOW_ORIGIN || process.env.NEXT_PUBLIC_AUDIO_ORIGIN || "");

async function loadPacked(origin: string, indexName: string, binName: string): Promise<AudioPack | null> {
  const root = origin ? `${origin}/audio` : "/audio";
  const indexResponse = await fetch(`${root}/${indexName}`);
  if (!indexResponse.ok) return null;
  const index = (await indexResponse.json()) as Record<string, [number, number]>;
  const binResponse = await fetch(`${root}/${binName}`);
  if (!binResponse.ok || !binResponse.body || typeof DecompressionStream === "undefined") return null;
  const stream = binResponse.body.pipeThrough(new DecompressionStream("gzip"));
  return { index, bytes: new Uint8Array(await new Response(stream).arrayBuffer()) };
}

function sliceOf(packs: AudioPack[] | null, id: string) {
  for (const pack of packs ?? []) {
    const span = pack.index[id];
    if (span) return pack.bytes.slice(span[0], span[0] + span[1]);
  }
  return null;
}

async function loadPack() {
  if (normalPacks) return normalPacks.length > 0;
  if (!packTask) {
    packTask = (async () => {
      const loaded = await Promise.all(normalOrigins.map((origin) => loadPacked(origin, "vocab-index.json", "vocab.bin.gz")));
      normalPacks = loaded.filter((pack): pack is AudioPack => Boolean(pack));
      return normalPacks.length > 0;
    })().catch(() => false);
  }
  return packTask;
}

/** v37: the in-memory blob URL of a clip that already loaded, found synchronously (no promise hop). */
export function cachedVocabClip(text: string, slow = false) {
  const id = vocabClipIdSync(text);
  return blobs.get(slow ? `slow:${id}` : id) ?? null;
}

/**
 * v37: source to play right now without waiting: the cached blob, otherwise the clip's own URL
 * (which also plays inside the tap). Null when the clip is not shipped.
 */
function readyClipSrc(text: string, slow: boolean) {
  const cached = cachedVocabClip(text, slow);
  if (cached) return cached;
  if (usePack) return null;
  const id = vocabClipIdSync(text);
  if (slow) return slowMissing.has(id) || !SLOW_CLIP_IDS.has(id) ? null : vocabSlowUrl(id);
  return missing.has(id) || !VOCAB_CLIP_IDS.has(id) ? null : vocabClipUrl(id);
}

async function loadClip(text: string) {
  const id = vocabClipIdSync(text);
  const cached = blobs.get(id);
  if (cached) return cached;
  if (usePack) {
    const ready = await loadPack();
    const slice = sliceOf(normalPacks, id);
    if (!ready || !slice) return null;
    const url = URL.createObjectURL(new Blob([slice], { type: "audio/mpeg" }));
    blobs.set(id, url);
    return url;
  }
  if (!VOCAB_CLIP_IDS.has(id) || missing.has(id)) return null;
  const response = await fetch(vocabClipUrl(id));
  if (!response.ok) {
    missing.add(id);
    return null;
  }
  const url = URL.createObjectURL(await response.blob());
  blobs.set(id, url);
  return url;
}

/** Fetch this lesson's vocab files into memory so later cards start without a new request. */
export function preloadVocabClips(texts: string[]) {
  if (usePack) {
    void loadPack().catch(() => undefined);
    return;
  }
  for (const text of texts) void loadClip(text).catch(() => undefined);
}

/**
 * Play the bundled mp3 for a vocab card. Returns false when the file is missing
 * so the caller can use speechSynthesis. Slow speech uses playVocabSlow.
 */
export function playVocabClip(
  text: string,
  options: { rate?: number; onEnd?: () => void; onMissing?: () => void; onBlocked?: () => void } = {},
) {
  const token = ++playToken;
  const audio = takeLessonAudio();
  audio?.pause();
  let settled = false;
  let playing: HTMLAudioElement | null = audio;
  let playback: { cancel: () => void } | null = null;
  const drop = () => {
    clearClipHooks(playing);
    if (playing !== audio) clearClipHooks(audio);
  };
  const finish = (kind: "end" | "missing") => {
    if (settled || token !== playToken) return;
    settled = true;
    drop();
    if (kind === "end") options.onEnd?.();
    else options.onMissing?.();
  };
  const cancel = () => {
    playback?.cancel();
    drop();
    if (settled) return;
    settled = true;
    if (token === playToken) (playing ?? audio)?.pause();
  };
  if (!audio || !text.trim()) {
    finish("missing");
    return cancel;
  }
  releaseMicWarmup();
  const rate = (options.rate || 0.86) / 0.86;
  const begin = (element: HTMLAudioElement, src: string) => {
    element.dataset.clipId = vocabClipIdSync(text);
    element.dataset.clipSlow = "0";
    element.dataset.clipSrc = src;
    const onEnd = () => {
      drop();
      finish("end");
    };
    const onError = () => {
      drop();
      finish("missing");
    };
    setClipHooks(element, { ended: onEnd, error: onError });
    playing = element;
    playback = playLessonClip(element, src, {
      rate,
      onFail: (error) => {
        const name = error instanceof Error ? error.name : "";
        if (name === "NotAllowedError" && options.onBlocked) {
          if (settled || token !== playToken) return;
          settled = true;
          drop();
          options.onBlocked();
          return;
        }
        finish("missing");
      },
    });
  };
  // v37: a loaded clip (or its own URL) starts inside this call, so iPhone Safari keeps the tap's permission.
  const ready = readyClipSrc(text, false);
  if (ready) {
    begin(audio, ready);
    if (!cachedVocabClip(text)) void loadClip(text).catch(() => undefined);
    return cancel;
  }
  void loadClip(text).then((src) => {
    if (settled || token !== playToken) return;
    if (!src) {
      finish("missing");
      return;
    }
    begin(audio, src);
  }).catch(() => finish("missing"));
  return cancel;
}

const slowMissing = new Set<string>();

async function loadSlowPack() {
  if (slowPacksLoaded) return slowPacksLoaded.length > 0;
  if (!slowTask) {
    slowTask = (async () => {
      const loaded = await Promise.all(slowOrigins.map((origin) => loadPacked(origin, "slow/vocab-slow-index.json", "slow/vocab-slow.bin.gz")));
      slowPacksLoaded = loaded.filter((pack): pack is AudioPack => Boolean(pack));
      return slowPacksLoaded.length > 0;
    })().catch(() => false);
  }
  return slowTask;
}

async function loadSlowClip(text: string) {
  const id = vocabClipIdSync(text);
  const key = `slow:${id}`;
  const cached = blobs.get(key);
  if (cached) return cached;
  if (usePack) {
    const ready = await loadSlowPack();
    const slice = sliceOf(slowPacksLoaded, id);
    if (!ready || !slice) return null;
    const url = URL.createObjectURL(new Blob([slice], { type: "audio/mpeg" }));
    blobs.set(key, url);
    return url;
  }
  if (slowMissing.has(id)) return null;
  const response = await fetch(vocabSlowUrl(id));
  if (!response.ok) {
    slowMissing.add(id);
    return null;
  }
  const url = URL.createObjectURL(await response.blob());
  blobs.set(key, url);
  return url;
}

/** Turtle button: prerecorded slow mp3 at /audio/slow/<id>.mp3, else speech at a slow rate. */
export function playVocabSlow(
  text: string,
  options: { onEnd?: () => void; onBlocked?: () => void } = {},
) {
  unlockLessonAudio();
  if (!SLOW_CLIP_IDS.has(vocabClipIdSync(text))) {
    return playModel(text, { rate: 0.55, onEnd: options.onEnd, onBlocked: options.onBlocked });
  }
  const token = ++playToken;
  const audio = takeLessonAudio();
  audio?.pause();
  let settled = false;
  let speech: (() => void) | null = null;
  let playing: HTMLAudioElement | null = audio;
  let playback: { cancel: () => void } | null = null;
  const drop = () => {
    clearClipHooks(playing);
    if (playing !== audio) clearClipHooks(audio);
  };
  const finish = (kind: "end" | "missing") => {
    if (settled || token !== playToken) return;
    settled = true;
    drop();
    if (kind === "end") options.onEnd?.();
    else speech = playModel(text, { rate: 0.55, onEnd: options.onEnd, onBlocked: options.onBlocked });
  };
  const cancel = () => {
    speech?.();
    playback?.cancel();
    drop();
    if (settled) return;
    settled = true;
    if (token === playToken) (playing ?? audio)?.pause();
  };
  if (!audio || !text.trim()) {
    finish("missing");
    return cancel;
  }
  releaseMicWarmup();
  const begin = (element: HTMLAudioElement, src: string) => {
    element.dataset.clipId = vocabClipIdSync(text);
    element.dataset.clipSlow = "1";
    element.dataset.clipSrc = src;
    const onEnd = () => {
      drop();
      finish("end");
    };
    const onError = () => {
      drop();
      finish("missing");
    };
    setClipHooks(element, { ended: onEnd, error: onError });
    playing = element;
    playback = playLessonClip(element, src, {
      rate: 1,
      onFail: (error) => {
        const name = error instanceof Error ? error.name : "";
        if (name === "NotAllowedError" && options.onBlocked) {
          if (settled || token !== playToken) return;
          settled = true;
          drop();
          options.onBlocked();
          return;
        }
        finish("missing");
      },
    });
  };
  const ready = readyClipSrc(text, true);
  if (ready) {
    begin(audio, ready);
    if (!cachedVocabClip(text, true)) void loadSlowClip(text).catch(() => undefined);
    return cancel;
  }
  void loadSlowClip(text).then((src) => {
    if (settled || token !== playToken) return;
    if (!src) {
      finish("missing");
      return;
    }
    begin(audio, src);
  }).catch(() => finish("missing"));
  return cancel;
}

/** Vocab model voice: bundled mp3 when present, otherwise the existing speech engine. */
export function playVocabModel(
  text: string,
  options: { rate?: number; defer?: boolean; onEnd?: () => void; onBlocked?: () => void } = {},
) {
  unlockLessonAudio();
  if (!VOCAB_CLIP_IDS.has(vocabClipIdSync(text))) {
    return playModel(text, options);
  }
  let inner: (() => void) | null = null;
  let dead = false;
  const handoff = () => {
    if (dead) return;
    inner = playModel(text, { rate: options.rate, onEnd: options.onEnd, onBlocked: options.onBlocked });
  };
  const start = () => {
    inner = playVocabClip(text, {
      rate: options.rate,
      onEnd: options.onEnd,
      onMissing: handoff,
      onBlocked: options.onBlocked,
    });
  };
  if (options.defer) {
    const timer = window.setTimeout(start, 40);
    return () => {
      dead = true;
      window.clearTimeout(timer);
      inner?.();
    };
  }
  start();
  return () => {
    dead = true;
    inner?.();
  };
}

// v2 section 1: the speaker button in a word sheet uses its own <audio>, never the story's shared element,
// so hearing a word does not move or replace the paused story line.
let wordAudio: HTMLAudioElement | null = null;
let wordToken = 0;

function wordPlayer() {
  if (typeof window === "undefined") return null;
  if (!wordAudio) {
    wordAudio = document.createElement("audio");
    wordAudio.setAttribute("playsinline", "true");
    wordAudio.setAttribute("webkit-playsinline", "true");
    wordAudio.preload = "auto";
    wordAudio.setAttribute("data-word-audio", "true");
    wordAudio.style.position = "fixed";
    wordAudio.style.left = "-9999px";
    document.body.appendChild(wordAudio);
  }
  return wordAudio;
}

/** Say one word on the word player. Falls back to device speech when the word has no recording. */
export function playWordAudio(text: string, muted = false) {
  if (!text.trim() || soundsMuted(muted)) return;
  const player = wordPlayer();
  if (!player || !VOCAB_CLIP_IDS.has(vocabClipIdSync(text))) {
    speakChinese(text, muted);
    return;
  }
  const token = ++wordToken;
  player.pause();
  const say = (src: string | null) => {
    if (token !== wordToken) return;
    if (!src) {
      speakChinese(text, muted);
      return;
    }
    if (player.getAttribute("src") !== src) player.src = src;
    try {
      player.currentTime = 0;
    } catch {
      // ignore
    }
    const pending = player.play();
    if (pending) pending.catch(() => speakChinese(text, muted));
  };
  const ready = readyClipSrc(text, false);
  if (ready) {
    say(ready);
    if (!cachedVocabClip(text)) void loadClip(text).catch(() => undefined);
    return;
  }
  void loadClip(text).then(say).catch(() => speakChinese(text, muted));
}

/**
 * Listen button for any Chinese text: the recorded voice when a recording exists, device speech only when it does not.
 * Same call shape as speakChinese, so a listen button only changes its import. Call it from a tap.
 */
export function speakClip(text: string, muted = false, rate = 0.86) {
  if (!text.trim() || soundsMuted(muted)) return speakChinese(text, muted, rate);
  if (!VOCAB_CLIP_IDS.has(vocabClipIdSync(text))) return speakChinese(text, muted, rate);
  playVocabModel(text, { rate });
  return true;
}

// Bài khóa pictures (animated + still WebP) kept as in-memory blob URLs. A blob <img> that mounts
// starts an animated WebP at frame 1 and paints at once, so a preloaded line never waits on the network
// or shows a blank frame while it decodes.
const pictureBlobs = new Map<string, string>();
const pictureJobs = new Map<string, Promise<string>>();

/** The blob URL for a picture that finished preloading, otherwise the original URL. */
export function pictureSrc(url: string) {
  if (!url) return "";
  return pictureBlobs.get(url) ?? url;
}

export function pictureReady(url: string) {
  return Boolean(url) && pictureBlobs.has(url);
}

function decodePicture(src: string) {
  return new Promise<void>((resolve) => {
    const image = new Image();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    image.onload = finish;
    image.onerror = finish;
    image.src = src;
    if (typeof image.decode === "function") image.decode().then(finish).catch(finish);
  });
}

/** Fetch one picture into a blob URL and decode it. Resolves with the blob URL, or the URL itself if that fails. */
export function preloadPicture(url: string): Promise<string> {
  if (!url || typeof window === "undefined") return Promise.resolve(url);
  const cached = pictureBlobs.get(url);
  if (cached) return Promise.resolve(cached);
  const job = pictureJobs.get(url);
  if (job) return job;
  const task = (async () => {
    try {
      const response = await fetch(url);
      if (!response.ok) return url;
      const blobUrl = URL.createObjectURL(await response.blob());
      await decodePicture(blobUrl);
      pictureBlobs.set(url, blobUrl);
      return blobUrl;
    } catch {
      return url;
    } finally {
      pictureJobs.delete(url);
    }
  })();
  pictureJobs.set(url, task);
  return task;
}

/**
 * Warm a lesson's pictures. The first `priority` URLs (the opening lines) load together first,
 * then the rest load one after another so they do not compete with the line being played.
 */
export function preloadPictures(urls: string[], priority = 6) {
  const list = [...new Set(urls.filter(Boolean))];
  const head = list.slice(0, priority);
  const tail = list.slice(priority);
  void Promise.all(head.map((url) => preloadPicture(url))).then(async () => {
    for (const url of tail) await preloadPicture(url);
  });
}

/**
 * Wait until these pictures are preloaded (or the wait runs out), then call done.
 * Pictures already in the blob cache finish synchronously, so a preloaded line starts at once.
 */
export function waitForPreloaded(urls: string[], timeoutMs: number, done: () => void) {
  const list = [...new Set(urls.filter(Boolean))];
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    window.clearTimeout(timer);
    done();
  };
  const timer = window.setTimeout(finish, timeoutMs);
  void Promise.all(list.map((url) => preloadPicture(url))).then(finish);
  return () => {
    settled = true;
    window.clearTimeout(timer);
  };
}
