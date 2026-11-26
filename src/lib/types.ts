export type Example = {
  hanzi: string;
  pinyin: string;
  meaning: string;
};

export type Word = {
  id: string;
  hanzi: string;
  pinyin: string;
  meaning: string;
  example: Example;
};

export type DialogueSpeaker = "partner" | "learner";

export type DialogueLine = {
  id: string;
  speaker: DialogueSpeaker;
  hanzi: string;
  pinyin: string;
  meaning: string;
};

export type Dialogue = {
  slug: string;
  title: string;
  scene: string;
  lines: DialogueLine[];
};

export type TopicGroup = "daily" | "work";

export type Topic = {
  slug: string;
  title: string;
  blurb: string;
  group: TopicGroup;
  /** Daily topics are free. In workplace lessons, only the first two are free. */
  free: boolean;
  accent: string;
  words: Word[];
  dialogue: Dialogue;
};

export type WordInput = Omit<Word, "id">;
