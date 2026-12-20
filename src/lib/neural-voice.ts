/**
 * Standard Chinese voice for lines that have no studio clip.
 * The sayhi-name-tts worker returns an MP3 of the text in the standard Chinese voice.
 * Blobs are cached in memory so re-tapping a card is instant.
 */
import { NAME_TTS_ENDPOINT } from "./intro-audio";

const blobs = new Map<string, Promise<Blob | null>>();
const urls = new Map<string, string>();

function clean(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

/** Worker URL for one Chinese line. Names are capped at 30 chars by nameAudioUrl; lesson lines are kept whole. */
export function neuralChineseUrl(text: string) {
  const value = clean(text).slice(0, 180);
  return NAME_TTS_ENDPOINT.replace(/\/+$/, "") + "/?text=" + encodeURIComponent(value) + "&lang=zh-CN";
}

export function cachedNeuralBlobUrl(text: string) {
  return urls.get(clean(text)) ?? null;
}

async function fetchNeural(text: string): Promise<Blob | null> {
  if (typeof fetch !== "function") return null;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return null;
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const res = await fetch(neuralChineseUrl(text), controller ? { signal: controller.signal } : undefined);
    if (!res.ok) return null;
    const type = res.headers.get("content-type") || "";
    if (type && !/audio/i.test(type)) return null;
    const blob = await res.blob();
    return blob.size >= 500 ? blob : null;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Blob URL of the neural voice for this line, or null when it cannot be fetched. */
export async function loadNeuralChinese(text: string): Promise<string | null> {
  const key = clean(text);
  if (!key) return null;
  const ready = urls.get(key);
  if (ready) return ready;
  let pending = blobs.get(key);
  if (!pending) {
    pending = fetchNeural(key);
    blobs.set(key, pending);
  }
  const blob = await pending;
  if (!blob) {
    blobs.delete(key);
    return null;
  }
  let url = urls.get(key);
  if (!url) {
    try {
      url = URL.createObjectURL(blob);
    } catch {
      return null;
    }
    urls.set(key, url);
  }
  return url;
}

/** Fetch ahead so the next card starts without waiting. */
export function preloadNeuralChinese(texts: (string | null | undefined)[]) {
  for (const text of texts) if (text) void loadNeuralChinese(text);
}

export function resetNeuralChineseForTests() {
  blobs.clear();
  urls.clear();
}
