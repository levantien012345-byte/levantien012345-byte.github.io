"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clipMs, loadWordTiming, proportionalTiming, spanAt, type WordTiming } from "@/lib/word-timing";
import { HAN_RE, hanziOrdinals, karaokeIndexAt } from "@/lib/grammar-chip";

export type KaraokeState = {
  /** Hanzi ordinal being spoken, -1 before the first, count when finished. */
  active: number;
  /** 0..1 progress of the playback. */
  progress: number;
  playing: boolean;
};

const IDLE: KaraokeState = { active: -1, progress: 0, playing: false };

/** Estimated device-speech length when no recording exists (TTS has no reliable clock). */
function ttsDurationMs(count: number) {
  return 350 + count * 420;
}

/**
 * Follows the lesson audio while it plays this sentence. Uses the recording's word timings when they exist,
 * otherwise spreads the Hanzi evenly over the clip; device speech falls back to a timer.
 */
export function useGrammarKaraoke(text: string) {
  const [state, setState] = useState<KaraokeState>(IDLE);
  const run = useRef(0);
  const frame = useRef(0);

  const stop = useCallback(() => {
    run.current += 1;
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = 0;
    setState(IDLE);
  }, []);

  // Reset whenever the sentence changes (next example) or the screen unmounts.
  useEffect(() => stop, [text, stop]);

  const start = useCallback(() => {
    run.current += 1;
    const mine = run.current;
    if (frame.current) cancelAnimationFrame(frame.current);
    const { ordinal, count } = hanziOrdinals(text);
    if (!count) return;
    const startedAt = performance.now();
    let timing: WordTiming | null | undefined;
    let timingSlow = false;
    void loadWordTiming(text, false).then((value) => {
      if (timing === undefined && !timingSlow) timing = value;
    });
    let sawClip = false;
    let lastAudioMs = -1;
    let lastMoveAt = startedAt;
    setState({ active: -1, progress: 0, playing: true });

    const publish = (ms: number, durationMs: number, wordTiming: WordTiming | null) => {
      const progress = durationMs > 0 ? Math.max(0, Math.min(1, ms / durationMs)) : 0;
      let active: number;
      if (wordTiming && wordTiming.w.length) {
        const span = spanAt(wordTiming, ms);
        if (!span) active = -1;
        else {
          let first = -1;
          for (let i = span[0]; i < span[1]; i += 1) {
            const k = ordinal.get(i);
            if (k !== undefined) { first = k; break; }
          }
          active = first < 0 ? -1 : first;
          // Inside a multi-character word, step through its characters evenly.
          if (first >= 0) {
            const owner = wordTiming.w.find((item) => item[0] === span[0] && item[1] === span[1]);
            const covered: number[] = [];
            for (let i = span[0]; i < span[1]; i += 1) { const k = ordinal.get(i); if (k !== undefined) covered.push(k); }
            if (owner && covered.length > 1 && owner[3] > owner[2]) {
              const inner = Math.max(0, Math.min(0.999, (ms - owner[2]) / (owner[3] - owner[2])));
              active = covered[Math.floor(inner * covered.length)];
            }
          }
        }
      } else {
        active = karaokeIndexAt(progress, count);
      }
      setState((prev) => (prev.active === active && Math.abs(prev.progress - progress) < 0.004 && prev.playing ? prev : { active, progress, playing: true }));
    };

    const tick = () => {
      if (mine !== run.current) return;
      const now = performance.now();
      const at = clipMs(text);
      if (at) {
        if (!sawClip) {
          sawClip = true;
          if (at.slow !== timingSlow || timing === undefined) {
            timingSlow = at.slow;
            timing = undefined;
            void loadWordTiming(text, at.slow).then((value) => { if (mine === run.current) timing = value; });
          }
        }
        if (at.ended) {
          stop();
          return;
        }
        if (at.ms !== lastAudioMs) { lastAudioMs = at.ms; lastMoveAt = now; }
        // Paused or replaced without an "ended" event: give up after a while.
        if (now - lastMoveAt > 4000) { stop(); return; }
        const durationMs = at.durationMs || (timing?.d ?? 0);
        const wordTiming = timing ?? (durationMs ? proportionalTiming(text, durationMs) : null);
        publish(at.ms, durationMs, wordTiming);
      } else if (sawClip) {
        // The lesson audio moved on to another clip.
        stop();
        return;
      } else {
        const elapsed = now - startedAt;
        // Give the recording a moment to load before treating this as device speech.
        if (elapsed > 900) {
          const duration = ttsDurationMs(count);
          const t = elapsed - 900;
          if (t >= duration) { stop(); return; }
          publish(t, duration, null);
        }
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [text, stop]);

  return { state, start, stop };
}

export function isHanChar(char: string) {
  return HAN_RE.test(char);
}

