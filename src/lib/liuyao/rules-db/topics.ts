import type { TopicRule } from "./types";

export const TOPIC_RULES: TopicRule[] = [
  {
    topic: "career",
    primary: ["官鬼"],
    assistants: ["父母"],
    lookShiYing: true,
    notes: ["事业以官鬼为用，兼看父母与世爻。"]
  },
  {
    topic: "job",
    primary: ["官鬼"],
    assistants: ["父母"],
    lookShiYing: true,
    notes: ["求职以官鬼为用，兼看父母文书与世爻。"]
  },
  {
    topic: "wealth",
    primary: ["妻财"],
    assistants: ["子孙", "兄弟"],
    lookShiYing: true,
    notes: ["财运以妻财为用，兼看子孙财源与兄弟劫财。"]
  },
  {
    topic: "love",
    primary: ["妻财", "官鬼"],
    assistants: [],
    lookShiYing: true,
    notes: ["感情按性别取用：男看妻财，女看官鬼；未说明性别时保留双候选，并兼看世应。"]
  },
  {
    topic: "marriage",
    primary: ["妻财", "官鬼"],
    assistants: [],
    lookShiYing: true,
    notes: ["婚姻按性别取用：男看妻财，女看官鬼；未说明性别时保留双候选，并兼看世应。"]
  },
  {
    topic: "study",
    primary: ["父母"],
    assistants: ["官鬼"],
    lookShiYing: true,
    notes: ["学业考试以父母为用，兼看官鬼与世爻。"]
  },
  {
    topic: "cooperation",
    primary: ["兄弟"],
    assistants: ["妻财", "父母"],
    lookShiYing: true,
    notes: ["合作看世应，兼看兄弟、妻财与父母。"]
  },
  {
    topic: "travel",
    primary: ["父母"],
    assistants: ["子孙"],
    lookShiYing: true,
    notes: ["出行以父母为行程文书，兼看世爻动静与子孙是否安静。"]
  },
  {
    topic: "health",
    primary: ["官鬼"],
    assistants: ["子孙"],
    lookShiYing: true,
    notes: ["健康只作传统文化审慎参考，以官鬼为病象、子孙为缓解，绝不作医疗诊断。"]
  },
  {
    topic: "find",
    primary: ["妻财", "父母"],
    assistants: ["兄弟"],
    lookShiYing: true,
    notes: ["寻人失物分看：失物多看妻财，文书证件多看父母；无法区分时保留候选。"]
  },
  {
    topic: "other",
    primary: [],
    assistants: [],
    lookShiYing: true,
    notes: ["其他事项以世爻为自身，结合动爻与所问内容观察，不强行指定单一用神。"]
  }
];

export function topicRule(topic: TopicRule["topic"]) {
  const found = TOPIC_RULES.find((item) => item.topic === topic);
  if (!found) throw new Error(`缺少主题规则：${topic}`);
  return found;
}
