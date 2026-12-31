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
      evidence: ctx.chart.dayun.map((item) => `${item.index} ${item.ganzhi} ${item.startYear}-${item.endYear} ${item.stemTenGod}`),
      analysis: ["大运只观察原局因素在不同十年中被加强、引出或冲动的方式，不用好运坏运标签。"],
      caution: ctx.chart.hourUnknown ? ["时辰不详，起运岁数按正午估算。"] : []
    })
  },
  {
    ruleId: "LN-CORE-001",
    domain: "liunian",
    priority: "core",
    themeKey: "liunian-window",
    match: (ctx) => ctx.chart.dayun.some((item) => item.liunian.length > 0) || true,
    render: (ctx) => ({
      title: "流年窗口",
      conclusion: "流年按立春年柱推算，每年独立结合原局与所属大运分析。",
      evidence: [`规则版本 ${ctx.chart.ruleSetVersion}`],
      analysis: ["切换年份时重新计算该年干支与原局、大运的关系，不复制上一年文案。"],
      caution: []
    })
  }
];
