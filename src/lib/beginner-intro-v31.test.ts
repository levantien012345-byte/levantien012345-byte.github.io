import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { NAME_TTS_ENDPOINT, nameAudioUrl, NAME_SPEECH_LANG, pickNameSpeech, INTRO_CLIPS, INTRO_FINALS, INTRO_INITIALS, STEP1_SEQUENCE, STEP2_SEQUENCE, finalClipName, step3Sequence } from "./intro-audio";
import { BEGINNER_INTRO_TEXT } from "./beginner-intro-text";

// v31: the 3-step Beginner Foundation Intro auto-reads with pre-recorded native Mandarin MP3s and
// karaoke highlighting on every step.

const DIR = "public/audio/intro";
const LANGS = ["en", "th", "ja", "ko", "id", "ms", "fil", "km", "lo", "es", "fr", "de", "pt", "it", "ru", "ar", "tr", "pl", "hi"];

/** MP3 duration from frame headers (ffprobe is not needed). */
function mp3Info(buf: Buffer) {
  let o = 0;
  if (buf.toString("latin1", 0, 3) === "ID3") o = 10 + ((buf[6] & 0x7f) << 21) + ((buf[7] & 0x7f) << 14) + ((buf[8] & 0x7f) << 7) + (buf[9] & 0x7f);
  const bitratesV1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
  const bitratesV2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  const rates = [44100, 48000, 32000];
  let frames = 0;
  let seconds = 0;
  let kbps = 0;
  while (o + 4 <= buf.length) {
    if (buf[o] !== 0xff || (buf[o + 1] & 0xe0) !== 0xe0) {
      o++;
      continue;
    }
    const version = (buf[o + 1] >> 3) & 3; // 3 = MPEG1, 2 = MPEG2, 0 = MPEG2.5
    const layer = (buf[o + 1] >> 1) & 3; // 1 = Layer III
    const brIdx = buf[o + 2] >> 4;
    const srIdx = (buf[o + 2] >> 2) & 3;
    const pad = (buf[o + 2] >> 1) & 1;
    if (layer !== 1 || brIdx === 0 || brIdx === 15 || srIdx === 3) {
      o++;
      continue;
    }
    const mpeg1 = version === 3;
    const sampleRate = rates[srIdx] / (mpeg1 ? 1 : version === 2 ? 2 : 4);
    kbps = (mpeg1 ? bitratesV1 : bitratesV2)[brIdx];
    const samples = mpeg1 ? 1152 : 576;
    const len = Math.floor(((mpeg1 ? 144 : 72) * kbps * 1000) / sampleRate) + pad;
    frames++;
    seconds += samples / sampleRate;
    o += len;
  }
  return { frames, seconds, kbps };
}

test("v31: every intro clip exists in public/audio/intro, is a valid non-empty MP3 with sound and a sensible length", () => {
  const names = Object.keys(INTRO_CLIPS);
  assert.equal(names.length, 49, "2 formula/step1 + 4 tones (ma1 shared) + 23 initials + 15 finals + 5 sentence chunks");
  const files = readdirSync(DIR).filter((f) => f.endsWith(".mp3")).sort();
  assert.deepEqual(files, names.map((n) => n + ".mp3").sort(), "intro folder holds exactly the mapped clips");
  for (const name of names) {
    const file = join(DIR, name + ".mp3");
    assert.ok(existsSync(file), "missing " + file);
    const buf = readFileSync(file);
    assert.ok(statSync(file).size > 2000, name + " too small: " + buf.length);
    const info = mp3Info(buf);
    assert.ok(info.frames >= 10, name + " has too few MP3 frames");
    assert.ok(info.kbps >= 64, name + " bitrate too low: " + info.kbps);
    const max = name === "nihaowojiao" ? 2.2 : 1.0;
    assert.ok(info.seconds >= 0.35 && info.seconds <= max, name + " duration " + info.seconds.toFixed(3) + "s out of range");
  }
});

