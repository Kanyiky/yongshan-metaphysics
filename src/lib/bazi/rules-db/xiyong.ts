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
      paragraphs: [ctx.analysis.xiyong.conclusion],
      evidence: ctx.analysis.xiyong.evidence,
      analysis: [ctx.analysis.xiyong.conclusion],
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
      conclusion: ctx.analysis.xiyong.conflictNote,
      paragraphs: [ctx.analysis.xiyong.conflictNote],
      evidence: [ctx.analysis.xiyong.conflictNote],
      analysis: [ctx.analysis.xiyong.conflictNote],
      caution: []
    })
  }
];
