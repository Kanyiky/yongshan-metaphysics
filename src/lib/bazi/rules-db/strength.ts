import type { BaziRule } from "./types";

export const strengthRules: BaziRule[] = [
  {
    ruleId: "ST-CORE-001",
    domain: "strength",
    priority: "core",
    themeKey: "strength-level",
    match: (ctx) => Boolean(ctx.analysis.strength.level),
    render: (ctx) => {
      const text = ctx.analysis.strength.conclusion;
      return {
        title: "日主旺衰",
        conclusion: text,
        paragraphs: [text],
        evidence: ctx.analysis.strength.evidence,
        analysis: [text],
        caution: ctx.analysis.strength.special ? [ctx.analysis.strength.special] : []
      };
    }
  },
  {
    ruleId: "ST-HIGH-002",
    domain: "strength",
    priority: "high",
    themeKey: "strength-deling",
    match: (ctx) => ctx.analysis.strength.deLing || ctx.analysis.strength.rooted,
    render: (ctx) => {
      const text = ctx.analysis.strength.deLing
        ? `日主得令，${ctx.analysis.strength.rooted ? "并且通根" : "但通根有限"}。`
        : "日主不得令，旺衰主要看通根与印比能否补足。";
      return { title: "得令与通根", conclusion: text, paragraphs: [text], evidence: [text], analysis: [text], caution: [] };
    }
  }
];
