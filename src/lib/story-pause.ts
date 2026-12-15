/**
 * Story pause/resume around sheets (word sheet, Breakdown, Analyze sentence).
 * - Opening the first sheet while the story is playing pauses it; nothing happens if it was already paused.
 * - Sheets are counted: switching from one sheet to another keeps the story paused, and it resumes only when the
 *   last sheet closes.
 * - If the learner pauses the story themselves while a sheet is open, or the app goes to the background / the
 *   screen locks while a sheet is open, closing the sheets does NOT resume playback.
 * Pure logic so it can be unit tested; the story screen supplies the three hooks.
 */
export type StoryHooks = {
  /** True while the story is auto-playing (a line is speaking, cueing, or waiting between lines). */
  isPlaying: () => boolean;
  /** Freeze playback exactly where it is (audio, video and karaoke). */
  hold: () => void;
  /** Continue from the frozen position. */
  release: () => void;
  /** The last sheet closed but the story must stay paused (learner paused, or the app went to the background). */
  abandon?: () => void;
};

export type StoryPause = ReturnType<typeof createStoryPause>;

export function createStoryPause(hooks: StoryHooks) {
  let open = 0;
  let resumeWanted = false;
  let held = false;
  return {
    sheetOpened() {
      if (open === 0) {
        resumeWanted = hooks.isPlaying();
        if (resumeWanted) {
          held = true;
          hooks.hold();
        }
      }
      open += 1;
    },
    sheetClosed() {
      if (open === 0) return;
      open -= 1;
      if (open > 0) return;
      const go = resumeWanted && held;
      const drop = held && !resumeWanted;
      resumeWanted = false;
      held = false;
      if (go) hooks.release();
      else if (drop) hooks.abandon?.();
    },
    /** The learner pressed pause (or another control that stops the story) while a sheet was open. */
    userPaused() {
      resumeWanted = false;
    },
    /** visibilitychange → hidden, pagehide, app pause: never auto-resume after coming back. */
    backgrounded() {
      if (open > 0) resumeWanted = false;
    },
    /** The story screen unmounts or the lesson changes. */
    reset() {
      open = 0;
      resumeWanted = false;
      held = false;
    },
    openCount: () => open,
    /** True while a sheet holds a story that will continue when the sheets close. */
    holding: () => open > 0 && held,
    willResume: () => open > 0 && resumeWanted && held,
  };
}

/** Where a frozen line continues: video time follows the audio time (the clip loops, so wrap it). */
export function videoTimeFor(audioSeconds: number, videoDuration: number) {
  if (!Number.isFinite(audioSeconds) || audioSeconds <= 0) return 0;
  if (!Number.isFinite(videoDuration) || videoDuration <= 0) return 0;
  return audioSeconds % videoDuration;
}
