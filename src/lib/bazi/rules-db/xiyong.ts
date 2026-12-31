import type { BaziRule } from "./types";

export const xiyongRules: BaziRule[] = [
  {
    ruleId: "XY-CORE-001",
    domain: "xiyong",
    priority: "core",
    themeKey: "xiyong-summary",
    match: (ctx) => Boolean(ctx.analysis.xiyong.conclusion),
    render: (ctx) => ({
      title: "喜用神分析",
      conclusion: ctx.analysis.xiyong.conclusion,
      evidence: ctx.analysis.xiyong.evidence,
      analysis: ctx.analysis.xiyong.methods.map((item) => `${item.title}：${item.conclusion}`),
      caution: ctx.analysis.xiyong.uncertain ? [ctx.analysis.xiyong.conflictNote] : []
    })
  },
  {
    ruleId: "XY-UNC-002",
    domain: "xiyong",
    priority: "uncertain",
    themeKey: "xiyong-conflict",
    match: (ctx) => ctx.analysis.xiyong.uncertain,
    render: (ctx) => ({
      title: "扶抑与调候分歧",
      conclusion: "扶抑与调候方向不一致，本局保留不确定性。",
      evidence: ctx.analysis.xiyong.methods.filter((item) => item.id === "fuyi" || item.id === "tiaohou").map((item) => item.conclusion),
      analysis: [ctx.analysis.xiyong.conflictNote],
      caution: ["不强行给出看似唯一的用神答案。"]
    })
  }
];
