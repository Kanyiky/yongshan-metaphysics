/**
 * 内容价值筛选。每条输出前检查：有无命盘依据、是否影响核心判断、
 * 是否已经解释过、是否带来新价值、是否值得占篇幅。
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

const FILLER_PATTERNS = [
  /此运五行与当前喜用方向有交集/,
  /原局优势较容易被引出/,
  /需要补充[木火土金水]/,
  /必须补[木火土金水]/,
  /综合分值/,
  /好运|坏运|运势等级/
];

export type ContentCandidate = {
  themeKey: string;
  text: string;
  evidence: string[];
  coreImpact?: boolean;
  allowRepeatTheme?: boolean;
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

function normalize(text: string) {
  return text.replace(/\s+/g, "").replace(/[，。；、]/g, "");
}

export function isFiller(text: string) {
  return FILLER_PATTERNS.some((pattern) => pattern.test(text));
}

export function acceptContent(candidate: ContentCandidate, usedThemes: Set<string>, usedTexts: Set<string>) {
  const text = candidate.text.trim();
  if (!text) return false;
  if (!candidate.evidence.length) return false;
  if (isFiller(text)) return false;
  const key = normalize(text);
  if (usedTexts.has(key)) return false;
  if (!candidate.allowRepeatTheme && usedThemes.has(candidate.themeKey) && !candidate.coreImpact) return false;
  usedThemes.add(candidate.themeKey);
  usedTexts.add(key);
  return true;
}

export function filterParagraphs(candidates: ContentCandidate[], usedThemes: Set<string>, usedTexts = new Set<string>()) {
  return candidates.filter((item) => acceptContent(item, usedThemes, usedTexts)).map((item) => item.text.trim());
}

export function uniqueSentences(paragraphs: string[]) {
  const seen = new Set<string>();
  return paragraphs
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => {
      if (!paragraph) return false;
      const key = normalize(paragraph);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
