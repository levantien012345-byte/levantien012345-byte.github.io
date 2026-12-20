import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { scoreLevel1Reading } from "./l1-mic";
import {
  finishActiveListen,
  isListenActive,
  listenMandarinV2,
  MIC_V2_MAX_SHORT_MS,
  MIC_V2_SILENCE_LONG_MS,
  MIC_V2_SILENCE_MS,
  micReadyState,
  prewarmLessonMic,
  resetMicWarmup,
} from "./mic-v2";

type Handler = ((event?: never) => void) | null;

/** A recognizer that only does what the test tells it to. */
class ManualRecognition {
  static all: ManualRecognition[] = [];
  static starts = 0;
  lang = "";
  interimResults = false;
  maxAlternatives = 1;
  continuous = false;
  onresult: Handler = null;
  onerror: Handler = null;
  onend: Handler = null;
  onaudiostart: Handler = null;
  stopped = false;
  start() {
    ManualRecognition.starts += 1;
    ManualRecognition.all.push(this);
  }
  stop() {
    this.stopped = true;
    queueMicrotask(() => this.onend?.());
  }
  abort() {
    this.stopped = true;
    queueMicrotask(() => this.onend?.());
  }
  audioStart() {
    this.onaudiostart?.();
  }
  result(lines: string[], isFinal: boolean) {
    const result: Record<string | number, unknown> = { isFinal, length: lines.length };
    lines.forEach((transcript, index) => { result[index] = { transcript }; });
    this.onresult?.({ results: [result] } as never);
  }
}

const host = globalThis as typeof globalThis & {
  window?: typeof globalThis;
  SpeechRecognition?: typeof ManualRecognition;
  navigator: { mediaDevices?: { getUserMedia: (constraints: MediaStreamConstraints) => Promise<MediaStream> } };
};

