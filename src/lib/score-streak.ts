/** Points for a correct answer or a reading above 65. The multiplier caps at x5. */

export const STREAK_CAP = 5;
export const MIC_POINT_MIN = 66;

export type StreakState = {
  points: number;
  run: number;
  bestRun: number;
};

export const emptyStreak = (): StreakState => ({ points: 0, run: 0, bestRun: 0 });

/** A reading scores a point only when it is strictly above 65. */
export function readingCounts(score: number) {
  return score >= MIC_POINT_MIN;
}

/** The live badge. A run of 1 is x1 and stays hidden; 6 or more stays x5. */
export function streakBadge(run: number) {
  if (run < 2) return null;
  return Math.min(STREAK_CAP, run);
}

export function applyAnswer(state: StreakState, correct: boolean) {
  if (!correct) return { state: { ...state, run: 0 }, gained: 0 };
  const run = state.run + 1;
  const gained = Math.min(STREAK_CAP, run);
  return {
    gained,
    state: {
      points: state.points + gained,
      run,
      bestRun: Math.max(state.bestRun, run),
    },
  };
}

/** correct, correct, correct, wrong, correct → 1+2+3+0+1. */
export function applySequence(flags: boolean[]) {
  return flags.reduce((state, correct) => applyAnswer(state, correct).state, emptyStreak());
}

/** A choice scores only on the first pick. A later correct pick does not move the streak. */
export function scoreFirstTry(state: StreakState, correct: boolean, firstTry: boolean) {
  if (!firstTry) return { state, gained: 0 };
  return applyAnswer(state, correct);
}

/** Leaving a speaking item with no scored attempt. The total never drops below 0. */
export function applySkipPenalty(state: StreakState) {
  const lost = state.points > 0 ? 1 : 0;
  return {
    lost,
    state: {
      points: state.points - lost,
      run: 0,
      bestRun: state.bestRun,
    },
  };
}

/**
 * One usage sentence. The first read above 65 earns. Later reads, pass or not,
 * leave the streak where that pass put it. Before the pass, 65 or below resets it.
 */
export function scoreUsageRead(state: StreakState, score: number, passed: boolean) {
  if (passed) return { state, gained: 0, passed: true };
  const counts = readingCounts(score);
  const next = applyAnswer(state, counts);
  return { state: next.state, gained: next.gained, passed: counts };
}

/** A matching screen earns one step only when every pair was right. Any miss resets once. */
export function scoreMatchBoard(state: StreakState, mistakes: number) {
  if (mistakes > 0) return { ...applyAnswer(state, false), perfect: false };
  const next = applyAnswer(state, true);
  return { ...next, perfect: true };
}

/** An item is penalized once. A scored attempt, or an earlier penalty, blocks another. */
export function claimSkip(spoken: ReadonlySet<string>, penalized: ReadonlySet<string>, itemId: string): { penalize: boolean; penalized: Set<string> } {
  if (!itemId || spoken.has(itemId) || penalized.has(itemId)) return { penalize: false, penalized: new Set(penalized) };
  const next = new Set(penalized);
  next.add(itemId);
  return { penalize: true, penalized: next };
}
