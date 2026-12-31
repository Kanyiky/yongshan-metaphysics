import { domainRules } from "./domains";
import { luckRules } from "./luck";
import { overviewRules } from "./overview";
import { patternRules } from "./pattern";
import { personalityRules } from "./personality";
import { strengthRules } from "./strength";
import { structureRules } from "./structure";
import type { BaziRule } from "./types";
import { wuxingRules } from "./wuxing";
import { xiyongRules } from "./xiyong";

export const BAZI_RULES: BaziRule[] = [
  ...overviewRules,
  ...strengthRules,
  ...structureRules,
  ...patternRules,
  ...wuxingRules,
  ...xiyongRules,
  ...personalityRules,
  ...domainRules,
  ...luckRules
];

export function rulesByDomain(domain: BaziRule["domain"]) {
  return BAZI_RULES.filter((item) => item.domain === domain);
}

export type { BaziRule, RuleContext } from "./types";
