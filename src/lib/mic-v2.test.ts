import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { scoreLevel1Reading } from "./l1-mic";
import { createAlternativeBag, listenMandarinV2, MIC_V2_SILENCE_MS, micV2Enabled, prewarmLessonMic, resetMicWarmup, scoreV2Enabled, usageManualNextEnabled } from "./mic-v2";

type Handler = ((event?: never) => void) | null;

class FakeRecognition {
  static mode: "empty-then-text" | "empty-twice" | "deny" | "interim" | "alternatives" = "empty-twice";
  static starts = 0;
  static last: FakeRecognition | null = null;
  lang = "";
  interimResults = false;
  maxAlternatives = 1;
  continuous = false;
  onresult: Handler = null;
  onerror: Handler = null;
  onend: Handler = null;
  start() {
    FakeRecognition.starts += 1;
    FakeRecognition.last = this;
    const attempt = FakeRecognition.starts;
    queueMicrotask(() => {
      if (FakeRecognition.mode === "deny") {
        this.onerror?.({ error: "not-allowed" } as never);
        this.onend?.();
        return;
      }
      if (FakeRecognition.mode === "alternatives") {
        this.onresult?.({ results: [{ isFinal: false, length: 2, 0: { transcript: "学生" }, 1: { transcript: "雪" } }] } as never);
        this.onresult?.({ results: [{ isFinal: false, length: 1, 0: { transcript: "水" } }] } as never);
        this.onresult?.({ results: [{ isFinal: true, length: 2, 0: { transcript: "水" }, 1: { transcript: "睡" } }] } as never);
        this.onend?.();
        return;
      }
      if (FakeRecognition.mode === "interim") {
        this.onresult?.({ results: [{ isFinal: false, length: 1, 0: { transcript: "我" } }] } as never);
        return;
      }
      if (FakeRecognition.mode === "empty-then-text" && attempt === 1) {
        this.onerror?.({ error: "no-speech" } as never);
        this.onend?.();
        return;
      }
      if (FakeRecognition.mode === "empty-twice") {
        this.onerror?.({ error: "aborted" } as never);
        this.onend?.();
        return;
      }
      this.onresult?.({ results: [{ isFinal: true, length: 1, 0: { transcript: "我" } }] } as never);
      this.onend?.();
    });
  }
  stop() {
    this.onend?.();
  }
  abort() {
    this.onend?.();
  }
}

const host = globalThis as typeof globalThis & {
  window?: typeof globalThis;
  SpeechRecognition?: typeof FakeRecognition;
  navigator: { mediaDevices?: { getUserMedia: (constraints: MediaStreamConstraints) => Promise<MediaStream> } };
};

function installMic() {
  (host as { window: unknown }).window = host;
  host.SpeechRecognition = FakeRecognition;
  (host.navigator as { mediaDevices: unknown }).mediaDevices = {
    getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) as unknown as MediaStream,
  };
  delete (host as { __introHeard?: unknown }).__introHeard;
}

