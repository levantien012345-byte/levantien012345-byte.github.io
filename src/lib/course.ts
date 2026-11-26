import { getTopic } from "./content";
import { isTopicComplete, knownInTopic, type Progress } from "./learn";
import type { Topic } from "./types";

export const COURSE_LEVELS = [
  { level: 1, title: "Làm quen", slugs: ["chao-hoi", "so-dem", "gia-dinh", "an-uong"] },
  { level: 2, title: "Đời sống", slugs: ["mua-sam", "di-lai", "thoi-gian", "mau-sac", "thoi-tiet"] },
  { level: 3, title: "Đi làm", slugs: ["phong-van", "chao-dong-nghiep", "hop", "email-bao-cao", "an-toan", "may-moc", "ca-lam", "luong-thuong", "bao-loi"] },
] as const;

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
  topic: Topic;
  order: number;
};

export type NodeVisual = "done" | "current" | "locked" | "premium";

export function courseNodes(): MapNode[] {
  const nodes: MapNode[] = [];
  for (const level of COURSE_LEVELS) {
    level.slugs.forEach((slug, index) => {
      const topic = getTopic(slug);
      if (!topic) return;
      nodes.push({
        level: level.level,
        levelTitle: level.title,
        indexInLevel: index + 1,
        code: `L${level.level}-${index + 1}`,
        topic,
        order: nodes.length,
      });
    });
  }
  return nodes;
}

export function visualState(node: MapNode, nodes: MapNode[], progress: Progress, premium: boolean): NodeVisual {
  const previous = nodes[node.order - 1];
  const previousDone = !previous || isTopicComplete(progress, previous.topic);
  if (!isTopicComplete(progress, node.topic) && !previousDone) return "locked";
  if (!node.topic.free && !premium) return "premium";
  if (isTopicComplete(progress, node.topic)) return "done";
  return "current";
}

export function findNode(slug: string) {
  return courseNodes().find((node) => node.topic.slug === slug) ?? null;
}

export function lessonEstimate(topic: Topic) {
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

export function topicProgress(progress: Progress, topic: Topic) {
  const total = topic.words.length || 1;
  return knownInTopic(progress, topic) / total;
}
