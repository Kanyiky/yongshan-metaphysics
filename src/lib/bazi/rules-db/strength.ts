import type { BaziRule } from "./types";
import { isStrong, isWeak } from "./types";

export const strengthRules: BaziRule[] = [
  {
    ruleId: "ST-CORE-001",
    domain: "strength",
    priority: "core",
    themeKey: "strength-level",
    match: (ctx) => Boolean(ctx.analysis.strength.level),
    render: (ctx) => ({
      title: "日主旺衰",
      conclusion: ctx.analysis.strength.conclusion,
      evidence: ctx.analysis.strength.evidence,
      analysis: [
        `综合分值 ${ctx.analysis.strength.score}，生扶 ${ctx.analysis.strength.supportScore}，克泄耗 ${ctx.analysis.strength.drainScore}。`,
        "判断顺序为月令、通根、透干、印比与财官食伤，不以五行个数直接定旺衰。"
      ],
      caution: ctx.analysis.strength.special ? [ctx.analysis.strength.special] : []
    })
  },
  {
    ruleId: "ST-HIGH-002",
    domain: "strength",
    priority: "high",
    themeKey: "strength-deling",
    match: (ctx) => ctx.analysis.strength.deLing || ctx.analysis.strength.rooted,
    render: (ctx) => ({
      title: "得令与通根",
      conclusion: ctx.analysis.strength.deLing
        ? `日主得令，${ctx.analysis.strength.rooted ? "并且通根" : "但通根有限"}。`
        : "日主不得令，旺衰主要看通根与印比能否补足。",
      evidence: ctx.analysis.strength.factors.filter((item) => item.key === "deling" || item.key === "root").map((item) => item.detail),
      analysis: [isStrong(ctx) ? "得令或通根使日主有承担克泄的基础。" : "不得令时，即使表层比劫不少，也不直接写成身旺。"],
      caution: []
    })
  },
  {
    ruleId: "ST-MED-003",
    domain: "strength",
    priority: "medium",
    themeKey: "strength-count-mismatch",
    match: (ctx) => {
      const dayKey = ctx.chart.dayMasterElement;
      const surface = ctx.chart.wuxing.find((item) => item.key === dayKey)?.count || 0;
      const maxSurface = Math.max(...ctx.chart.wuxing.map((item) => item.count));
      return (surface === maxSurface && isWeak(ctx)) || (surface <= 1 && isStrong(ctx));
    },
    render: (ctx) => ({
      title: "数量与力量不一致",
      conclusion: "日主五行的表层个数与实际旺衰并不一致，本局不以个数定强弱。",
      evidence: ctx.chart.wuxing.map((item) => `${item.name}${item.count}`),
      analysis: [`实际判断为${ctx.analysis.strength.level}，依据月令与通根，而不是出现次数。`],
      caution: []
    })
  }
];