describe("lesson l1-01 microphone", { concurrency: 1 }, () => {
test("levels 1 to 7 use the longer mic, first-try score, and manual usage advance", () => {
  for (const id of ["l1-00", "l1-01", "l1-02", "l2-01", "l3-05", "l4-24", "l5-01", "l6-01", "l7-24"]) {
    assert.equal(micV2Enabled(id), true, id);
    assert.equal(scoreV2Enabled(id), true, id);
    assert.equal(usageManualNextEnabled(id), true, id);
  }
  assert.equal(micV2Enabled("l8-01"), false);
  assert.equal(scoreV2Enabled("l8-01"), false);
  assert.equal(usageManualNextEnabled(undefined), false);
  assert.equal(micV2Enabled(undefined), false);
});

test("the first tap opens the mic once and then lets it go", async () => {
  resetMicWarmup();
  let calls = 0;
  let stops = 0;
  (host.navigator as { mediaDevices: unknown }).mediaDevices = {
    getUserMedia: async () => {
      calls += 1;
      return { getTracks: () => [{ stop() { stops += 1; } }] } as unknown as MediaStream;
    },
  };
  prewarmLessonMic();
  prewarmLessonMic();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(calls, 1);
  assert.equal(stops, 1);
  resetMicWarmup();
});

test("a failed warm-up can be tried again on a later tap", async () => {
  resetMicWarmup();
  let calls = 0;
  (host.navigator as { mediaDevices: unknown }).mediaDevices = {
    getUserMedia: async () => {
      calls += 1;
      throw new DOMException("no", "NotAllowedError");
    },
  };
  prewarmLessonMic();
  await new Promise((resolve) => setTimeout(resolve, 20));
  prewarmLessonMic();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(calls, 2);
  resetMicWarmup();
});

test("an early empty end restarts once, then scores the next transcript", async () => {
  installMic();
  FakeRecognition.mode = "empty-then-text";
  FakeRecognition.starts = 0;
  const heard = await scoreLevel1Reading("我", "l1-01");
  assert.equal(FakeRecognition.starts, 2);
  assert.equal(FakeRecognition.last?.interimResults, true);
  assert.equal(FakeRecognition.last?.continuous, true);
  assert.equal(heard.ok, true);
  if (heard.ok) assert.equal(heard.score, 100);
});

test("two empty ends stay a miss and do not award", async () => {
  installMic();
  FakeRecognition.mode = "empty-twice";
  FakeRecognition.starts = 0;
  const heard = await scoreLevel1Reading("我", "l1-01");
  assert.equal(FakeRecognition.starts, 2);
  assert.deepEqual(heard, { ok: false, reason: "no-speech" });
});

test("a denied microphone does not restart", async () => {
  installMic();
  FakeRecognition.mode = "deny";
  FakeRecognition.starts = 0;
  const heard = await listenMandarinV2();
  assert.equal(FakeRecognition.starts, 1);
  assert.deepEqual(heard, { ok: false, reason: "denied" });
});

test("other lessons still stop on the first empty end", async () => {
  installMic();
  FakeRecognition.mode = "empty-twice";
  FakeRecognition.starts = 0;
  const heard = await scoreLevel1Reading("我", "l8-01");
  assert.equal(FakeRecognition.starts, 1);
  assert.deepEqual(heard, { ok: false, reason: "no-speech" });
});

test("silence after an interim line ends the turn with that line", async () => {
  installMic();
  FakeRecognition.mode = "interim";
  FakeRecognition.starts = 0;
  const heard = await listenMandarinV2();
  assert.equal(heard.ok, true);
  if (heard.ok) assert.deepEqual(heard.alternatives, ["我"]);
  assert.equal(MIC_V2_SILENCE_MS, 550, "v33: shorter silence after speech");
});
test("Build 16: every alternative heard is kept, and the best one scores", async () => {
  installMic();
  FakeRecognition.mode = "alternatives";
  FakeRecognition.starts = 0;
  const heard = await listenMandarinV2();
  assert.equal(FakeRecognition.last?.maxAlternatives, 5);
  assert.equal(heard.ok, true);
  if (heard.ok) assert.deepEqual(heard.alternatives, ["水", "睡", "学生", "雪"]);
  FakeRecognition.starts = 0;
  const scored = await scoreLevel1Reading("学生", "l1-01");
  assert.equal(scored.ok, true);
  if (scored.ok) assert.equal(scored.score, 100, "an earlier good interim line is not lost");
});

test("Build 16: split results also offer their joined line", () => {
  const bag = createAlternativeBag();
  bag.add(["学"], true);
  bag.add(["学"], true);
  bag.add(["生"], false);
  bag.add(["学生"], false);
  bag.add(["生"], true);
  assert.deepEqual(bag.list(), ["学", "生", "学生"]);
});
});
