import assert from "node:assert/strict";
import test from "node:test";
import { initialClip, resolveClip } from "./vocab-clip";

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
