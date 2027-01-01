import type { TopicId } from "./types";

export const TOPICS: { id: TopicId; label: string }[] = [
  { id: "career", label: "事业" },
  { id: "wealth", label: "财运" },
  { id: "love", label: "感情" },
  { id: "marriage", label: "婚姻" },
  { id: "study", label: "学业" },
  { id: "other", label: "其他" },
  { id: "job", label: "求职" },
  { id: "cooperation", label: "合作" },
  { id: "travel", label: "出行" },
  { id: "health", label: "健康" },
  { id: "find", label: "寻人失物" }
];

const TOPIC_IDS = new Set(TOPICS.map((item) => item.id));

export function isTopicId(value: string): value is TopicId {
  return TOPIC_IDS.has(value as TopicId);
}

export function topicLabel(id: TopicId): string {
  return TOPICS.find((item) => item.id === id)?.label || "其他";
}
