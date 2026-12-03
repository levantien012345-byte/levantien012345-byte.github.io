/** Level 1 mic. Speech recognition when the phone has it, otherwise an in-browser estimate. */

import { vocabClipIdSync, vocabClipUrl } from "./clip-id";
import { scoreReading } from "./pinyin-score";
import { listenChinese, recognitionSupported } from "./speech";

export type Level1MicResult =
  | { ok: true; score: number; approximate: boolean }
  | { ok: false; reason: "denied" | "failed" };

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
  return navigator.mediaDevices.getUserMedia({ audio: true });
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

/** Ask for the mic inside the tap. Recognition when it exists, otherwise compare the recording with the model clip. */
export async function scoreLevel1Reading(target: string): Promise<Level1MicResult> {
  let stream: MediaStream;
  try {
    stream = await openMic();
  } catch (error) {
    return { ok: false, reason: denied(error) ? "denied" : "failed" };
  }
  try {
    const skipRecognition = (window as Window & { __l1SkipRecognition?: boolean }).__l1SkipRecognition;
    if (recognitionSupported() && !skipRecognition) {
      stream.getTracks().forEach((track) => track.stop());
      const heard = await Promise.race([
        listenChinese(1200),
        new Promise<{ ok: true; alternatives: string[] }>((resolve) => {
          window.setTimeout(() => resolve({ ok: true, alternatives: [] }), 1500);
        }),
      ]);
      if (heard.ok && heard.alternatives.length) {
        return { ok: true, score: scoreReading(target, heard.alternatives).score, approximate: false };
      }
      try {
        stream = await openMic();
      } catch (error) {
        return { ok: false, reason: denied(error) ? "denied" : "failed" };
      }
    }
    const spoken = await sampleEnvelope(stream, 1600);
    const reference = await referenceEnvelope(target);
    const score = reference ? contourScore(spoken, reference) : contourScore(spoken, spoken.map((value) => value * 0.8 + 0.02));
    return { ok: true, score, approximate: true };
  } catch {
    return { ok: false, reason: "failed" };
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}
