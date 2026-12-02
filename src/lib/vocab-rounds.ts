/** Round planner for the level-3 vocabulary flow. Pure data, no UI. */

export type RoundWord = {
  id: string;
  hanzi: string;
  pinyin: string;
  pos: string;
  image?: string;
  meaning: { vi: string; th: string };
  examples?: { hanzi: string; pinyin: string; meaning: { vi: string; th: string } }[];
};

export type LearnStep = { id: string; kind: "learn"; round: number; wordId: string };
export type MeaningStep = { id: string; kind: "meaning"; round: number; wordId: string; options: string[] };
export type ListenStep = { id: string; kind: "listen"; round: number; wordId: string; optionIds: string[]; pictures: boolean };
export type MatchStep = { id: string; kind: "match"; round: number; wordIds: string[] };
export type BlankStep = { id: string; kind: "blank"; round: number; wordId: string; hanzi: string; pinyin: string; vi: string; th: string; chips: string[] };
export type JudgeStep = { id: string; kind: "judge"; round: number; audioId: string; shownId: string; match: boolean };
export type VocabStep = LearnStep | MeaningStep | ListenStep | MatchStep | BlankStep | JudgeStep;

export const ROUND_LESSONS = new Set(["l3-01", "l3-02"]);
const SIZE = 5;

function hash(seed: string) {
  let value = 0;
  for (const char of seed) value = (value * 33 + char.charCodeAt(0)) >>> 0;
  return value;
}

function shuffle<T>(list: T[], seed: string) {
  const copy = [...list];
  let value = hash(seed);
  for (let index = copy.length - 1; index > 0; index -= 1) {
    value = (value * 1664525 + 1013904223) >>> 0;
    const swap = value % (index + 1);
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function others(words: RoundWord[], id: string) {
  return words.filter((word) => word.id !== id);
}

function meaning(word: RoundWord, words: RoundWord[], id: string, round: number): MeaningStep {
  const pool = others(words, word.id).filter((item) => item.meaning.vi !== word.meaning.vi);
  const options = shuffle([word.meaning.vi, ...shuffle(pool, id).slice(0, 2).map((item) => item.meaning.vi)], id);
  return { id, kind: "meaning", round, wordId: word.id, options };
}

function listen(word: RoundWord, words: RoundWord[], id: string, round: number): ListenStep {
  const optionIds = shuffle([word, ...shuffle(others(words, word.id), id).slice(0, 3)], id).map((item) => item.id);
  const chosen = words.filter((item) => optionIds.includes(item.id));
  return { id, kind: "listen", round, wordId: word.id, optionIds, pictures: chosen.length > 0 && chosen.every((item) => Boolean(item.image)) };
}

function blank(word: RoundWord, words: RoundWord[], id: string, round: number): BlankStep | MeaningStep {
  const line = word.examples?.[0];
  if (!line || !line.hanzi.includes(word.hanzi)) return meaning(word, words, id, round);
  const chips = shuffle([word.hanzi, ...shuffle(others(words, word.id), id).slice(0, 3).map((item) => item.hanzi)], id);
  return { id, kind: "blank", round, wordId: word.id, hanzi: line.hanzi, pinyin: line.pinyin, vi: line.meaning.vi, th: line.meaning.th, chips };
}

function judge(audio: RoundWord, words: RoundWord[], id: string, round: number, match: boolean): JudgeStep {
  const foil = shuffle(others(words, audio.id), id)[0] ?? audio;
  return { id, kind: "judge", round, audioId: audio.id, shownId: match ? audio.id : foil.id, match: match || foil.id === audio.id };
}

function quizFor(word: RoundWord, words: RoundWord[], kind: "meaning" | "listen" | "blank" | "judge", id: string, round: number): VocabStep {
  if (kind === "meaning") return meaning(word, words, id, round);
  if (kind === "listen") return listen(word, words, id, round);
  if (kind === "blank") return blank(word, words, id, round);
  return judge(audioWord(word), words, id, round, hash(id) % 2 === 0);
}

function audioWord(word: RoundWord) {
  return word;
}

export function chunkWords<T>(words: T[], size = SIZE) {
  const chunks: T[][] = [];
  for (let index = 0; index < words.length; index += size) chunks.push(words.slice(index, index + size));
  return chunks;
}

/** Learn cards, then a mixed quiz, for every group of five words. */
export function planVocabRounds(words: RoundWord[]): VocabStep[] {
  const steps: VocabStep[] = [];
  const seen: RoundWord[] = [];
  chunkWords(words).forEach((chunk, roundIndex) => {
    const round = roundIndex + 1;
    for (const word of chunk) steps.push({ id: `learn-${word.id}`, kind: "learn", round, wordId: word.id });
    const [first, second, third, fourth, fifth] = chunk;
    if (first) steps.push(meaning(first, words, `m-${round}-${first.id}`, round));
    if (second) steps.push(listen(second, words, `l-${round}-${second.id}`, round));
    const matched = [third, fourth, fifth].filter((word): word is RoundWord => Boolean(word));
    if (matched.length === 3) {
      steps.push({ id: `match-${round}`, kind: "match", round, wordIds: matched.map((word) => word.id) });
    } else {
      for (const word of matched) steps.push(meaning(word, words, `m2-${round}-${word.id}`, round));
    }
    if (first) steps.push(blank(first, words, `b-${round}-${first.id}`, round));
    const review = roundIndex > 0 ? seen[(roundIndex * 2) % seen.length] : second ?? first;
    if (review) steps.push(judge(review, words, `j-${round}-${review.id}`, round, hash(`j-${round}`) % 2 === 0));
    if (roundIndex > 0 && seen.length > 1) {
      const extra = seen[(roundIndex * 3 + 1) % seen.length];
      if (extra && extra.id !== review?.id) steps.push(listen(extra, words, `rev-${round}-${extra.id}`, round));
    }
    seen.push(...chunk);
  });
  return steps;
}

export function reviewSteps(words: RoundWord[], misses: Record<string, number>): VocabStep[] {
  const ranked = [...words].sort((a, b) => (misses[b.id] ?? 0) - (misses[a.id] ?? 0) || words.indexOf(a) - words.indexOf(b));
  const weak = (Object.values(misses).some((count) => count > 0) ? ranked.filter((word) => (misses[word.id] ?? 0) > 0) : ranked.slice(-4)).slice(0, 4);
  const round = chunkWords(words).length + 1;
  const kinds = ["meaning", "listen", "blank", "judge"] as const;
  return weak.map((word, index) => quizFor(word, words, kinds[index % kinds.length], `review-${word.id}`, round));
}

const RETRY = ["meaning", "listen", "blank", "judge"] as const;

export function retryQuiz(word: RoundWord, words: RoundWord[], failed: string, salt: number): VocabStep {
  const start = Math.max(0, RETRY.indexOf(failed as (typeof RETRY)[number]));
  const kind = RETRY[(start + 1 + salt) % RETRY.length];
  const round = chunkWords(words).length + 1;
  return quizFor(word, words, kind, `retry-${word.id}-${salt}`, round);
}

export function stepWordIds(step: VocabStep) {
  if (step.kind === "match") return step.wordIds;
  if (step.kind === "judge") return [step.audioId];
  return [step.wordId];
}

export function roundTotals(words: RoundWord[]) {
  return { groups: chunkWords(words).length, review: 1, size: SIZE };
}
