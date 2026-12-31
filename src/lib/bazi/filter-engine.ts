/**
 * 第四层：内容筛选。按优先级取舍，并按 themeKey 跨章节去重。
 */
import { BAZI_RULES, type RuleContext } from "./rules-db/index";
import type { RenderedRule, RuleDomain, RulePriority } from "./types";

const PRIORITY_RANK: Record<RulePriority, number> = {
  core: 0,
  high: 1,
  medium: 2,
  uncertain: 3,
  low: 4,
  invalid: 9
};

export function collectMatchedRules(ctx: RuleContext, domains?: RuleDomain[]): RenderedRule[] {
  return BAZI_RULES
    .filter((rule) => (domains ? domains.includes(rule.domain) : true))
    .filter((rule) => rule.priority !== "invalid" && rule.priority !== "low")
    .filter((rule) => {
      try {
        return rule.match(ctx);
      } catch {
        return false;
      }
    })
    .map((rule) => {
      const rendered = rule.render(ctx);
      return {
        ruleId: rule.ruleId,
        domain: rule.domain,
        priority: rule.priority,
        themeKey: rule.themeKey,
        ...rendered
      };
    })
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
}

export function dedupeRules(rules: RenderedRule[], usedThemes: Set<string>) {
  const kept: RenderedRule[] = [];
  rules.forEach((rule) => {
    if (rule.priority !== "core" && usedThemes.has(rule.themeKey)) return;
    kept.push(rule);
    usedThemes.add(rule.themeKey);
  });
  return kept;
}

export function selectForDisplay(rules: RenderedRule[]) {
  return rules.filter((rule) => rule.priority === "core" || rule.priority === "high" || rule.priority === "medium" || rule.priority === "uncertain");
}
