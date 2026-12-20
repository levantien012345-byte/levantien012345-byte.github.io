import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { vocabClipIdSync } from "./clip-id";
import { neuralChineseUrl, loadNeuralChinese, resetNeuralChineseForTests } from "./neural-voice";
import { VOCAB_CLIP_IDS } from "./vocab-clip-ids";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

class FakeAudio {
  src = "";
  dataset: Record<string, string> = {};
  playbackRate = 1;
  paused = true;
  ended = false;
  currentTime = 0;
  duration = NaN;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  attrs: Record<string, string> = {};
  plays: string[] = [];
  style: Record<string, string> = {};
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  pause() { this.paused = true; }
  play() { this.paused = false; this.plays.push(this.src); return Promise.resolve(); }
}

function install(opts: { online?: boolean; fetchOk?: boolean } = {}) {
  const synthCalls: string[] = [];
  const fetches: string[] = [];
  const audios: FakeAudio[] = [];
  const g = globalThis as unknown as Record<string, unknown>;
  g.window = globalThis;
  g.document = {
    createElement: () => { const a = new FakeAudio(); audios.push(a); return a; },
    body: { appendChild: () => undefined },
  };
  Object.defineProperty(g, "navigator", { value: { onLine: opts.online ?? true }, configurable: true, writable: true });
  g.speechSynthesis = {
    speaking: false, pending: false, paused: false,
    getVoices: () => [], resume: () => undefined, cancel: () => undefined,
    speak: (u: { text: string }) => { synthCalls.push(u.text); },
  };
  g.SpeechSynthesisUtterance = class { text: string; constructor(t: string) { this.text = t; } };
  (g.URL as typeof URL).createObjectURL = (b: Blob) => "blob:neural/" + b.size + "/" + Math.random().toString(36).slice(2);
  g.fetch = async (url: string) => {
    fetches.push(String(url));
    if (opts.fetchOk === false) throw new TypeError("offline");
    return { ok: true, headers: { get: () => "audio/mpeg" }, blob: async () => new Blob([new Uint8Array(2000)]) };
  };
  return { synthCalls, fetches, audios };
}

const tick = () => new Promise((r) => setTimeout(r, 20));

test("neural URL keeps the whole line and asks for Chinese", () => {
  const line = "凡是过夜的访客，都要登记。我从地铁站到火车站。";
  const url = new URL(neuralChineseUrl(line));
  assert.equal(url.searchParams.get("text"), line);
  assert.equal(url.searchParams.get("lang"), "zh-CN");
  assert.match(url.host, /sayhi-name-tts/);
});

test("a character with no studio clip (咖) is read by the neural voice, not speechSynthesis", async () => {
  resetNeuralChineseForTests();
  const env = install();
  assert.equal(VOCAB_CLIP_IDS.has(vocabClipIdSync("咖")), false);
  const { speakClip } = await import("./vocab-clip");
  speakClip("咖");
  await tick(); await tick();
  assert.equal(env.synthCalls.length, 0);
  assert.ok(env.fetches.some((u) => u.includes("sayhi-name-tts") && u.includes(encodeURIComponent("咖"))));
  const played = env.audios.flatMap((a) => a.plays).filter((s) => s.startsWith("blob:neural/"));
  assert.equal(played.length, 1);
  const lesson = env.audios.find((a) => a.plays.includes(played[0]))!;
  assert.equal(lesson.dataset.clipId, vocabClipIdSync("咖"));
});

test("re-tapping reuses the cached neural clip (no second fetch)", async () => {
  resetNeuralChineseForTests();
  const env = install();
  await loadNeuralChinese("铁x");
  await loadNeuralChinese("铁x");
  assert.equal(env.fetches.length, 1);
});

test("playModel and speakChinese use the neural voice when online", async () => {
  resetNeuralChineseForTests();
  const env = install();
  const speech = await import("./speech");
  speech.playModel("地铁站");
  await tick(); await tick();
  speech.speakChinese("火车站");
  await tick(); await tick();
  assert.equal(env.synthCalls.length, 0);
  assert.equal(env.fetches.filter((u) => u.includes("sayhi-name-tts")).length, 2);
});

test("device speech is only the last resort when the neural voice cannot be fetched", async () => {
  resetNeuralChineseForTests();
  const env = install({ fetchOk: false });
  const speech = await import("./speech");
  speech.speakChinese("咖");
  await tick(); await tick();
  assert.deepEqual(env.synthCalls, ["咖"]);
});

test("Tập viết and the lesson model cards ask for studio clips first", () => {
  const writing = read("../components/writing.tsx");
  assert.match(writing, /useModelAudio\(current\?\.char \?\? null, true\)/);
  assert.match(writing, /speakClip\(upcoming\)/);
  const flow = read("../components/lesson-flow.tsx");
  assert.match(flow, /useModelAudio\(line: string \| null, clips = true/);
  assert.doesNotMatch(flow, /clips=\{VOCAB_CLIP_LESSONS\.has/);
  const screens = read("../components/lesson-screens.tsx");
  assert.doesNotMatch(screens, /speakChinese\(/);
});

test("grammar speakers use speakClip and karaoke follows the lesson audio clock", () => {
  const intro = read("../components/intro-stage.tsx");
  assert.match(intro, /speakClip\(example\.hanzi/);
  const karaoke = read("../components/grammar-karaoke.tsx");
  assert.match(karaoke, /clipMs\(text\)/);
  const speech = read("./speech.ts");
  assert.match(speech, /audio\.dataset\.clipId = vocabClipIdSync\(text\)/);
});
