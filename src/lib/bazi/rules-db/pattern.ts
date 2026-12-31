import type { BaziRule } from "./types";

export const patternRules: BaziRule[] = [
  {
    ruleId: "PT-CORE-001",
    domain: "pattern",
    priority: "core",
    themeKey: "pattern-judgement",
    match: (ctx) => Boolean(ctx.analysis.pattern.status),
    render: (ctx) => ({
      title: "格局判断",
      conclusion: ctx.analysis.pattern.conclusion,
      paragraphs: [ctx.analysis.pattern.conclusion],
      evidence: ctx.analysis.pattern.evidence,
      analysis: [ctx.analysis.pattern.conclusion],
      caution: []
    })
  }
];
