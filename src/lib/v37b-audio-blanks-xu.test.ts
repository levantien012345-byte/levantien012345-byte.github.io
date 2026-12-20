import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { emptyProgress, type Progress } from "./learn";
import { claimSectionXu, claimVocabXu } from "./unlock-xu";
import { planUsageRounds, reviewSteps, type RoundWord, type VocabStep } from "./vocab-rounds";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const fresh = (): Progress => ({ ...emptyProgress(), xu: 0, xuEarned: 0, studyXu: 0 });

// ---------- Fix 3: xu ----------

test("v37: replaying Vocabulary pays only the improvement (4 -> 6 pays +2, 6 -> 5 pays 0)", () => {
  // l1-00: 5 points = 1 xu.
  const run1 = claimVocabXu(fresh(), "l1-00", 20);
  assert.equal(run1.xu, 4);
  assert.equal(run1.progress.vocabXuBest?.["l1-00"], 4);
  const run2 = claimVocabXu(run1.progress, "l1-00", 30);
  assert.equal(run2.xu, 2);
  assert.equal(run2.alreadyClaimed, false);
  assert.equal(run2.progress.xu, 6);
  assert.equal(run2.progress.studyXu, 6);
  assert.equal(run2.progress.vocabXuBest?.["l1-00"], 6);
  const run3 = claimVocabXu(run2.progress, "l1-00", 25);
  assert.equal(run3.xu, 0);
  assert.equal(run3.alreadyClaimed, true);
  assert.equal(run3.progress.xu, 6);
  assert.equal(run3.progress.vocabXuBest?.["l1-00"], 6);
});

test("v37: an older save that only has vocabXuClaimed tops up from the study xu it still holds", () => {
  // Anh Đại's iPhone: l1-00 claimed at 4 xu on v37, studyXu 4, no vocabXuBest.
  const legacy: Progress = { ...fresh(), xu: 4, xuEarned: 4, studyXu: 4, vocabXuClaimed: { "l1-00": true } };
  const replay = claimVocabXu(legacy, "l1-00", 30); // worth 6
  assert.equal(replay.xu, 2);
  assert.equal(replay.progress.xu, 6);
  assert.equal(replay.progress.studyXu, 6);
  assert.equal(replay.progress.vocabXuBest?.["l1-00"], 6);
  const again = claimVocabXu(replay.progress, "l1-00", 25); // worth 5, already 6
  assert.equal(again.xu, 0);
  // Several legacy claimed topics: study xu is shared, so it is still used as the (safe) baseline.
  const multi: Progress = { ...fresh(), xu: 5, xuEarned: 10, studyXu: 5, vocabXuClaimed: { "l1-00": true, "l1-01": true } };
  const multiReplay = claimVocabXu(multi, "l1-00", 30); // worth 6, baseline min(5, 6) = 5
  assert.equal(multiReplay.xu, 1);
  // Same score as before: nothing new.
  const same = claimVocabXu(legacy, "l1-00", 20); // worth 4
  assert.equal(same.xu, 0);
  assert.equal(same.progress.vocabXuBest?.["l1-00"], 4);
});

test("v37: +1 xu once per lesson for Video bài học, Ngữ pháp and Tập viết", () => {
  let p = fresh();
  for (const section of ["video", "grammar", "writing"] as const) {
    const first = claimSectionXu(p, "l1-00", section);
    assert.equal(first.xu, 1, section);
    p = first.progress;
    const again = claimSectionXu(p, "l1-00", section);
    assert.equal(again.xu, 0, section);
    p = again.progress;
  }
  assert.equal(p.xu, 3);
  assert.equal(p.studyXu, 3);
  assert.equal(claimSectionXu(p, "l2-20", "video").xu, 1);
  assert.equal(claimSectionXu(p, "l1-01", "writing").xu, 1);
});

