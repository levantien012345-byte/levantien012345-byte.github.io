import { listenOnce, recognitionSupported } from "./speech";
import { isHan } from "./learn";

export type CharMark = "good" | "bad" | "unknown";

export type ScoreResult = {
  score: number;
  marks: CharMark[];
  transcript: string;
  engine: "webkit" | "cloud" | "none";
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
    const data = (await response.json()) as Partial<ScoreResult>;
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
