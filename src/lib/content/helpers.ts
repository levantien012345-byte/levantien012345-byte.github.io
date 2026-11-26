import type { DialogueSpeaker, Topic, WordInput } from "../types";

export function rows(
  items: Array<[string, string, string, string, string, string]>,
): WordInput[] {
  return items.map(([hanzi, pinyin, meaning, exampleHanzi, examplePinyin, exampleMeaning]) => ({
    hanzi,
    pinyin,
    meaning,
    example: {
      hanzi: exampleHanzi,
      pinyin: examplePinyin,
      meaning: exampleMeaning,
    },
  }));
}

export function makeTopic(input: {
  slug: string;
  title: string;
  blurb: string;
  group: Topic["group"];
  free: boolean;
  accent: string;
  words: WordInput[];
  scene: string;
  dialogueTitle: string;
  lines: Array<[DialogueSpeaker, string, string, string]>;
}): Topic {
  return {
    slug: input.slug,
    title: input.title,
    blurb: input.blurb,
    group: input.group,
    free: input.free,
    accent: input.accent,
    words: input.words.map((word, index) => ({
      ...word,
      id: `${input.slug}-w${index + 1}`,
    })),
    dialogue: {
      slug: input.slug,
      title: input.dialogueTitle,
      scene: input.scene,
      lines: input.lines.map(([speaker, hanzi, pinyin, meaning], index) => ({
        id: `${input.slug}-l${index + 1}`,
        speaker,
        hanzi,
        pinyin,
        meaning,
      })),
    },
  };
}
