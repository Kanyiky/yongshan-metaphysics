import type { BaziRule } from "./types";

export const luckRules: BaziRule[] = [
  {
    ruleId: "DY-CORE-001",
    domain: "dayun",
    priority: "core",
    themeKey: "dayun-axis",
    match: (ctx) => ctx.chart.dayun.length >= 8,
    render: (ctx) => ({
      title: "大运排布",
      conclusion: ctx.chart.dayunNote,
      paragraphs: [ctx.chart.dayunNote],
      evidence: ctx.chart.dayun.map((item) => `${item.ganzhi}${item.startYear}`),
      analysis: ["每步大运按该步干支与原局的实际作用分别说明。"],
      caution: []
    })
  },
  {
    ruleId: "LN-CORE-001",
    domain: "liunian",
    priority: "core",
    themeKey: "liunian-window",
    match: () => true,
    render: (ctx) => ({
      title: "流年窗口",
      conclusion: "流年按立春年柱推算，每年独立结合原局与所属大运分析。",
      paragraphs: ["流年按立春年柱推算，每年独立结合原局与所属大运分析。"],
      evidence: [`规则版本 ${ctx.chart.ruleSetVersion}`],
      analysis: ["切换年份时重新计算该年干支与原局、大运的关系。"],
      caution: []
    })
  }
];
