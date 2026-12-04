"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useText } from "@/i18n/locale";
import { recordLessonPoints } from "@/lib/lesson-points";
import { scoreV2Enabled } from "@/lib/mic-v2";
import { applyAnswer, applySkipPenalty, claimSkip, emptyStreak, readingCounts, streakBadge, type StreakState } from "@/lib/score-streak";

type Pop = { id: number; gained: number };

type ScoreApi = {
  points: number;
  run: number;
  bestRun: number;
  pop: Pop | null;
  v2: boolean;
  award: (correct: boolean) => void;
  awardReading: (score: number) => void;
  markSpoken: (itemId: string) => void;
  leaveUnscored: (itemId: string) => void;
  skipMic: () => void;
  finish: () => void;
};

const fallback: ScoreApi = {
  points: 0,
  run: 0,
  bestRun: 0,
  pop: null,
  v2: false,
  award: () => undefined,
  awardReading: () => undefined,
  markSpoken: () => undefined,
  leaveUnscored: () => undefined,
  skipMic: () => undefined,
  finish: () => undefined,
};

const ScoreContext = createContext<ScoreApi | null>(null);

export function useLessonScore() {
  return useContext(ScoreContext) ?? fallback;
}

export function LessonScoreProvider({ lessonId, children }: { lessonId: string; children: ReactNode }) {
  const [state, setState] = useState<StreakState>(emptyStreak);
  const [pop, setPop] = useState<Pop | null>(null);
  const serial = useRef(0);
  const saved = useRef(false);
  const spoken = useRef(new Set<string>());
  const penalized = useRef(new Set<string>());
  const latest = useRef(state);
  latest.current = state;
  const v2 = scoreV2Enabled(lessonId);
  const award = useCallback((correct: boolean) => {
    const next = applyAnswer(latest.current, correct);
    latest.current = next.state;
    setState(next.state);
    if (next.gained > 0) {
      serial.current += 1;
      setPop({ id: serial.current, gained: next.gained });
    }
  }, []);
  const awardReading = useCallback((score: number) => award(readingCounts(score)), [award]);
  const markSpoken = useCallback((itemId: string) => {
    if (itemId) spoken.current.add(itemId);
  }, []);
  const leaveUnscored = useCallback((itemId: string) => {
    if (!v2) return;
    const claim = claimSkip(spoken.current, penalized.current, itemId);
    penalized.current = claim.penalized;
    if (!claim.penalize) return;
    const next = applySkipPenalty(latest.current);
    latest.current = next.state;
    setState(next.state);
    serial.current += 1;
    setPop({ id: serial.current, gained: -1 });
  }, [v2]);
  const finish = useCallback(() => {
    if (saved.current || !lessonId) return;
    saved.current = true;
    const current = latest.current;
    recordLessonPoints(lessonId, current.points, current.bestRun);
  }, [lessonId]);
  const api = useMemo<ScoreApi>(() => ({
    points: state.points,
    run: state.run,
    bestRun: state.bestRun,
    pop,
    v2,
    award,
    awardReading,
    markSpoken,
    leaveUnscored,
    skipMic: () => award(false),
    finish,
  }), [award, awardReading, finish, leaveUnscored, markSpoken, pop, state.bestRun, state.points, state.run, v2]);
  return <ScoreContext.Provider value={api}>{children}</ScoreContext.Provider>;
}

export function ScoreHud() {
  const score = useLessonScore();
  const badge = streakBadge(score.run);
  return (
    <div className="relative flex min-w-14 items-center justify-end gap-1">
      {badge ? <span data-streak={badge} className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-[#f08a24]">x{badge}</span> : null}
      <span data-lesson-score={score.points} className="text-sm font-extrabold text-[#c98412]">{score.points}</span>
      {score.pop && score.pop.gained !== 0 ? <span key={score.pop.id} data-score-pop={score.pop.gained} className={`vocab-float pointer-events-none absolute -top-1 right-0 text-base font-extrabold ${score.pop.gained < 0 ? "text-cinnabar" : "text-[#f08a24]"}`}>{score.pop.gained > 0 ? `+${score.pop.gained}` : score.pop.gained}</span> : null}
    </div>
  );
}

export function ScoreSummary() {
  const text = useText();
  const score = useLessonScore();
  useEffect(() => {
    score.finish();
  }, [score]);
  return (
    <div data-score-summary="true">
      <p className="mt-2 text-xl font-extrabold text-[#c98412]">{text("Tổng điểm {n}", { n: score.points })}</p>
      <p className="text-sm font-extrabold text-soft">{text("Chuỗi tốt nhất {n}", { n: score.bestRun })}</p>
    </div>
  );
}
