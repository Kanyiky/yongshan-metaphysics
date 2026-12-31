import type { BaziRule } from "./types";

export const overviewRules: BaziRule[] = [
  {
    ruleId: "OV-CORE-001",
    domain: "overview",
    priority: "core",
    themeKey: "overview-structure",
    match: (ctx) => Boolean(ctx.chart.pillars.day.stem),
    render: (ctx) => ({
      title: "命局核心概括",
      conclusion: `${ctx.analysis.structure.summary}日主${ctx.analysis.strength.level}。喜用取向：${ctx.analysis.xiyong.yong}。`,
      evidence: [
        `日主${ctx.chart.dayMaster}，月令${ctx.chart.pillars.month.branch}。`,
        ctx.analysis.strength.conclusion,
        ctx.analysis.pattern.conclusion
      ],
      analysis: [ctx.analysis.structure.contradiction, ctx.analysis.xiyong.uncertain ? ctx.analysis.xiyong.conflictNote : ctx.analysis.xiyong.conclusion],
      caution: ctx.chart.hourUnknown ? ["出生时辰不详，时柱未提供，总览不补造时柱。"] : []
    })
  }
];
