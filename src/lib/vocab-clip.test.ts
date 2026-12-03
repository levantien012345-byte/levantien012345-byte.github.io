import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { vocabClipIdSync } from "./clip-id";
import { initialClip, readingMayStart, resolveClip } from "./vocab-clip";

test("a broken bài khóa clip shows the still and then gives up", () => {
  const first = initialClip("/bai-khoa/l3-01/line-01-still.webp", "/bai-khoa/l3-01/line-01.webp", false);
  assert.equal(first.loading, true);
  assert.equal(first.src.endsWith("-still.webp"), true);
  const motion = resolveClip({ ...first, still: first.src, motion: "/bai-khoa/l3-01/line-01.webp", playing: false, event: "error" });
  assert.equal(motion.src, "/bai-khoa/l3-01/line-01.webp");
  assert.equal(motion.loading, true);
  const gaveUp = resolveClip({ still: first.src, motion: motion.src, playing: true, src: motion.src, event: "error" });
  assert.equal(gaveUp.src, "");
  assert.equal(gaveUp.loading, false);
  const timed = resolveClip({ still: first.src, motion: motion.src, playing: true, src: motion.src, event: "timeout" });
  assert.equal(timed.loading, false);
  assert.equal(timed.src, motion.src);
  const playing = initialClip(first.src, motion.src, true);
  assert.equal(playing.src, motion.src);
  const loaded = resolveClip({ still: first.src, motion: motion.src, playing: true, src: playing.src, event: "load" });
  assert.equal(loaded.loading, false);
});

test("a vocab clip id is the first 16 hex characters of sha256", () => {
  for (const text of ["清楚", "爷爷", "请你用奶奶再说得清楚些。"]) {
    assert.equal(vocabClipIdSync(text), createHash("sha256").update(text).digest("hex").slice(0, 16));
  }
});

test("reading waits for the picture, then starts anyway after three seconds", () => {
  assert.equal(readingMayStart("pending", 0), false);
  assert.equal(readingMayStart("pending", 2999), false);
  assert.equal(readingMayStart("pending", 3000), true);
  assert.equal(readingMayStart("ready", 0), true);
  assert.equal(readingMayStart("error", 0), true);
});
