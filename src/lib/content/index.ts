import { READY_CHARS } from "@/data/ready-chars";
import { isHan, type Progress } from "../learn";
import { XU_UNLOCK } from "../unlock";
import { isReviewUnlocked } from "../review-unlock";
import { dailyTopics } from "./daily";
import { workTopics } from "./work";
import type { Topic } from "../types";

export { dailyTopics } from "./daily";
export { workTopics } from "./work";

export const allTopics: Topic[] = [...dailyTopics, ...workTopics];

export function getTopic(slug: string) {
  return allTopics.find((topic) => topic.slug === slug) ?? null;
}

export type PracticeChar = {
  char: string;
  code: string;
  pinyin: string;
  meaning: string;
  sample: string;
  topicSlug: string;
  topicTitle: string;
  group: Topic["group"];
  unlockedByFree: boolean;
};

export function practiceCharacters(): PracticeChar[] {
  const ready = new Set(READY_CHARS);
  const filter = ready.size > 0;
  const map = new Map<string, PracticeChar>();

  for (const topic of allTopics) {
    for (const word of topic.words) {
      const chars = [...word.hanzi].filter(isHan);
      const syllables = word.pinyin.split(/\s+/);
      chars.forEach((char, index) => {
        if (filter && !ready.has(char)) return;
        const unlockedByFree = topic.free || topic.group === "daily";
        const existing = map.get(char);
        if (!existing) {
          map.set(char, {
            char,
            code: char.codePointAt(0)!.toString(16),
            pinyin: syllables.length === chars.length ? syllables[index] : word.pinyin,
            meaning: word.meaning,
            sample: word.hanzi,
            topicSlug: topic.slug,
            topicTitle: topic.title,
            group: topic.group,
            unlockedByFree,
          });
          return;
        }
        if (unlockedByFree) existing.unlockedByFree = true;
      });
    }
  }

  return [...map.values()];
}

export function charByCode(code: string) {
  return practiceCharacters().find((item) => item.code === code.toLowerCase()) ?? null;
}

export function isCharUnlocked(item: PracticeChar, premium: boolean, progress?: Progress) {
  if (XU_UNLOCK) return item.unlockedByFree || isReviewUnlocked(item.topicSlug) || Boolean(progress?.topicsUnlocked?.[item.topicSlug]);
  return premium || item.unlockedByFree;
}
