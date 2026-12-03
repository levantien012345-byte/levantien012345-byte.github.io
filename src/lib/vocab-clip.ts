import { vocabClipId, vocabClipIdSync, vocabClipUrl, vocabSlowUrl } from "./clip-id";
import { playModel, takeLessonAudio, unlockLessonAudio } from "./speech";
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
let packBytes: Uint8Array | null = null;
let packIndex: Record<string, [number, number]> | null = null;
let packTask: Promise<boolean> | null = null;
let slowBytes: Uint8Array | null = null;
let slowIndex: Record<string, [number, number]> | null = null;
let slowTask: Promise<boolean> | null = null;

async function loadPack() {
  if (packBytes) return true;
  if (!packTask) {
    packTask = (async () => {
      const indexResponse = await fetch("/audio/vocab-index.json");
      if (!indexResponse.ok) return false;
      packIndex = (await indexResponse.json()) as Record<string, [number, number]>;
      const binResponse = await fetch("/audio/vocab.bin.gz");
      if (!binResponse.ok || !binResponse.body || typeof DecompressionStream === "undefined") return false;
      const stream = binResponse.body.pipeThrough(new DecompressionStream("gzip"));
      packBytes = new Uint8Array(await new Response(stream).arrayBuffer());
      return true;
    })().catch(() => false);
  }
  return packTask;
}

async function loadClip(text: string) {
  const id = await vocabClipId(text);
  const cached = blobs.get(id);
  if (cached) return cached;
  if (usePack) {
    const ready = await loadPack();
    const span = packIndex?.[id];
    if (!ready || !packBytes || !span) return null;
    const slice = packBytes.slice(span[0], span[0] + span[1]);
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
  const finish = (kind: "end" | "missing") => {
    if (settled || token !== playToken) return;
    settled = true;
    if (kind === "end") options.onEnd?.();
    else options.onMissing?.();
  };
  const cancel = () => {
    if (settled) return;
    settled = true;
    if (token === playToken) audio?.pause();
  };
  if (!audio || !text.trim()) {
    finish("missing");
    return cancel;
  }
  const rate = (options.rate || 0.86) / 0.86;
  void loadClip(text).then((src) => {
    if (settled || token !== playToken) return;
    if (!src) {
      finish("missing");
      return;
    }
    audio.pause();
    audio.src = src;
    audio.playbackRate = rate;
    const onEnd = () => {
      audio.removeEventListener("ended", onEnd);
      audio.removeEventListener("error", onError);
      finish("end");
    };
    const onError = () => {
      audio.removeEventListener("ended", onEnd);
      audio.removeEventListener("error", onError);
      finish("missing");
    };
    audio.addEventListener("ended", onEnd);
    audio.addEventListener("error", onError);
    const pending = audio.play();
    if (pending) pending.catch((error: unknown) => {
      const name = error instanceof Error ? error.name : "";
      if (name === "NotAllowedError" && options.onBlocked) {
        if (settled || token !== playToken) return;
        settled = true;
        options.onBlocked();
        return;
      }
      finish("missing");
    });
  }).catch(() => finish("missing"));
  return cancel;
}

const slowMissing = new Set<string>();

async function loadSlowPack() {
  if (slowBytes) return true;
  if (!slowTask) {
    slowTask = (async () => {
      const indexResponse = await fetch("/audio/slow/vocab-slow-index.json");
      if (!indexResponse.ok) return false;
      slowIndex = (await indexResponse.json()) as Record<string, [number, number]>;
      const binResponse = await fetch("/audio/slow/vocab-slow.bin.gz");
      if (!binResponse.ok || !binResponse.body || typeof DecompressionStream === "undefined") return false;
      const stream = binResponse.body.pipeThrough(new DecompressionStream("gzip"));
      slowBytes = new Uint8Array(await new Response(stream).arrayBuffer());
      return true;
    })().catch(() => false);
  }
  return slowTask;
}

async function loadSlowClip(text: string) {
  const id = await vocabClipId(text);
  const key = `slow:${id}`;
  const cached = blobs.get(key);
  if (cached) return cached;
  if (usePack) {
    const ready = await loadSlowPack();
    const span = slowIndex?.[id];
    if (!ready || !slowBytes || !span) return null;
    const slice = slowBytes.slice(span[0], span[0] + span[1]);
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
  const finish = (kind: "end" | "missing") => {
    if (settled || token !== playToken) return;
    settled = true;
    if (kind === "end") options.onEnd?.();
    else speech = playModel(text, { rate: 0.55, onEnd: options.onEnd, onBlocked: options.onBlocked });
  };
  const cancel = () => {
    speech?.();
    if (settled) return;
    settled = true;
    if (token === playToken) audio?.pause();
  };
  if (!audio || !text.trim()) {
    finish("missing");
    return cancel;
  }
  void loadSlowClip(text).then((src) => {
    if (settled || token !== playToken) return;
    if (!src) {
      finish("missing");
      return;
    }
    audio.pause();
    audio.src = src;
    audio.playbackRate = 1;
    const onEnd = () => {
      audio.removeEventListener("ended", onEnd);
      audio.removeEventListener("error", onError);
      finish("end");
    };
    const onError = () => {
      audio.removeEventListener("ended", onEnd);
      audio.removeEventListener("error", onError);
      finish("missing");
    };
    audio.addEventListener("ended", onEnd);
    audio.addEventListener("error", onError);
    const pending = audio.play();
    if (pending) pending.catch((error: unknown) => {
      const name = error instanceof Error ? error.name : "";
      if (name === "NotAllowedError" && options.onBlocked) {
        if (settled || token !== playToken) return;
        settled = true;
        options.onBlocked();
        return;
      }
      finish("missing");
    });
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