test("v31: karaoke sequences cover step 1 (23 initials then 15 finals then nǐ, hǎo, mā), step 2 (4 tones) and step 3 (sentence chunks)", () => {
  assert.equal(INTRO_INITIALS.length, 23);
  assert.equal(INTRO_FINALS.length, 15);
  // Top-to-bottom: 23 initials -> 15 finals -> 3 formula cards.
  assert.deepEqual(STEP1_SEQUENCE.slice(0, 23).map((i) => i.clip), INTRO_INITIALS.map((i) => "init-" + i));
  assert.deepEqual(STEP1_SEQUENCE.slice(23, 38).map((i) => i.clip), INTRO_FINALS.map((f) => finalClipName(f)));
  assert.deepEqual(STEP1_SEQUENCE.slice(23, 38).map((i) => i.key), INTRO_FINALS.map((f) => finalClipName(f)), "final keys match the pill highlight keys");
  assert.deepEqual(STEP1_SEQUENCE.slice(38).map((i) => i.clip), ["ni", "hao", "ma1"]);
  assert.deepEqual(STEP1_SEQUENCE.slice(38).map((i) => i.key), ["formula-0", "formula-1", "formula-2"]);
  assert.equal(STEP1_SEQUENCE.length, 41, "step 1 karaoke: 23 initials + 15 finals + 3 formulas");
  assert.deepEqual(STEP2_SEQUENCE.map((i) => i.clip), ["ma1", "ma2", "ma3", "ma4"]);
  assert.deepEqual(step3Sequence(false, "An").map((i) => i.clip ?? "name"), ["wo", "jiao", "name"]);
  assert.deepEqual(step3Sequence(true, "An").map((i) => i.clip ?? "name"), ["nihao", "wo", "jiao", "name"]);
  assert.equal(step3Sequence(true, "Tiên")[3].speak, "Tiên");
  for (const f of INTRO_FINALS) assert.ok(INTRO_CLIPS[finalClipName(f)], "final " + f + " has a clip");
  for (const item of [...STEP1_SEQUENCE, ...STEP2_SEQUENCE, ...step3Sequence(true, "An")]) if (item.clip) assert.ok(INTRO_CLIPS[item.clip], "sequence clip " + item.clip);
  assert.equal(finalClipName("ü"), "final-v");
});

test("v31: intro plays on one shared audio element, unlocked from the entry taps, and highlights karaoke-style", () => {
  const intro = readFileSync("src/components/beginner-intro.tsx", "utf8");
  const lib = readFileSync("src/lib/intro-audio.ts", "utf8");
  const onboarding = readFileSync("src/components/onboarding.tsx", "utf8");
  const profile = readFileSync("src/components/profile-screen.tsx", "utf8");
  assert.equal((lib.match(/document\.createElement\("audio"\)/g) ?? []).length, 1, "one shared audio element");
  assert.ok(lib.includes('addEventListener("ended"'), "sequence chains on ended");
  assert.ok(lib.includes(".catch("), "play() rejections are handled");
  assert.ok(onboarding.includes("unlockIntroAudio(); markBeginnerIntroPending()"), "ProfileSetup Tiếp tục unlocks audio");
  assert.ok(profile.includes("unlockIntroAudio(); openBeginnerIntro();"), "Profile reopen unlocks audio");
  assert.ok(intro.includes("onPointerDownCapture={() => unlockIntroAudio()}"), "taps inside the intro unlock audio");
  assert.ok(intro.includes("playSequence(sequenceFor(step))"), "each step auto-plays its karaoke sequence");
  assert.ok(intro.includes("data-initial-pill") && intro.includes("data-final-pill"), "initials and finals are tappable pills");
  assert.ok(intro.includes("data-karaoke-toggle"), "replay/stop toggle exists");
  assert.ok(intro.includes("data-greeting-tile"), "greeting chunk can light up in step 3");
  assert.ok(!intro.includes("playWordAudio"), "intro no longer depends on the word player");
});

