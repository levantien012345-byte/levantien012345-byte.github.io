import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { vocabClipIdSync } from "./clip-id";
import { studioPack } from "./studio-pack";
import { KARAOKE_LESSONS, overlaps, pinyinPieces, proportionalTiming, spanAt, validTiming, type WordTiming } from "./word-timing";

const HAN = /[\u3400-\u9fff]/;

/** The Level 1 "Mở đầu" topic (l1-00) is not a v2 lesson file: its words and examples are in the built course, its Bài khóa lines in intro-stage. */
function introTexts() {
  const course = JSON.parse(readFileSync("public/course/level-1.json", "utf8")) as { lessons: { id: string; parts: { words?: { hanzi: string; pinyin: string; examples?: { hanzi: string; pinyin: string }[] }[]; sentences?: { hanzi: string; pinyin: string }[] }[] }[] };
  const intro = course.lessons.find((lesson) => lesson.id === "l1-00")!;
  const out: { hanzi: string; pinyin: string }[] = [];
  for (const part of intro.parts) {
    for (const word of part.words ?? []) {
      out.push({ hanzi: word.hanzi, pinyin: word.pinyin });
      for (const example of word.examples ?? []) out.push({ hanzi: example.hanzi, pinyin: example.pinyin });
    }
    for (const sentence of part.sentences ?? []) out.push({ hanzi: sentence.hanzi, pinyin: sentence.pinyin });
  }
  const stage = readFileSync("src/components/intro-stage.tsx", "utf8");
  const dialogue = stage.slice(stage.indexOf("const DIALOGUE"), stage.indexOf("const SELF_LINES"));
  for (const m of dialogue.matchAll(/hanzi: "([^"]+)", pinyin: "([^"]+)"/g)) out.push({ hanzi: m[1], pinyin: m[2] });
  return out;
}

/** Lessons that are not v2 (L2-14 on): Video bài học lines come from the studio pack, words/examples/sentences from the built course. */
function legacyTexts(id: string) {
  const level = id.startsWith("l2-") ? 2 : 1;
  const course = JSON.parse(readFileSync(`public/course/level-${level}.json`, "utf8")) as { lessons: { id: string; parts: { words?: { hanzi: string; pinyin: string; examples?: { hanzi: string; pinyin: string }[] }[]; sentences?: { hanzi: string; pinyin: string }[] }[] }[] };
  const lesson = course.lessons.find((item) => item.id === id)!;
  const out: { hanzi: string; pinyin: string }[] = [];
  const pack = studioPack(id);
  for (const line of pack?.lines ?? []) out.push({ hanzi: line.hanzi, pinyin: line.pinyin });
  for (const part of lesson.parts) {
    for (const sentence of part.sentences ?? []) out.push({ hanzi: sentence.hanzi, pinyin: sentence.pinyin });
    for (const word of part.words ?? []) {
      out.push({ hanzi: word.hanzi, pinyin: word.pinyin });
      for (const example of word.examples ?? []) out.push({ hanzi: example.hanzi, pinyin: example.pinyin });
    }
  }
  return out;
}

function lessonTexts(id: string) {
  if (id === "l1-00") return introTexts();
  if (!existsSync(`scripts/course-src/v2/${id}.json`)) return legacyTexts(id);
  const lesson = JSON.parse(readFileSync(`scripts/course-src/v2/${id}.json`, "utf8"));
  const lines = lesson.lines.map((line: { hanzi: string; pinyin: string }) => ({ hanzi: line.hanzi, pinyin: line.pinyin }));
  const words = lesson.words.flatMap((word: { hanzi: string; pinyin: string; example: { hanzi: string; pinyin: string } }) => [{ hanzi: word.hanzi, pinyin: word.pinyin }, { hanzi: word.example.hanzi, pinyin: word.example.pinyin }]);
  return [...lines, ...words] as { hanzi: string; pinyin: string }[];
}

function mp3Ms(path: string) {
  try {
    return Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path], { encoding: "utf8" }).trim()) * 1000;
  } catch {
    return NaN;
  }
}

