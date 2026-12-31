import type { BaziRule } from "./types";

export const overviewRules: BaziRule[] = [
  {
    ruleId: "OV-CORE-001",
    domain: "overview",
    priority: "core",
    themeKey: "overview-structure",
    match: (ctx) => Boolean(ctx.chart.pillars.day.stem),
    render: (ctx) => {
      const text = `日主${ctx.chart.dayMaster}，旺衰${ctx.analysis.strength.level}，格局${ctx.analysis.pattern.established ? ctx.analysis.pattern.name : ctx.analysis.pattern.status}。总览只给骨架，细节放到后章。`;
      return {
        title: "命局核心概括",
        conclusion: text,
        paragraphs: [text],
        evidence: [`日主${ctx.chart.dayMaster}，月令${ctx.chart.pillars.month.branch}。`],
        analysis: [text],
        caution: []
      };
    }
  }
];
