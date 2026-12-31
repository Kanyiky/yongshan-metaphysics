import type { TopicId } from "../types";
import type { MeihuaRule } from "./types";

export const TOPIC_FOCUS: Record<TopicId, { label: string; focus: string; forbidden: string[] }> = {
  career: {
    label: "事业",
    focus: "职位推进、职责承担与事情能否展开",
    forbidden: ["感情", "婚姻", "健康", "恋爱", "配偶", "疾病"]
  },
  wealth: {
    label: "财运",
    focus: "财物进出、得失节奏与能否守住所得",
    forbidden: ["感情", "婚姻", "健康", "恋爱", "疾病"]
  },
  love: {
    label: "感情",
    focus: "双方意向、回应快慢与关系是否顺接",
    forbidden: ["事业", "财运", "求职", "经营", "健康", "疾病"]
  },
  marriage: {
    label: "婚姻",
    focus: "婚约能否落实、双方是否相安与后续是否稳定",
    forbidden: ["事业", "财运", "求职", "学业", "健康", "疾病"]
  },
  study: {
    label: "学业",
    focus: "学习进度、考试准备与理解是否跟得上",
    forbidden: ["感情", "婚姻", "财运", "经营", "健康", "疾病"]
  },
  cooperation: {
    label: "合作",
    focus: "双方能否共事、权责是否对等与中途是否生变",
    forbidden: ["感情", "婚姻", "健康", "疾病"]
  },
  travel: {
    label: "出行",
    focus: "行程是否顺遂、途中阻滞与往返是否按计划",
    forbidden: ["感情", "婚姻", "健康", "疾病"]
  },
  job: {
    label: "求职",
    focus: "岗位是否对口、录用节奏与自身条件是否被看见",
    forbidden: ["感情", "婚姻", "健康", "疾病"]
  },
  business: {
    label: "经营",
    focus: "经营节奏、往来是否通畅与后续能否续上",
    forbidden: ["感情", "婚姻", "健康", "疾病"]
  },
  other: {
    label: "其他",
    focus: "用户所问之事本身的进退与条件",
    forbidden: ["健康", "疾病"]
  }
};

export const topicRules: MeihuaRule[] = (Object.keys(TOPIC_FOCUS) as TopicId[]).map((topic) => ({
  id: `TOPIC-${topic.toUpperCase()}`,
  domain: "topic" as const,
  match: (ctx) => ctx.topic === topic,
  interpret: (ctx) => {
    const meta = TOPIC_FOCUS[topic];
    const asked = ctx.question.trim() ? `所问为「${ctx.question.trim()}」。` : "用户未另写具体问题，解释范围仍限于所选主题。";
    return `本次占问主题是${meta.label}，解释只围绕${meta.focus}。${asked}`;
  }
}));
