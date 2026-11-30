import { listenOnce, recognitionSupported } from "./speech";
import { isHan } from "./learn";

export type CharMark = "good" | "bad" | "unknown";

/** One character, in the shape Azure Pronunciation Assessment uses for Words. */
export type AzureWordScore = {
  Word: string;
  AccuracyScore: number;
  ErrorType: "None" | "Mispronunciation" | "Omission" | "Insertion";
};

/** Subset of the Azure speech pronunciation assessment JSON. */
export type AzurePronunciationAssessment = {
  RecognitionStatus: "Success";
  DisplayText: string;
  NBest: [
    {
      Lexical: string;
      AccuracyScore: number;
      FluencyScore: number;
      CompletenessScore: number;
      PronScore: number;
      Words: AzureWordScore[];
    },
  ];
};

export type ScoreResult = {
  score: number;
  marks: CharMark[];
  transcript: string;
  engine: "webkit" | "cloud" | "mock";
  assessment?: AzurePronunciationAssessment;
};

export interface PronunciationScorer {
  readonly id: string;
  available(): boolean;
  /** Score a spoken attempt. Cloud scorers also need the recorded blob. */
  score(target: string, audio?: Blob): Promise<ScoreResult>;
}

const hanChars = (text: string) => [...text].filter((char) => isHan(char));

export function marksFromTranscript(target: string, transcript: string): CharMark[] {
  const expected = hanChars(target);
  const heard = hanChars(transcript);
  let cursor = 0;
  return expected.map((char) => {
    const found = heard.indexOf(char, cursor);
    if (found === -1) return "bad";
    cursor = found + 1;
    return "good";
  });
}

export function scoreFromMarks(marks: CharMark[]) {
  if (!marks.length) return 0;
  const good = marks.filter((mark) => mark === "good").length;
  return Math.round((good / marks.length) * 100);
}

export function marksFromAssessment(assessment: AzurePronunciationAssessment): CharMark[] {
  return assessment.NBest[0].Words.map((word) => (word.ErrorType === "None" && word.AccuracyScore >= 70 ? "good" : "bad"));
}

/** Build an Azure-shaped result. `wrongAt` lists character indexes that should be red. */
export function mockAssessment(target: string, wrongAt: number[] = []): AzurePronunciationAssessment {
  const chars = hanChars(target);
  const words: AzureWordScore[] = chars.map((char, index) => {
    const wrong = wrongAt.includes(index);
    return { Word: char, AccuracyScore: wrong ? 28 : 92, ErrorType: wrong ? "Mispronunciation" : "None" };
  });
  const accuracy = words.length ? Math.round(words.reduce((sum, word) => sum + word.AccuracyScore, 0) / words.length) : 0;
  return {
    RecognitionStatus: "Success",
    DisplayText: chars.join(""),
    NBest: [{
      Lexical: chars.join(""),
      AccuracyScore: accuracy,
      FluencyScore: 80,
      CompletenessScore: words.length ? 100 : 0,
      PronScore: accuracy,
      Words: words,
    }],
  };
}

export function resultFromAssessment(assessment: AzurePronunciationAssessment, engine: ScoreResult["engine"]): ScoreResult {
  const marks = marksFromAssessment(assessment);
  return {
    score: assessment.NBest[0].PronScore,
    marks,
    transcript: assessment.DisplayText,
    engine,
    assessment,
  };
}

const INTRO_MOCK_CYCLE = [28, 36, 22, 84, 92];
let introMockTurn = 0;

/** Cycles through failing and passing scores so an intro reading can be tested both ways. */
export function takeIntroMockScore() {
  if (typeof window !== "undefined") {
    const forced = (window as Window & { __introMockScore?: number }).__introMockScore;
    if (typeof forced === "number") return forced;
  }
  const score = INTRO_MOCK_CYCLE[introMockTurn % INTRO_MOCK_CYCLE.length];
  introMockTurn += 1;
  return score;
}

/** Mock result whose headline score is the given number. A fail marks every character. */
export function mockResultForScore(target: string, score: number): ScoreResult {
  const chars = hanChars(target);
  const assessment = mockAssessment(target, score < 40 ? chars.map((_, index) => index) : []);
  assessment.NBest[0].AccuracyScore = score;
  assessment.NBest[0].PronScore = score;
  return resultFromAssessment(assessment, "mock");
}

/**
 * Mock percentile for the intro line "better than X% of other players".
 * Not a real leaderboard: a score of 90 starts near 30 and 100 reaches the mid-90s.
 */
export function mockPercentile(score: number) {
  const start = 30 + Math.round(((Math.min(100, Math.max(90, score)) - 90) / 10) * 45);
  const jitter = Math.floor(Math.random() * 16);
  return Math.min(95, Math.max(30, start + jitter));
}

/** Tester switch: which characters the mock marks wrong. */
export function mockWrongIndexes(target: string, mode: "alternate" | "second" | "none") {
  const total = hanChars(target).length;
  if (mode === "none") return [];
  if (mode === "second") return total > 1 ? [1] : [0];
  return Array.from({ length: total }, (_, index) => index).filter((index) => index % 2 === 1);
}

class WebSpeechScorer implements PronunciationScorer {
  readonly id = "webkit";
  available() {
    return recognitionSupported();
  }
  async score(target: string): Promise<ScoreResult> {
    const transcript = await listenOnce();
    const marks = marksFromTranscript(target, transcript);
    return { score: scoreFromMarks(marks), marks, transcript, engine: "webkit" };
  }
}

/**
 * Cloud pronunciation assessment. Set NEXT_PUBLIC_PRONUNCIATION_URL to a service
 * that accepts POST { target, audioBase64 } and returns { transcript, score, marks }.
 * Recommended: Azure Pronunciation Assessment, language zh-CN.
 * Needs AZURE_SPEECH_KEY and AZURE_SPEECH_REGION on that server — never in the browser.
 */
class CloudScorer implements PronunciationScorer {
  readonly id = "cloud";
  constructor(private readonly endpoint: string) {}
  available() {
    return Boolean(this.endpoint);
  }
  async score(target: string, audio?: Blob): Promise<ScoreResult> {
    const audioBase64 = audio ? await blobToBase64(audio) : "";
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target, audioBase64, language: "zh-CN" }),
    });
    if (!response.ok) throw new Error("cloud-score");
    const data = (await response.json()) as Partial<ScoreResult> & Partial<AzurePronunciationAssessment>;
    if (data.NBest?.[0]?.Words?.length) {
      return resultFromAssessment(data as AzurePronunciationAssessment, "cloud");
    }
    const marks = data.marks ?? marksFromTranscript(target, data.transcript ?? "");
    return {
      score: typeof data.score === "number" ? data.score : scoreFromMarks(marks),
      marks,
      transcript: data.transcript ?? "",
      engine: "cloud",
    };
  }
}

function blobToBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function createPronunciationScorer(): PronunciationScorer {
  const endpoint = process.env.NEXT_PUBLIC_PRONUNCIATION_URL ?? "";
  if (endpoint) return new CloudScorer(endpoint);
  return new WebSpeechScorer();
}