test("v31: replay/stop labels are translated in all 20 languages with no Vietnamese leakage", () => {
  const VI = /[ăđơưĂĐƠƯảạẳẵặẩẫậẻẽẹểễệỉĩịỏọổỗộởỡợủũụửữựỷỹỵẢẠẲẴẶẨẪẬẺẼẸỂỄỆỈĨỊỎỌỔỖỘỞỠỢỦŨỤỬỮỰỶỸỴ]/;
  for (const key of ["Nghe lại", "Dừng đọc"]) {
    for (const locale of LANGS) {
      const value = BEGINNER_INTRO_TEXT[key]?.[locale as "en"];
      assert.ok(value && value.trim(), locale + ": missing " + key);
      assert.ok(!VI.test(value!), locale + ": " + key + " -> " + value);
      assert.notEqual(value, key);
    }
  }
});

test("v31 follow-up: Step 1 shows the initials/finals card above the 3 formula cards", () => {
  const intro = readFileSync("src/components/beginner-intro.tsx", "utf8");
  const letters = intro.indexOf("data-letters-card");
  const formulas = intro.indexOf("{FORMULAS.map");
  assert.ok(letters > 0 && formulas > 0 && letters < formulas, "letters card must come before the formula cards");
});

test("v31 follow-up: the learner's name is read in a matching language, never forced zh-CN for Latin names", () => {
  const voices = [{ lang: "zh-CN" }, { lang: "en-US" }, { lang: "vi-VN" }, { lang: "fr-FR" }];
  assert.equal(NAME_SPEECH_LANG.vi, "vi-VN");
  assert.equal(NAME_SPEECH_LANG.en, "en-US");
  assert.equal(NAME_SPEECH_LANG.tr, "tr-TR");
  assert.equal(NAME_SPEECH_LANG.pl, "pl-PL");
  assert.equal(NAME_SPEECH_LANG.hi, "hi-IN");
  const workerSrc = readFileSync("workers/sayhi-name-tts/worker.js", "utf8");
  for (const l of ["tr", "pl", "hi"]) assert.ok(workerSrc.includes(l + ': "' + l + '"'), "worker LANGS missing " + l);
  const vi = pickNameSpeech("Aaa", "vi", voices);
  assert.equal(vi.lang, "vi-VN");
  assert.equal(vi.voiceIndex, 2);
  const tien = pickNameSpeech("Tiên", "vi", voices);
  assert.ok(!/^zh/i.test(tien.lang));
  assert.equal(pickNameSpeech("John", "en", voices).lang, "en-US");
  assert.equal(pickNameSpeech("Marie", "fr", voices).lang, "fr-FR");
  // No matching voice installed: still a non-Chinese language tag.
  const none = pickNameSpeech("Aaa", "km", [{ lang: "zh-CN" }]);
  assert.equal(none.lang, "km-KH");
  assert.equal(none.voiceIndex, -1);
  // Browser language fallback when locale is unknown, never zh.
  assert.equal(pickNameSpeech("Aaa", undefined, [], "zh-CN").lang, "en-US");
  // Chinese names keep zh-CN.
  const zh = pickNameSpeech("小明", "vi", voices);
  assert.equal(zh.lang, "zh-CN");
  assert.equal(zh.voiceIndex, 0);
  assert.equal(step3Sequence(false, "Aaa", "vi")[2].locale, "vi");
});

