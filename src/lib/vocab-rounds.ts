import { segmentWithExtra } from "./intro-lexicon";

/** Round planner for l3-01 and l3-02. Cards teach the word; questions use its sentences. */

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
export type SentListenStep = { id: string; kind: "sent-listen"; round: number; wordId: string; hanzi: string; pinyin: string; vi: string; th: string; options: string[] };
export type JudgeStep = { id: string; kind: "judge"; round: number; wordId: string; audio: string; audioPinyin: string; shown: string; shownPinyin: string; match: boolean; image?: string };
export type SentMatchStep = { id: string; kind: "sent-match"; round: number; items: { wordId: string; hanzi: string; pinyin: string; vi: string; th: string }[] };
export type UsageStep = { id: string; kind: "usage"; round: number; wordId: string; lines: { hanzi: string; pinyin: string; meaning: { vi: string; th: string } }[] };
export type VocabStep = LearnStep | MeaningStep | ListenStep | MatchStep | BlankStep | SentListenStep | JudgeStep | SentMatchStep | UsageStep;

export const ROUND_LESSONS = new Set([
  ...Array.from({ length: 25 }, (_, index) => `l1-${String(index).padStart(2, "0")}`),
  ...Array.from({ length: 24 }, (_, index) => `l2-${String(index + 1).padStart(2, "0")}`),
  "l3-01",
  "l3-02",
  ...Array.from({ length: 24 }, (_, index) => `l4-${String(index + 1).padStart(2, "0")}`),
  ...Array.from({ length: 24 }, (_, index) => `l5-${String(index + 1).padStart(2, "0")}`),
  ...Array.from({ length: 24 }, (_, index) => `l6-${String(index + 1).padStart(2, "0")}`),
  ...Array.from({ length: 24 }, (_, index) => `l7-${String(index + 1).padStart(2, "0")}`),
]);

/** l1, l2, l3-01, and every level 4 lesson teach one word, one sentence, then one game. */
export function usesMiniRounds(id: string) {
  return id.startsWith("l1-") || id.startsWith("l2-") || id === "l3-01" || id.startsWith("l4-");
}
const SIZE = 5;

/** Pictures that actually depict the word. Everything else is hidden. */
const RELEVANT: Record<string, string> = {
  身高: "1f4cf",
  体重: "2696",
  机场: "1f6eb",
  旅客: "1f9d1",
};

export function cardImage(word: RoundWord) {
  if (word.id.startsWith("l1-") || word.id.startsWith("l2-") || word.id.startsWith("l4-")) return word.image || undefined;
  const code = RELEVANT[word.hanzi];
  return code && word.image === code ? code : undefined;
}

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

export function exampleLines(word: RoundWord) {
  return (word.examples ?? []).filter((line) => line.hanzi.includes(word.hanzi)).slice(0, 2);
}

/** The one sentence on the learning card: the longest example that contains the word. */
export function cardLine(word: RoundWord) {
  return exampleLines(word).reduce<(NonNullable<RoundWord["examples"]>[number]) | undefined>((best, line) => (!best || line.hanzi.length > best.hanzi.length ? line : best), undefined);
}

/** Sentences for practice. Prefer every example except the one already on the card. */
export function practiceLines(word: RoundWord) {
  const card = cardLine(word);
  const rest = exampleLines(word).filter((line) => line.hanzi !== card?.hanzi);
  return rest.length ? rest : exampleLines(word);
}

/** Longest lesson word wins, so 身高 stays one word inside a sentence. */
export function segmentByWords(sentence: string, words: string[]) {
  return segmentWithExtra(sentence, words).map((part) => ({ text: part.text, tappable: /[\u3400-\u9fff]/.test(part.text) }));
}

/** A miss before the last strike is only a retry. Success after the first try does not score combo. */
export function gradeTry(tries: number, ok: boolean, strikes = 2) {
  if (ok) return { tries, pass: true, reveal: false, combo: tries === 0 };
  const next = tries + 1;
  return { tries: next, pass: false, reveal: next >= strikes, combo: false };
}

