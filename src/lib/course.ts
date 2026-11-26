import { HSK_LESSONS, HSK_LEVELS } from "./hsk";
import { isTopicComplete, type Progress } from "./learn";

export const COURSE_LEVELS = HSK_LEVELS;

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
  topic: { slug: string; title: string; free: boolean; level: number; words: { id: string }[] };
};

export type NodeVisual = "done" | "current" | "locked" | "premium" | "xu";

export function courseNodes(): MapNode[] {
  const nodes: MapNode[] = [];
  for (const level of HSK_LEVELS) {
    for (const lesson of HSK_LESSONS.filter((item) => item.level === level.level)) {
      nodes.push({
        level: lesson.level,
        levelTitle: level.title,
        indexInLevel: lesson.index,
        code: `L${lesson.level}-${lesson.index}`,
        icon: lesson.icon,
        order: nodes.length,
        topic: {
          slug: lesson.id,
          title: lesson.title,
          free: lesson.level === 1,
          level: lesson.level,
          words: lesson.words.map((word) => ({ id: word.id })),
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