test("v31 follow-up: speechSynthesis is primed inside the tap, resumed before speaking, and the name tile is tappable", () => {
  const lib = readFileSync("src/lib/intro-audio.ts", "utf8");
  const intro = readFileSync("src/components/beginner-intro.tsx", "utf8");
  assert.ok(lib.includes("unlockIntroSpeech();"), "unlockIntroAudio primes speech");
  assert.ok(lib.includes("silent.volume = 0"), "silent priming utterance");
  assert.ok(lib.includes("let speechUnlocked = false"), "prime only once");
  assert.ok(lib.includes("synth.resume()"), "resume before speak");
  assert.ok(intro.includes("unlockIntroAudio();\n                      place(index);".replace("\\n", "\n")) || /unlockIntroAudio\(\);\s*place\(index\);/.test(intro), "name tile tap unlocks audio/speech");
  assert.ok(intro.includes("{ key, speak: spokenName, locale: spokenLocale }"), "name tile speaks the Chinese name in Mandarin");
});

test("v31 follow-up: the learner's name plays as a real MP3 from the name TTS worker on the shared intro audio element", () => {
  const lib = readFileSync("src/lib/intro-audio.ts", "utf8");
  const intro = readFileSync("src/components/beginner-intro.tsx", "utf8");
  assert.ok(lib.includes('NAME_TTS_ENDPOINT = process.env.NEXT_PUBLIC_NAME_TTS_URL || "https://sayhi-name-tts.tienlegames.workers.dev"'), "worker endpoint constant");
  assert.match(lib, /export function nameAudioUrl\(name: string, locale\?: string\)/);
  assert.ok(lib.includes('"/?text=" + encodeURIComponent(text) + "&lang=" + encodeURIComponent(lang)'), "URL builder encodes text and lang");
  assert.ok(lib.includes('hasChinese(text) ? "zh-CN"'), "Chinese names use zh-CN");
  assert.match(lib, /export function preloadNameAudio\(name: string, locale\?: string\)/);
  assert.ok(lib.includes("const nameBlobs = new Map"), "name MP3 blob cache");
  assert.ok(intro.includes("void preloadNameAudio(spokenName, spokenLocale);"), "intro preloads the Chinese name MP3 on mount");
  // speakName tries the MP3 on the shared element before any speechSynthesis fallback.
  const speak = lib.slice(lib.indexOf("async function speakName(name: string, locale: string | undefined, gen: number)"));
  assert.ok(speak.indexOf("playNameMp3(name, locale, gen)") >= 0 && speak.indexOf("playNameMp3(name, locale, gen)") < speak.indexOf("speakNameFallback"), "MP3 first, speech fallback second");
  assert.ok(lib.includes("await playUrlOnSharedElement(src, gen, 8000)"), "name MP3 plays on the shared element");
  assert.equal((lib.match(/document\.createElement\("audio"\)/g) ?? []).length, 1, "still one shared audio element");
  assert.ok(lib.includes("if (synth.speaking || synth.pending) synth.cancel();"), "no cancel() on an idle speech queue");
  assert.ok(lib.includes("let activeUtterance"), "utterance reference kept");
  assert.ok(existsSync("workers/sayhi-name-tts/worker.js"), "worker source kept in the repo");
  assert.equal(NAME_TTS_ENDPOINT, "https://sayhi-name-tts.tienlegames.workers.dev");
  assert.equal(nameAudioUrl("  Tiên  ", "vi"), NAME_TTS_ENDPOINT + "/?text=Ti%C3%AAn&lang=vi");
  assert.equal(nameAudioUrl("Aaa", "vi"), NAME_TTS_ENDPOINT + "/?text=Aaa&lang=vi");
  assert.equal(nameAudioUrl("John", "en"), NAME_TTS_ENDPOINT + "/?text=John&lang=en");
  assert.equal(nameAudioUrl("小龙", "vi"), NAME_TTS_ENDPOINT + "/?text=%E5%B0%8F%E9%BE%99&lang=zh-CN");
  assert.equal(nameAudioUrl("A   b", "en"), NAME_TTS_ENDPOINT + "/?text=A%20b&lang=en");
  assert.ok(nameAudioUrl("x".repeat(50), "en").includes("text=" + "x".repeat(30) + "&"));
});