/** Four word cards get three tries. Matching, true/false, and other quizzes stay at two. */
export function choiceStrikes(kind: "listen" | "blank" | "meaning" | "judge" | "match" | "sent-listen") {
  return kind === "listen" || kind === "blank" ? 3 : 2;
}

/** Listen-then-pick cards hide pinyin until the answer sheet. */
export function listenPinyinVisible(answered: boolean) {
  return answered;
}

export function pairReveal(misses: number) {
  const next = misses + 1;
  return { misses: next, reveal: next >= 2 };
}

type PopBox = { top: number; bottom: number; left: number; right: number };

function covers(top: number, left: number, width: number, height: number, block: PopBox) {
  return top < block.bottom && top + height > block.top && left < block.right && left + width > block.left;
}

/** Keep the word card on screen: flip above the word when the bottom is crowded, and stay clear of a bottom sheet or explanation text. */
export function placePopover(input: {
  anchorTop: number;
  anchorBottom: number;
  anchorLeft: number;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  safeTop?: number;
  safeBottom?: number;
  obstacleTop?: number;
  anchorInObstacle?: boolean;
  blocked?: PopBox[];
}) {
  const gap = 8;
  const safeTop = input.safeTop ?? 8;
  const safeBottom = input.safeBottom ?? 8;
  const blocked = input.blocked ?? [];
  const limitBottom = Math.min(input.viewportHeight - safeBottom, input.obstacleTop ?? Number.POSITIVE_INFINITY);
  const maxLeft = Math.max(8, input.viewportWidth - input.width - 8);
  const left = Math.min(maxLeft, Math.max(8, input.anchorLeft));
  const anchor: PopBox = { top: input.anchorTop, bottom: input.anchorBottom, left: input.anchorLeft, right: input.anchorLeft + 24 };
  const below = input.anchorBottom + gap;
  const above = input.anchorTop - gap - input.height;
  const preferred = input.anchorInObstacle ? [(input.obstacleTop ?? input.anchorTop) - gap - input.height, above, below] : [below, above];
  const fits = (top: number) => {
    if (top < safeTop || top + input.height > limitBottom + 0.5) return false;
    if (!input.anchorInObstacle && covers(top, left, input.width, input.height, anchor)) return false;
    return !blocked.some((block) => covers(top, left, input.width, input.height, block));
  };
  for (const top of preferred) if (fits(top)) return { top, left };
  for (let top = limitBottom - input.height; top >= safeTop; top -= 4) if (fits(top)) return { top, left };
  return { top: Math.max(safeTop, limitBottom - input.height), left };
}

/** Tapping the open word again closes it. Tapping a different word replaces it. */
export function toggleWord(current: { hanzi: string; sentence: string } | null, hanzi: string, sentence: string) {
  if (current?.hanzi === hanzi && current.sentence === sentence) return null;
  return { hanzi, sentence };
}

/** l3-01 waits for the player to tap the last pair. Other lessons may still finish it. */
export function locksLastPairAutomatically(manual: boolean, matchedCount: number, total: number) {
  return !manual && total > 1 && matchedCount === total - 1;
}

/** On a four-card choice, the card and the hanzi submit. Speaker and gloss never do. */
export function listenTapSubmits(part: "card" | "hanzi" | "speaker" | "gloss") {
  return part === "card" || part === "hanzi";
}

export type ChoicePhase = "answering" | "locked" | "sheet";

/** Dịch opens the word card and the speaker plays, including on a locked card and over the answer sheet. */
export function choiceControl(part: "card" | "hanzi" | "speaker" | "gloss", phase: ChoicePhase): "submit" | "speak" | "popover" | "ignore" {
  if (part === "speaker") return "speak";
  if (part === "gloss") return "popover";
  if (phase !== "answering" || !listenTapSubmits(part)) return "ignore";
  return "submit";
}

/** The dark word bubble closes as soon as Phân tích opens. */
export function bubbleVisible(explainOpen: boolean) {
  return !explainOpen;
}

export type ChoiceFace = { hanzi: string; pinyin: string; vi: string; th: string };