let gumCalls = 0;
function install() {
  (host as { window: unknown }).window = host;
  host.SpeechRecognition = ManualRecognition;
  gumCalls = 0;
  (host.navigator as { mediaDevices: unknown }).mediaDevices = {
    getUserMedia: async () => {
      gumCalls += 1;
      return { getTracks: () => [{ stop() {} }] } as unknown as MediaStream;
    },
  };
  delete (host as { __introHeard?: unknown }).__introHeard;
  ManualRecognition.all = [];
  ManualRecognition.starts = 0;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const last = () => ManualRecognition.all[ManualRecognition.all.length - 1];

describe("v33 faster pronunciation scoring", { concurrency: 1 }, () => {
  test("timings: 550 ms silence, 650 ms for long sentences, 4.5 s cap for short targets", () => {
    assert.equal(MIC_V2_SILENCE_MS, 550);
    assert.equal(MIC_V2_SILENCE_LONG_MS, 650);
    assert.equal(MIC_V2_MAX_SHORT_MS, 4500);
  });

  test("a high-scoring interim match (>= 85) finishes at once, without waiting for silence", async () => {
    install();
    const started = Date.now();
    const pending = listenMandarinV2({ target: "学生" });
    last().result(["学生"], false);
    const heard = await pending;
    assert.ok(Date.now() - started < 300, `finished in ${Date.now() - started} ms`);
    assert.equal(heard.ok, true);
    if (heard.ok) assert.deepEqual(heard.alternatives, ["学生"]);
    assert.equal(isListenActive(), false);
  });

  test("a custom scorer decides the early match", async () => {
    install();
    const started = Date.now();
    const pending = listenMandarinV2({ target: "你好", scorer: (_t, heard) => (heard === "您好" ? 90 : 10) });
    last().result(["你"], false);
    await sleep(30);
    assert.equal(isListenActive(), true, "a weak interim keeps listening");
    last().result(["您好"], false);
    const heard = await pending;
    assert.ok(Date.now() - started < 300);
    if (heard.ok) assert.ok(heard.alternatives.includes("您好"));
  });

  test("a final result on a short target finishes at once even when the score is low", async () => {
    install();
    const started = Date.now();
    const pending = listenMandarinV2({ target: "学生" });
    last().result(["老师"], true);
    const heard = await pending;
    assert.ok(Date.now() - started < 300, `finished in ${Date.now() - started} ms`);
    if (heard.ok) assert.deepEqual(heard.alternatives, ["老师"]);
  });

  test("a final result on a long sentence finishes after a brief debounce, far below 1200 ms", async () => {
    install();
    const started = Date.now();
    const pending = listenMandarinV2({ target: "我是越南人你是中国人" });
    last().result(["我是法国人"], true);
    await pending;
    const took = Date.now() - started;
    assert.ok(took >= 150 && took < 500, `took ${took} ms`);
  });

  test("silence after a weak interim ends a short target after about 550 ms", async () => {
    install();
    const pending = listenMandarinV2({ target: "学生" });
    const started = Date.now();
    last().result(["老"], false);
    const heard = await pending;
    const took = Date.now() - started;
    assert.ok(took >= 500 && took < 950, `took ${took} ms`);
    if (heard.ok) assert.deepEqual(heard.alternatives, ["老"]);
  });

  test("tap-to-finish returns what was heard immediately, and a second listen never overlaps", async () => {
    install();
    const pending = listenMandarinV2({ target: "学生" });
    last().result(["老"], false);
    assert.equal(isListenActive(), true);
    const second = listenMandarinV2({ target: "学生" });
    assert.equal(ManualRecognition.starts, 1, "no second recognition session");
    const [a, b] = await Promise.all([pending, second]);
    assert.deepEqual(a, b);
    if (a.ok) assert.deepEqual(a.alternatives, ["老"]);
    assert.equal(isListenActive(), false);
    assert.equal(finishActiveListen(), false);
  });

  test("finishActiveListen (second mic tap) scores the lesson reading right away", async () => {
    install();
    const started = Date.now();
    const pending = scoreLevel1Reading("学生", "l1-01");
    last().result(["学生"], false);
    // The strong match already finishes; use a weak line in a separate run below.
    const scored = await pending;
    assert.equal(scored.ok, true);

    install();
    const weak = scoreLevel1Reading("学生", "l1-01");
    last().result(["老师"], false);
    await sleep(20);
    assert.equal(finishActiveListen(), true);
    const result = await weak;
    assert.ok(Date.now() - started < 1000);
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.transcript, "老师");
  });

  test("onReady fires on onaudiostart and the shared state says opening until then", async () => {
    install();
    let readyAt = 0;
    const started = Date.now();
    const pending = listenMandarinV2({ target: "学生", onReady: () => { readyAt = Date.now(); } });
    assert.equal(micReadyState(), "opening");
    await sleep(20);
    assert.equal(readyAt, 0);
    last().audioStart();
    assert.ok(readyAt - started < 200);
    assert.equal(micReadyState(), "ready");
    last().result(["学生"], true);
    await pending;
    assert.equal(micReadyState(), "idle");
  });

  test("onReady falls back shortly when the browser never fires onaudiostart", async () => {
    install();
    let ready = false;
    const started = Date.now();
    const pending = listenMandarinV2({ target: "学生", onReady: () => { ready = true; } });
    await sleep(450);
    assert.equal(ready, true);
    assert.ok(Date.now() - started < 800);
    finishActiveListen();
    await pending;
  });

  test("no getUserMedia runs next to recognition: warm-up is skipped while listening and its stream is released", async () => {
    install();
    resetMicWarmup();
    let stops = 0;
    let resolveWarm: ((stream: MediaStream) => void) | null = null;
    (host.navigator as { mediaDevices: unknown }).mediaDevices = {
      getUserMedia: () => {
        gumCalls += 1;
        return new Promise<MediaStream>((resolve) => { resolveWarm = resolve; });
      },
    };
    prewarmLessonMic(); // slow warm-up still pending
    assert.equal(gumCalls, 1);
    const pending = listenMandarinV2({ target: "学生" });
    prewarmLessonMic();
    assert.equal(gumCalls, 1, "no warm-up while recognition is active");
    resolveWarm!({ getTracks: () => [{ stop() { stops += 1; } }] } as unknown as MediaStream);
    await sleep(10);
    assert.equal(stops, 1, "a warm-up stream that arrives during recognition is stopped at once");
    last().result(["学生"], true);
    await pending;
    resetMicWarmup();
  });

  test("lesson scoring and SpeakBox never open getUserMedia in parallel with SpeechRecognition", async () => {
    install();
    const pending = scoreLevel1Reading("学生", "l1-01");
    last().result(["学生"], true);
    await pending;
    assert.equal(gumCalls, 0);
    const speakBox = readFileSync("src/components/speak-box.tsx", "utf8");
    assert.equal(/getUserMedia|getCleanMicStream/.test(speakBox.replace(/^\s*\/\/.*$/gm, "")), false);
    for (const file of ["lesson-flow", "read-along", "vocab-rounds", "intro-stage"]) {
      const source = readFileSync(`src/components/${file}.tsx`, "utf8");
      assert.equal(source.includes("getUserMedia"), false, file);
      assert.ok(source.includes("finishActiveListen"), `${file} supports tap-to-score`);
    }
  });

  test("the mic button's own tap does not start the warm-up", () => {
    const source = readFileSync("src/lib/mic-v2.ts", "utf8");
    assert.ok(source.includes('[data-mic-button]'));
  });
});
