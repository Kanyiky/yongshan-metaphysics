import { coreRules } from "./core";
import { topicRules } from "./topics";
import type { MeihuaRule, RuleContext } from "./types";

export const MEIHUA_RULES: MeihuaRule[] = [...coreRules, ...topicRules];

export function matchRules(ctx: RuleContext) {
  return MEIHUA_RULES.filter((rule) => rule.match(ctx)).map((rule) => ({
    id: rule.id,
    domain: rule.domain,
    text: rule.interpret(ctx)
  }));
}

export { TOPIC_FOCUS } from "./topics";
export type { MeihuaRule, RuleContext, RuleDomain } from "./types";
