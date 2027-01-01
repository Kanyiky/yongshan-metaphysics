import type { RelativeName, TopicId } from "../types";

export type TopicRule = {
  topic: TopicId;
  primary: RelativeName[];
  assistants: RelativeName[];
  lookShiYing: boolean;
  notes: string[];
};