test("karaoke lessons: every line, word and example has word timings next to its normal and slow audio", () => {
  for (const lessonId of KARAOKE_LESSONS) {
    for (const { hanzi } of lessonTexts(lessonId)) {
      const id = vocabClipIdSync(hanzi);
      for (const folder of ["public/audio", "public/audio/slow"]) {
        const file = `${folder}/${id}.json`;
        assert.ok(existsSync(file), `${lessonId}: no timing for ${hanzi} (${file})`);
        const timing = JSON.parse(readFileSync(file, "utf8")) as WordTiming;
        assert.ok(validTiming(timing), file);
        // Every Hanzi is inside a spoken word, words are in order and inside the clip.
        const chars = [...hanzi];
        chars.forEach((char, index) => {
          if (HAN.test(char)) assert.ok(timing.w.some((span) => span[0] <= index && index < span[1]), `${hanzi}: ${char} has no timing (${folder})`);
        });
        let previous = -1;
        for (const span of timing.w) {
          assert.ok(span[2] >= previous && span[2] <= span[3] && span[3] <= timing.d, `${hanzi}: spans out of order (${folder})`);
          previous = span[2];
        }
        // The timing was made from the same recording as the shipped clip.
        const ms = mp3Ms(`${folder}/${id}.mp3`);
        if (Number.isFinite(ms)) assert.ok(Math.abs(ms - timing.d) < 60, `${hanzi}: clip ${ms} ms vs timing ${timing.d} ms (${folder})`);
      }
    }
  }
});

test("karaoke lessons: pinyin syllables line up with the Hanzi", () => {
  for (const lessonId of KARAOKE_LESSONS) {
    for (const { hanzi, pinyin } of lessonTexts(lessonId)) assert.ok(pinyinPieces(hanzi, pinyin), `${lessonId}: pinyin does not line up: ${hanzi} / ${pinyin}`);
  }
});

test("highlight follows the audio clock: each word lights up from its start until the next word starts", () => {
  const timing: WordTiming = { v: 1, d: 2376, w: [[0, 1, 100, 238], [1, 2, 238, 412], [2, 5, 425, 1188], [6, 7, 1388, 1538]] };
  assert.equal(spanAt(timing, 50), null);
  assert.deepEqual(spanAt(timing, 100), [0, 1]);
  assert.deepEqual(spanAt(timing, 300), [1, 2]);
  assert.deepEqual(spanAt(timing, 418), [1, 2]);
  assert.deepEqual(spanAt(timing, 800), [2, 5]);
  assert.deepEqual(spanAt(timing, 1300), [2, 5]);
  assert.deepEqual(spanAt(timing, 2000), [6, 7]);
  // Paused audio keeps its currentTime, so the same time gives the same word after resume.
  assert.deepEqual(spanAt(timing, 800), spanAt(timing, 800));
  // Slow clip at a different speed: the slow file has its own timings, same words.
  const slow: WordTiming = { v: 1, d: 3816, w: [[0, 1, 100, 329], [1, 2, 329, 621], [2, 5, 642, 1912], [6, 7, 2246, 2496]] };
  assert.deepEqual(spanAt(slow, 1500), [2, 5]);
});

test("every karaoke clip: the word lit at the middle of each span is that span (normal and slow)", () => {
  for (const lessonId of KARAOKE_LESSONS) {
    for (const { hanzi } of lessonTexts(lessonId)) {
      for (const folder of ["public/audio", "public/audio/slow"]) {
        const timing = JSON.parse(readFileSync(`${folder}/${vocabClipIdSync(hanzi)}.json`, "utf8")) as WordTiming;
        timing.w.forEach((span, index) => {
          const next = timing.w[index + 1];
          const mid = next ? Math.min((span[2] + span[3]) / 2, next[2] - 1) : (span[2] + span[3]) / 2;
          if (next && next[2] === span[2]) return;
          assert.deepEqual(spanAt(timing, mid), [span[0], span[1]], `${hanzi} @${mid} (${folder})`);
        });
      }
    }
  }
});

test("fallback without timings: characters light up in proportion to the clip", () => {
  const timing = proportionalTiming("你好！你贵姓？", 1800);
  assert.equal(timing.w.length, 5);
  assert.deepEqual(spanAt(timing, 120), [0, 1]);
  assert.deepEqual(spanAt(timing, 1690), [5, 6]);
});

test("pinyin pieces: syllables map to their Hanzi, erhua covers 儿", () => {
  const pieces = pinyinPieces("快点儿！我们要赶八点的航班。", "Kuài diǎnr! Wǒmen yào gǎn bā diǎn de hángbān.")!;
  assert.ok(pieces);
  const lit = pieces.filter((piece) => overlaps(piece.chars, [1, 3])).map((piece) => piece.text);
  assert.deepEqual(lit, ["diǎnr"]);
  const hang = pieces.filter((piece) => overlaps(piece.chars, [11, 13])).map((piece) => piece.text);
  assert.deepEqual(hang, ["háng", "bān"]);
  assert.deepEqual(pinyinPieces("你好", "nǐ hǎo")!.filter((piece) => piece.chars).map((piece) => piece.chars), [[0, 1], [1, 2]]);
});