/** After the answer sheet opens, every choice shows pinyin and Vietnamese together. */
export function revealedChoiceFaces(options: { hanzi: string; pinyin: string; meaning: { vi: string; th: string } }[], revealed: boolean): ChoiceFace[] {
  if (!revealed) return [];
  return options.map((item) => ({ hanzi: item.hanzi, pinyin: item.pinyin, vi: item.meaning.vi, th: item.meaning.th }));
}

/** Two compact rows of four choices stay above the answer sheet on a phone. */
export function fourChoicesClearSheet(viewportHeight: number, contentBeforeGrid: number, sheetHeight = 220, cardHeight = 84, gap = 6) {
  const grid = 2 * cardHeight + gap;
  return contentBeforeGrid + grid <= viewportHeight - sheetHeight;
}

/** Same-column tap: switch to the new cell, tap the current cell to clear it, ignore a locked cell. */
export function columnPick(selected: string | null, id: string, locked: readonly string[]) {
  if (locked.includes(id)) return selected;
  return selected === id ? null : id;
}

export function blankParts(sentence: string, target: string, value: string | null) {
  const at = target ? sentence.indexOf(target) : -1;
  if (at < 0) return { before: sentence, token: value ?? "____", after: "" };
  return { before: sentence.slice(0, at), token: value ?? "____", after: sentence.slice(at + target.length) };
}

function meaning(word: RoundWord, words: RoundWord[], id: string, round: number): MeaningStep {
  const pool = others(words, word.id).filter((item) => item.meaning.vi !== word.meaning.vi);
  const options = shuffle([word.meaning.vi, ...shuffle(pool, id).slice(0, 2).map((item) => item.meaning.vi)], id);
  return { id, kind: "meaning", round, wordId: word.id, options };
}

function listen(word: RoundWord, words: RoundWord[], id: string, round: number, pictures?: boolean): ListenStep {
  const pool = shuffle(others(words, word.id), id);
  const distractors = pictures ? [...pool.filter((item) => cardImage(item)), ...pool.filter((item) => !cardImage(item))].slice(0, 3) : pool.slice(0, 3);
  const optionIds = shuffle([word, ...distractors], pictures ? `${id}-order` : id).map((item) => item.id);
  const chosen = words.filter((item) => optionIds.includes(item.id));
  return { id, kind: "listen", round, wordId: word.id, optionIds, pictures: pictures ?? (chosen.length > 0 && chosen.every((item) => Boolean(cardImage(item)))) };
}

/** A chip is a second answer when it already occurs in the sentence or rebuilds another example. */
export function blankDistractorOk(sentence: string, answer: string, chip: string, known: readonly string[] = []) {
  if (!chip || chip === answer || sentence.includes(chip) || chip.includes(answer) || answer.includes(chip)) return false;
  const filled = blankParts(sentence, answer, chip);
  return !known.includes(filled.before + filled.token + filled.after);
}

function blank(word: RoundWord, line: NonNullable<RoundWord["examples"]>[number], words: RoundWord[], id: string, round: number, strict = false): BlankStep {
  const known = words.flatMap((item) => (item.examples ?? []).map((example) => example.hanzi));
  const distractors: string[] = [];
  for (const item of shuffle(others(words, word.id), id)) {
    if (distractors.includes(item.hanzi)) continue;
    if (strict && !blankDistractorOk(line.hanzi, word.hanzi, item.hanzi, known)) continue;
    if (!item.hanzi || item.hanzi === word.hanzi) continue;
    distractors.push(item.hanzi);
    if (distractors.length === 3) break;
  }
  const chips = shuffle([word.hanzi, ...distractors], `${id}-chips`);
  if (!chips.includes(word.hanzi)) chips.unshift(word.hanzi);
  return { id, kind: "blank", round, wordId: word.id, hanzi: line.hanzi, pinyin: line.pinyin, vi: line.meaning.vi, th: line.meaning.th, chips: [...new Set(chips)] };
}