test("v37: section xu is wired into Video bài học, Ngữ pháp and Tập viết completion", () => {
  const screens = read("../components/lesson-screens.tsx");
  assert.match(screens, /rememberSectionXu\(finishSection\(slug, "video"\)\)/);
  assert.match(screens, /rememberSectionXu\(finishSection\(slug, "grammar"\)\)/);
  assert.match(screens, /useSectionXu\(slug, "grammar", done\)/);
  assert.match(screens, /<PendingSectionXuNotice \/>/);
  assert.match(read("../components/writing.tsx"), /useSectionXu\(lessonId, "writing", finished\)/);
  assert.match(read("../components/providers.tsx"), /finishSection: \(slug, section\) =>/);
});

// ---------- Fix 2: duplicate fill-in ----------

function lessons() {
  const out: { id: string; words: RoundWord[] }[] = [];
  for (const lv of [1, 2]) {
    const c = JSON.parse(read("../../public/course/level-" + lv + ".json")) as { lessons: { id: string; parts: { words: RoundWord[] }[] }[] };
    for (const l of c.lessons) out.push({ id: l.id, words: l.parts.flatMap((p) => p.words) });
  }
  return out.filter((l) => l.id.startsWith("l1-") || (l.id.startsWith("l2-") && Number(l.id.slice(3)) <= 20));
}
const sig = (s: VocabStep) => (s.kind === "blank" ? s.wordId + "|" + s.hanzi : "");

test("v37: no repeated Chọn từ điền vào chỗ trống from l1-00 through l2-20", () => {
  const list = lessons();
  assert.equal(list.length, 45);
  for (const l of list) {
    const plan = planUsageRounds(l.words);
    assert.equal(plan.some((s) => s.id.startsWith("sum-")), false, l.id + " still has the round 1 summary blank");
    const missSets: Record<string, number>[] = [{}, { [l.words[0].id]: 2 }, Object.fromEntries(l.words.map((w) => [w.id, 1]))];
    for (const misses of missSets) {
      const all = [...plan, ...reviewSteps(l.words, misses, true, plan[plan.length - 1])];
      for (let i = 1; i < all.length; i += 1) {
        if (all[i].kind === "blank" && all[i - 1].kind === "blank") assert.notEqual(sig(all[i]), sig(all[i - 1]), l.id + " consecutive " + sig(all[i]));
      }
      const blanks = all.filter((s) => s.kind === "blank").map(sig);
      assert.equal(new Set(blanks).size, blanks.length, l.id + " duplicate blank " + blanks.join(","));
    }
  }
  const l100 = list.find((l) => l.id === "l1-00")!;
  const review = reviewSteps(l100.words, {}, true);
  assert.equal(review[0].kind, "blank");
  assert.equal(planUsageRounds(l100.words).at(-1)!.kind, "match");
});

test("v37: reviewSteps swaps a first fill-in that repeats the step right before it", () => {
  const l100 = lessons().find((l) => l.id === "l1-00")!;
  const first = reviewSteps(l100.words, {}, true)[0];
  assert.equal(first.kind, "blank");
  const fixed = reviewSteps(l100.words, {}, true, first)[0];
  if (fixed.kind === "blank") assert.notEqual(sig(fixed), sig(first));
});

// ---------- Fix 1: audio ----------

class FakeAudio {
  src = "";
  dataset: Record<string, string> = {};
  playbackRate = 1;
  paused = true;
  muted = false;
  currentTime = 0;
  error: unknown = null;
  removed = false;
  listeners: Record<string, (() => void)[]> = {};
  plays: string[] = [];
  rewinds = 0;
  style: Record<string, string> = {};
  failNext: string | null = null;
  attrs: Record<string, string> = {};
  setAttribute(k: string, v: string) { this.attrs[k] = v; if (k === "src") this.src = v; }
  getAttribute(k: string) { return k === "src" ? this.src || null : this.attrs[k] ?? null; }
  removeAttribute(k: string) { if (k === "src") this.src = ""; }
  addEventListener(type: string, fn: () => void) { (this.listeners[type] ??= []).push(fn); }
  removeEventListener(type: string, fn: () => void) { this.listeners[type] = (this.listeners[type] ?? []).filter((f) => f !== fn); }
  pause() { this.paused = true; }
  load() {}
  remove() { this.removed = true; }
  play() {
    this.paused = false;
    this.plays.push(this.src);
    if (this.failNext) {
      const name = this.failNext;
      this.failNext = null;
      const err = new Error(name);
      err.name = name;
      return Promise.reject(err);
    }
    return Promise.resolve();
  }
  fire(type: string) { for (const fn of [...(this.listeners[type] ?? [])]) fn(); }
}

