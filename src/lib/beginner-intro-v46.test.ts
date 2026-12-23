import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// v46: "Nghe lại" on the Beginner Foundation Intro resumes from the last auto-read item, not from the start and
// not from a letter the learner tapped to hear.
const src = readFileSync("src/components/beginner-intro.tsx", "utf8");
const audio = readFileSync("src/lib/intro-audio.ts", "utf8");
const fn = (name: string) => {
  const start = src.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  const end = src.indexOf("\n  }\n", start);
  return src.slice(start, end);
};

test("v46: guided reading remembers the item it reached (startIndex + position in the slice)", () => {
  assert.match(src, /const resumeIndexRef = useRef\(0\)/);
  const play = fn("playSequence");
  assert.match(play, /items\.slice\(from\)/);
  assert.match(play, /resumeIndexRef\.current = from \+ localIndex/);
});

test("v46: only a natural end of the guided reading resets the resume position to 0", () => {
  const play = fn("playSequence");
  assert.match(play, /onDone: \(\) => \{\s*resumeIndexRef\.current = 0;/);
  // playIntroSequence calls onDone only after the loop finishes and only if it was not stopped/replaced.
  const seq = audio.slice(audio.indexOf("export function playIntroSequence"));
  const body = seq.slice(0, seq.indexOf("\n}\n"));
  assert.match(body, /if \(gen !== generation\) return;\s*handlers\.onItem\(null\);\s*handlers\.onDone\?\.\(\);/);
});

test("v46: tapping one letter plays only that item and leaves the resume position alone", () => {
  const one = fn("playOne");
  assert.match(one, /playIntroSequence\(\s*\[item\]/);
  assert.doesNotMatch(one, /resumeIndexRef/);
  assert.match(one, /setRunning\(false\)/, "button stays Nghe lại during a manual tap");
});

test("v46: Nghe lại resumes at the saved item; Dừng đọc keeps it; changing step resets it", () => {
  assert.match(src, /else playSequence\(sequenceFor\(step\), resumeIndexRef\.current\)/);
  assert.doesNotMatch(fn("stopSequence"), /resumeIndexRef/);
  const effect = src.slice(src.indexOf("// Auto-read the current step"));
  assert.match(effect.slice(0, 300), /resumeIndexRef\.current = 0;\s*playSequence\(sequenceFor\(step\)\)/);
});

/** Model of the resume rules, mirroring beginner-intro.tsx. */
class Resume {
  index = 0;
  guided(start: number, reached: number, finished: boolean) {
    this.index = finished ? 0 : start + reached;
  }
  tap() { /* manual tap never changes the resume position */ }
  stop() { /* Dừng đọc keeps it */ }
  step() { this.index = 0; }
  replay() { return this.index; }
}

test("v46: auto-read reaches k, tap another letter, Nghe lại resumes at k (not 0, not the tapped letter)", () => {
  const r = new Resume();
  r.guided(0, 7, false); // auto-read reached item 7
  r.tap();
  assert.equal(r.replay(), 7);
  r.guided(7, 3, false); // resumed, advanced to 10, then stopped
  r.stop();
  r.tap();
  assert.equal(r.replay(), 10);
  r.guided(10, 30, true); // finished naturally
  assert.equal(r.replay(), 0, "after the step finished, Nghe lại starts from the beginning");
  r.guided(0, 4, false);
  r.step();
  assert.equal(r.replay(), 0, "step change resets");
});