function sentListen(word: RoundWord, line: NonNullable<RoundWord["examples"]>[number], words: RoundWord[], id: string, round: number): SentListenStep {
  const pool = words.flatMap((item) => exampleLines(item)).filter((item) => item.meaning.vi !== line.meaning.vi);
  const options = shuffle([line.meaning.vi, ...shuffle(pool, id).slice(0, 2).map((item) => item.meaning.vi)], id);
  return { id, kind: "sent-listen", round, wordId: word.id, hanzi: line.hanzi, pinyin: line.pinyin, vi: line.meaning.vi, th: line.meaning.th, options };
}

function judge(word: RoundWord, line: NonNullable<RoundWord["examples"]>[number], words: RoundWord[], id: string, round: number, match: boolean): JudgeStep {
  const foil = shuffle(words.flatMap((item) => exampleLines(item).map((example) => ({ item, example }))), id).find((entry) => entry.example.hanzi !== line.hanzi);
  const shown = match || !foil ? line : foil.example;
  return {
    id,
    kind: "judge",
    round,
    wordId: word.id,
    audio: line.hanzi,
    audioPinyin: line.pinyin,
    shown: shown.hanzi,
    shownPinyin: shown.pinyin,
    match: shown.hanzi === line.hanzi,
  };
}

function pictureJudge(word: RoundWord, words: RoundWord[], id: string, round: number): JudgeStep {
  const wantMatch = hash(id) % 2 === 0;
  const foil = shuffle(others(words, word.id), id)[0];
  const audioWord = wantMatch || !foil ? word : foil;
  return {
    id,
    kind: "judge",
    round,
    wordId: word.id,
    audio: audioWord.hanzi,
    audioPinyin: audioWord.pinyin,
    shown: word.hanzi,
    shownPinyin: word.pinyin,
    match: audioWord.id === word.id,
    image: cardImage(word),
  };
}

function usageQuiz(word: RoundWord, words: RoundWord[], round: number, style: "meaning" | "blank" | "sent-listen" | "listen" | "judge", salt: number, id: string): VocabStep {
  const lines = exampleLines(word);
  const line = lines[salt % Math.max(1, lines.length)] ?? lines[0];
  if (style === "listen" && cardImage(word)) return listen(word, words, id, round, true);
  if (style === "judge" && cardImage(word)) return pictureJudge(word, words, id, round);
  if (style === "blank" && line) return blank(word, line, words, id, round, true);
  if (style === "sent-listen" && line) return sentListen(word, line, words, id, round);
  return meaning(word, words, id, round);
}

function unitStyle(word: RoundWord, index: number, roundIndex: number): "meaning" | "blank" | "sent-listen" | "listen" | "judge" {
  if (cardImage(word)) return (index + roundIndex) % 2 === 0 ? "judge" : "listen";
  const plain = ["meaning", "blank", "sent-listen"] as const;
  return plain[(index + roundIndex) % plain.length];
}

function oneUsageLine(word: RoundWord) {
  const line = exampleLines(word)[0] ?? word.examples?.[0];
  if (line && line.hanzi.includes(word.hanzi)) return { hanzi: line.hanzi, pinyin: line.pinyin, meaning: line.meaning };
  return { hanzi: `${word.hanzi}。`, pinyin: `${word.pinyin}。`, meaning: word.meaning };
}

/**
 * Levels 5–7 keep their stored words and lesson sentences.
 * The first word is a speaking card, then those sentences are Câu vận dụng, then the other words, then one matching board.
 */
export function planLaterLevels(
  words: RoundWord[],
  sentences: { hanzi: string; pinyin: string; meaning: { vi: string; th: string } }[],
): VocabStep[] {
  const steps: VocabStep[] = [];
  const [first, ...rest] = words;
  if (first) steps.push({ id: `learn-${first.id}`, kind: "learn", round: 1, wordId: first.id });
  if (first && sentences.length) {
    steps.push({
      id: `usage-${first.id}`,
      kind: "usage",
      round: 1,
      wordId: first.id,
      lines: sentences.map((line) => ({ hanzi: line.hanzi, pinyin: line.pinyin, meaning: line.meaning })),
    });
  }
  for (const word of rest) steps.push({ id: `learn-${word.id}`, kind: "learn", round: 1, wordId: word.id });
  if (words.length >= 2) {
    steps.push({ id: "match-release", kind: "match", round: 1, wordIds: words.slice(0, Math.min(4, words.length)).map((word) => word.id) });
  }
  return steps;
}

