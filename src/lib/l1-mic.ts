/** Level 1 mic. Speech recognition when the phone has it, otherwise an in-browser estimate. */

import { vocabClipIdSync, vocabClipUrl } from "./clip-id";
import { scoreSpoken, type HeardMark } from "./spoken-score";
import { listenMandarinV2, micV2Enabled } from "./mic-v2";
import { listenChinese, recognitionSupported, stopSpeaking, type ListenOutcome } from "./speech";

export type Level1MicResult =
  | { ok: true; score: number; approximate: boolean; transcript: string; marks: HeardMark[] }
  | { ok: false; reason: "denied" | "no-speech" | "failed" };

function forcedListen(): ListenOutcome | null {
  if (typeof window === "undefined") return null;
  const hook = (window as Window & { __introHeard?: string | string[] | "silence" | "denied" | "unsupported" }).__introHeard;
  if (hook == null) return null;
  if (hook === "denied") return { ok: false, reason: "denied" };
  if (hook === "unsupported") return { ok: false, reason: "unsupported" };
  if (hook === "silence") return { ok: true, alternatives: [] };
  const alternatives = (Array.isArray(hook) ? hook : [hook]).map((item) => item.trim()).filter(Boolean);
  return { ok: true, alternatives };
}

function scored(target: string, alternatives: string[]): Level1MicResult {
  let best = scoreSpoken(target, alternatives[0] ?? "");
  for (const alternative of alternatives.slice(1)) {
    const next = scoreSpoken(target, alternative);
    if (next.score > best.score) best = next;
  }
  return { ok: true, score: best.score, approximate: false, transcript: best.transcript, marks: best.marks };
}

export function contourScore(spoken: number[], reference: number[]) {
  if (spoken.length < 2 || reference.length < 2) return 8;
  const energy = spoken.reduce((sum, value) => sum + value, 0) / spoken.length;
  if (energy < 0.012) return 8;
  const left = resample(spoken, 16);
  const right = resample(reference, 16);
  const match = Math.max(0, correlation(left, right));
  const duration = Math.min(spoken.length, reference.length) / Math.max(spoken.length, reference.length);
  return Math.round(Math.min(96, Math.max(12, (match * 0.7 + duration * 0.3) * 100)));
}

function resample(values: number[], count: number) {
  const out: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const at = (index / count) * values.length;
    const left = Math.floor(at);
    const right = Math.min(values.length - 1, left + 1);
    const mix = at - left;
    out.push(values[left] * (1 - mix) + values[right] * mix);
  }
  return out;
}

function correlation(left: number[], right: number[]) {
  const meanLeft = left.reduce((sum, value) => sum + value, 0) / left.length;
  const meanRight = right.reduce((sum, value) => sum + value, 0) / right.length;
  let num = 0;
  let denLeft = 0;
  let denRight = 0;
  for (let index = 0; index < left.length; index += 1) {
    const a = left[index] - meanLeft;
    const b = right[index] - meanRight;
    num += a * b;
    denLeft += a * a;
    denRight += b * b;
  }
  const den = Math.sqrt(denLeft * denRight);
  return den === 0 ? 0 : num / den;
}

export function envelopeOf(buffer: AudioBuffer, windows = 24) {
  const data = buffer.getChannelData(0);
  const size = Math.max(1, Math.floor(data.length / windows));
  const values: number[] = [];
  for (let index = 0; index < windows; index += 1) {
    let sum = 0;
    const start = index * size;
    const end = Math.min(data.length, start + size);
    for (let cursor = start; cursor < end; cursor += 1) sum += data[cursor] * data[cursor];
    values.push(Math.sqrt(sum / Math.max(1, end - start)));
  }
  return values;
}

function denied(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  return name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError";
}

async function openMic() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("no-mic");
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false, sampleRate: 48000, channelCount: 1 },
    });
  } catch {
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      return navigator.mediaDevices.getUserMedia({ audio: true });
    }
  }
}

async function sampleEnvelope(stream: MediaStream, ms: number) {
  const context = new AudioContext();
  await context.resume().catch(() => undefined);
  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  source.connect(analyser);
  const bins = new Float32Array(analyser.fftSize);
  const values: number[] = [];
  const started = performance.now();
  while (performance.now() - started < ms) {
    analyser.getFloatTimeDomainData(bins);
    let sum = 0;
    for (const value of bins) sum += value * value;
    values.push(Math.sqrt(sum / bins.length));
    await new Promise((resolve) => window.setTimeout(resolve, 50));
  }
  await context.close();
  return values;
}

async function referenceEnvelope(target: string) {
  const response = await fetch(vocabClipUrl(vocabClipIdSync(target)));
  if (!response.ok) return null;
  const context = new AudioContext();
  try {
    return envelopeOf(await context.decodeAudioData(await response.arrayBuffer()));
  } finally {
    await context.close();
  }
}

async function estimate(stream: MediaStream, target: string): Promise<Level1MicResult> {
  try {
    const spoken = await sampleEnvelope(stream, 1600);
    const reference = await referenceEnvelope(target);
    const score = reference ? contourScore(spoken, reference) : contourScore(spoken, spoken.map((value) => value * 0.8 + 0.02));
    return { ok: true, score, approximate: true, transcript: "", marks: [] };
  } catch {
    return { ok: false, reason: "failed" };
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}

/**
 * Mic plus Mandarin recognition, both started before the first await so iOS
 * keeps the tap. No recognizer falls back to the on-device loudness estimate.
 */
export function scoreLevel1Reading(target: string, lessonId?: string): Promise<Level1MicResult> {
  const forced = forcedListen();
  if (forced) {
    if (!forced.ok) return Promise.resolve({ ok: false, reason: forced.reason === "denied" ? "denied" : "failed" });
    if (!forced.alternatives.length) return Promise.resolve({ ok: false, reason: "no-speech" });
    return Promise.resolve(scored(target, forced.alternatives));
  }
  // Stop any playing sample audio before capturing so iOS Safari does not route sample audio into the mic.
  stopSpeaking();
  const skipRecognition = typeof window !== "undefined" && (window as Window & { __l1SkipRecognition?: boolean }).__l1SkipRecognition;
  if (!recognitionSupported() || skipRecognition) {
    return openMic()
      .then((stream) => estimate(stream, target))
      .catch((error: unknown) => ({ ok: false as const, reason: denied(error) ? "denied" as const : "failed" as const }));
  }
  // Start SpeechRecognition directly without holding a competing getUserMedia stream on iOS Safari
  // (holding both simultaneously causes AVAudioSession crackling and clipped syllables on iPhone).
  // v33: pass the target so a strong match or a final result scores at once instead of waiting for silence.
  const heardPromise = micV2Enabled(lessonId) ? listenMandarinV2({ target }) : listenChinese(4500);
  return (async () => {
    try {
      const heard = await heardPromise;
      if (!heard.ok) return { ok: false as const, reason: heard.reason === "denied" ? "denied" as const : "no-speech" as const };
      if (!heard.alternatives.length) return { ok: false as const, reason: "no-speech" as const };
      return scored(target, heard.alternatives);
    } catch {
      return { ok: false as const, reason: "failed" as const };
    }
  })();
}