function installAudio() {
  const audios: FakeAudio[] = [];
  const g = globalThis as unknown as Record<string, unknown>;
  g.window = globalThis;
  g.document = {
    createElement: () => { const a = new FakeAudio(); audios.push(a); return a; },
    body: { appendChild: () => undefined },
  };
  Object.defineProperty(g, "navigator", { value: { onLine: true }, configurable: true, writable: true });
  g.fetch = async () => ({ ok: true, headers: { get: () => "audio/mpeg" }, blob: async () => new Blob([new Uint8Array(1000)]) });
  (g.URL as typeof URL).createObjectURL = () => "blob:clip/" + Math.random().toString(36).slice(2);
  return audios;
}
const tick = () => new Promise((r) => setTimeout(r, 10));

test("v37: entry choice unlocks lesson audio inside every tap", () => {
  const src = read("../components/entry-choice.tsx");
  const taps = src.match(/onClick=\{\(\) => \{ unlockLessonAudio\(\); on(Continue|Restart)\(\); \}\}/g) ?? [];
  assert.equal(taps.length, 3);
});

test("v37: usage card waits while the entry dialog asks, then reads on every replay", () => {
  const src = read("../components/vocab-rounds.tsx");
  assert.match(src, /<UsageCard hold=\{holding\}/);
  assert.match(src, /if \(hold \|\| !spoken \|\| soundsMuted\(\)\) return;/);
});

test("v37: a vocab clip starts synchronously, rewinds to 0, and drops its listeners on cancel", async () => {
  const audios = installAudio();
  const { preloadVocabClips, playVocabClip, cachedVocabClip } = await import("./vocab-clip");
  preloadVocabClips(["妈"]);
  await tick(); await tick();
  assert.ok(cachedVocabClip("妈"), "clip cached");
  const { takeLessonAudio } = await import("./speech");
  const lesson = takeLessonAudio() as unknown as FakeAudio;
  let ended = 0;
  const before = lesson.plays.length;
  lesson.currentTime = 3;
  const cancel = playVocabClip("妈", { onEnd: () => { ended += 1; } });
  // Started inside the call, no promise hop.
  assert.equal(lesson.plays.length, before + 1);
  assert.equal(lesson.plays.at(-1), cachedVocabClip("妈"));
  assert.equal(lesson.currentTime, 0);
  assert.equal((lesson.listeners.ended ?? []).length, 1);
  cancel();
  assert.equal((lesson.listeners.ended ?? []).length, 0);
  lesson.fire("ended");
  assert.equal(ended, 0, "stale ended listener must not fire after cancel");
  // Replay again: plays again from the start.
  lesson.currentTime = 2;
  playVocabClip("妈", { onEnd: () => { ended += 1; } });
  assert.equal(lesson.plays.length, before + 2);
  assert.equal(lesson.currentTime, 0);
  lesson.fire("ended");
  assert.equal(ended, 1);
  assert.equal((lesson.listeners.ended ?? []).length, 0);
});

test("v37: a clip that fails after microphone use recovers by resetting / recreating the element and retrying", async () => {
  const audios = installAudio();
  const { playVocabClip } = await import("./vocab-clip");
  const { noteMicUsed } = await import("./speech");
  const { takeLessonAudio } = await import("./speech");
  const lesson = takeLessonAudio() as unknown as FakeAudio;
  noteMicUsed();
  lesson.failNext = "InvalidStateError";
  let missing = 0;
  playVocabClip("妈", { onMissing: () => { missing += 1; } });
  await tick(); await tick(); await tick();
  assert.equal(missing, 0, "recovered instead of giving up");
  void audios;
  const now = takeLessonAudio() as unknown as FakeAudio;
  assert.equal(now.paused, false, "clip is playing after recovery");
});