/** l3-01: each word is a card, then its sentences, then one game. A short summary closes the round. */
export function planUsageRounds(words: RoundWord[]): VocabStep[] {
  const steps: VocabStep[] = [];
  const seen: RoundWord[] = [];
  chunkWords(words).forEach((chunk, roundIndex) => {
    const round = roundIndex + 1;
    chunk.forEach((word, index) => {
      steps.push({ id: `learn-${word.id}`, kind: "learn", round, wordId: word.id });
      steps.push({
        id: `usage-${round}-${word.id}`,
        kind: "usage",
        round,
        wordId: word.id,
        lines: [oneUsageLine(word)],
      });
      steps.push(usageQuiz(word, words, round, unitStyle(word, index, roundIndex), index, `q-${round}-${word.id}`));
    });
    const summary: VocabStep[] = [];
    if (chunk.length >= 3) summary.push({ id: `match-${round}`, kind: "match", round, wordIds: chunk.slice(-3).map((word) => word.id) });
    if (roundIndex > 0 && seen.length) {
      const review = seen[(roundIndex * 2) % seen.length];
      summary.push(usageQuiz(review, words, round, cardImage(review) ? "judge" : "blank", 1, `rev-${round}-${review.id}`));
    }
    // v37: round 1 no longer ends with a summary "Chọn từ điền vào chỗ trống" (sum-...): the
    // "Ôn các từ còn yếu" review right after it opens with the same fill-in for the same word.
    const last = steps.at(-1);
    if (last && summary[0] && last.kind === summary[0].kind && summary[1] && summary[1].kind !== last.kind) {
      [summary[0], summary[1]] = [summary[1], summary[0]];
    }
    steps.push(...summary);
    seen.push(...chunk);
  });
  return steps;
}

export function chunkWords<T>(words: T[], size = SIZE) {
  const chunks: T[][] = [];
  for (let index = 0; index < words.length; index += size) chunks.push(words.slice(index, index + size));
  return chunks;
}

function sentenceQuiz(word: RoundWord, line: NonNullable<RoundWord["examples"]>[number], words: RoundWord[], id: string, round: number, style: "blank" | "sent-listen" | "judge"): VocabStep {
  if (style === "blank") return blank(word, line, words, id, round);
  if (style === "sent-listen") return sentListen(word, line, words, id, round);
  return judge(word, line, words, id, round, hash(id) % 2 === 0);
}

/** Five learn cards, then about ten mixed questions. At most one word-level quiz per word. */
export function planVocabRounds(words: RoundWord[]): VocabStep[] {
  const steps: VocabStep[] = [];
  const seen: RoundWord[] = [];
  const styles = ["blank", "sent-listen", "judge"] as const;
  chunkWords(words).forEach((chunk, roundIndex) => {
    const round = roundIndex + 1;
    for (const word of chunk) steps.push({ id: `learn-${word.id}`, kind: "learn", round, wordId: word.id });
    const quizzes: VocabStep[] = [];
    chunk.forEach((word, index) => {
      const pool = practiceLines(word);
      if (index === 0) quizzes.push(meaning(word, words, `m-${round}-${word.id}`, round));
      else if (index === 1) quizzes.push(listen(word, words, `l-${round}-${word.id}`, round));
      const count = index < 2 ? 2 : 1;
      for (let lineIndex = 0; lineIndex < count; lineIndex += 1) {
        const line = pool[lineIndex % Math.max(1, pool.length)];
        if (!line) continue;
        const style = styles[(index + lineIndex) % styles.length];
        quizzes.push(sentenceQuiz(word, line, words, `s-${round}-${word.id}-${lineIndex}`, round, style));
      }
    });
    if (chunk.length >= 5) {
      const trio = chunk.slice(2, 5);
      quizzes.push({
        id: `sent-match-${round}`,
        kind: "sent-match",
        round,
        items: trio.map((word) => {
          const line = practiceLines(word)[0];
          return { wordId: word.id, hanzi: line?.hanzi ?? word.hanzi, pinyin: line?.pinyin ?? word.pinyin, vi: line?.meaning.vi ?? word.meaning.vi, th: line?.meaning.th ?? word.meaning.th };
        }),
      });
    }
    if (roundIndex > 0 && seen.length) {
      const review = seen[(roundIndex * 2) % seen.length];
      const line = practiceLines(review)[0];
      if (line) quizzes.splice(4, 0, sentenceQuiz(review, line, words, `rev-${round}-${review.id}`, round, "judge"));
    }
    for (let index = 1; index < quizzes.length; index += 1) {
      if (quizzes[index].kind === quizzes[index - 1].kind) {
        const swap = quizzes.findIndex((item, at) => at > index && item.kind !== quizzes[index].kind && item.kind !== quizzes[index - 1].kind);
        if (swap > index) [quizzes[index], quizzes[swap]] = [quizzes[swap], quizzes[index]];
      }
    }
    steps.push(...quizzes);
    seen.push(...chunk);
  });
  return steps;
}

