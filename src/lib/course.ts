import type { Gloss } from "@/i18n";
import indexJson from "@/data/course-index.json";
import { isTopicComplete, type Progress } from "./learn";
import { UNLOCK_ALL, XU_UNLOCK } from "./unlock";
import { lessonHasContent, reviewUnlockAll } from "./review-unlock";
import { courseTopicOpen, hasLearningPass, isNextLevel, levelOpen, topicAccess, topicPassed } from "./unlock-xu";

export type IndexLesson = {
  id: string;
  index: number;
  code: string;
  title: string;
  titles?: Gloss;
  icon: string;
  ready: boolean;
  words: number;
  parts: number;
};

export type IndexLevel = { level: number; hsk: string; title: string; lessons: IndexLesson[] };

const index = indexJson as { levels: IndexLevel[] };

export const COURSE_LEVELS = index.levels;

export function lessonMeta(id: string) {
  for (const level of index.levels) {
    const lesson = level.lessons.find((item) => item.id === id);
    if (lesson) return lesson;
  }
  return null;
}

export const TOPIC_ICONS: Record<string, string> = {
  "chao-hoi": "👋",
  "so-dem": "🔢",
  "gia-dinh": "🏠",
  "an-uong": "🍜",
  "mua-sam": "🛍️",
  "di-lai": "🚌",
  "thoi-gian": "⏰",
  "mau-sac": "🎨",
  "thoi-tiet": "⛅",
  "phong-van": "💼",
  "chao-dong-nghiep": "🤝",
  hop: "🗣️",
  "email-bao-cao": "✉️",
  "an-toan": "⛑️",
  "may-moc": "⚙️",
  "ca-lam": "🗓️",
  "luong-thuong": "💰",
  "bao-loi": "🚨",
};

export type MapNode = {
  level: number;
  levelTitle: string;
  indexInLevel: number;
  code: string;
  icon: string;
  order: number;
  topic: { slug: string; title: string; titles?: Gloss; free: boolean; level: number; words: { id: string }[] };
};

export type NodeVisual = "done" | "current" | "locked" | "premium" | "xu";

export function courseNodes(): MapNode[] {
  const nodes: MapNode[] = [];
  for (const level of index.levels) {
    for (const lesson of level.lessons) {
      nodes.push({
        level: level.level,
        levelTitle: level.title,
        indexInLevel: lesson.index,
        code: lesson.code,
        icon: lesson.icon,
        order: nodes.length,
        topic: {
          slug: lesson.id,
          title: lesson.title,
          titles: lesson.titles,
          free: level.level === 1,
          level: level.level,
          words: lesson.ready
            ? Array.from({ length: lesson.words }, (_, i) => ({ id: `${lesson.id}-w${i + 1}` }))
            : [],
        },
      });
    }
  }
  return nodes;
}

export function nodesInLevel(level: number) {
  return courseNodes().filter((node) => node.level === level);
}

export function visualState(node: MapNode, nodes: MapNode[], progress: Progress, premium: boolean): NodeVisual {
  if (UNLOCK_ALL) return isTopicComplete(progress, node.topic) ? "done" : "current";
  // v2 review switch: every lesson with content is open, no lock, no xu (src/lib/review-unlock.ts).
  if (reviewUnlockAll() && lessonHasContent(node.topic.slug)) return isTopicComplete(progress, node.topic) || topicPassed(progress, node.topic.slug) ? "done" : "current";
  if (XU_UNLOCK) {
    if (premium || hasLearningPass()) return topicPassed(progress, node.topic.slug) ? "done" : "current";
    if (topicAccess(progress, node.topic.slug).state === "need-pass") return "premium";
    if (!levelOpen(progress, node.level)) return node.order === nodes.findIndex((item) => item.level === node.level) && isNextLevel(progress, node.level) ? "xu" : "locked";
    if (topicPassed(progress, node.topic.slug) && courseTopicOpen(progress, node.topic.slug)) return "done";
    const access = topicAccess(progress, node.topic.slug);
    if (access.state === "open") return "current";
    return access.state === "need-xu" ? "xu" : "locked";
  }
  const sameLevel = nodes.filter((item) => item.level === node.level);
  const previous = sameLevel.find((item) => item.indexInLevel === node.indexInLevel - 1);
  const previousDone = !previous || isTopicComplete(progress, previous.topic);
  if (node.topic.level >= 3 && !premium) return "premium";
  if (node.topic.level === 2 && !premium && !progress.level2Unlocked) return "xu";
  if (!isTopicComplete(progress, node.topic) && !previousDone) return "locked";
  if (isTopicComplete(progress, node.topic)) return "done";
  return "current";
}

export function findNode(slug: string) {
  return courseNodes().find((node) => node.topic.slug === slug) ?? null;
}

export function lessonEstimate(topic: { words: unknown[] }) {
  const count = topic.words.length;
  return {
    minutesLabel: `${Math.max(8, count - 3)}-${count + 4} phút`,
    xp: 12 + count * 2,
  };
}

export function activeCourseLevel(nodes: MapNode[], progress: Progress, premium: boolean) {
  const current = nodes.find((node) => visualState(node, nodes, progress, premium) === "current");
  if (current) return current.level;
  const lastDone = [...nodes].reverse().find((node) => visualState(node, nodes, progress, premium) === "done");
  return lastDone?.level ?? 1;
}

export function topicProgress(progress: Progress, topic: { words: { id: string }[] }) {
  const total = topic.words.length || 1;
  const known = topic.words.filter((word) => progress.words[word.id]?.known).length;
  return known / total;
}