export function reviewSteps(words: RoundWord[], misses: Record<string, number>, strict = false, previous?: VocabStep): VocabStep[] {
  const ranked = [...words].sort((a, b) => (misses[b.id] ?? 0) - (misses[a.id] ?? 0) || words.indexOf(a) - words.indexOf(b));
  const weak = (Object.values(misses).some((count) => count > 0) ? ranked.filter((word) => (misses[word.id] ?? 0) > 0) : ranked.slice(-4)).slice(0, 4);
  const round = chunkWords(words).length + 1;
  const styles = ["blank", "sent-listen", "judge", "meaning"] as const;
  return weak.map((word, index) => {
    const line = practiceLines(word)[0];
    const style = styles[index % styles.length];
    if (!line || style === "meaning") return meaning(word, words, `review-${word.id}`, round);
    if (strict && style === "blank") return blank(word, line, words, `review-${word.id}`, round, true);
    return sentenceQuiz(word, line, words, `review-${word.id}`, round, style);
  }).map((step, index) => {
    // v37: the first review question never repeats the fill-in that came right before it.
    if (index !== 0 || !previous || previous.kind !== "blank" || step.kind !== "blank") return step;
    if (previous.wordId !== step.wordId || previous.hanzi !== step.hanzi) return step;
    const word = words.find((item) => item.id === step.wordId);
    if (!word) return step;
    const other = practiceLines(word).find((line) => line.hanzi !== step.hanzi) ?? exampleLines(word).find((line) => line.hanzi !== step.hanzi);
    if (other) return blank(word, other, words, step.id, step.round, strict);
    return meaning(word, words, step.id, step.round);
  });
}

const RETRY = ["meaning", "listen", "blank", "sent-listen", "judge"] as const;

export function retryQuiz(word: RoundWord, words: RoundWord[], failed: string, salt: number, strict = false): VocabStep {
  const start = Math.max(0, RETRY.indexOf(failed as (typeof RETRY)[number]));
  const kind = RETRY[(start + 1 + (salt % 3)) % RETRY.length];
  const round = chunkWords(words).length + 1;
  const line = practiceLines(word)[0];
  if (strict && kind === "blank" && line) return blank(word, line, words, `retry-${word.id}-${salt}`, round, true);
  if ((kind === "blank" || kind === "sent-listen" || kind === "judge") && line) {
    return sentenceQuiz(word, line, words, `retry-${word.id}-${salt}`, round, kind);
  }
  if (kind === "listen") return listen(word, words, `retry-${word.id}-${salt}`, round);
  return meaning(word, words, `retry-${word.id}-${salt}`, round);
}

export function stepWordIds(step: VocabStep) {
  if (step.kind === "match") return step.wordIds;
  if (step.kind === "sent-match") return step.items.map((item) => item.wordId);
  return [step.wordId];
}

export function roundTotals(words: RoundWord[]) {
  return { groups: chunkWords(words).length, review: 1, size: SIZE };
}

export function questionsInRound(steps: VocabStep[], round: number) {
  return steps.filter((step) => step.round === round && step.kind !== "learn");
}
