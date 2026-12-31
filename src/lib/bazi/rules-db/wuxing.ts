import type { BaziRule } from "./types";

export const wuxingRules: BaziRule[] = [
  {
    ruleId: "WX-CORE-001",
    domain: "wuxing",
    priority: "core",
    themeKey: "wuxing-power",
    match: (ctx) => ctx.analysis.wuxingPower.length === 5,
    render: (ctx) => {
      const sorted = [...ctx.analysis.wuxingPower].sort((a, b) => b.power - a.power);
      const missing = ctx.analysis.wuxingPower.filter((item) => item.missingSurface);
      return {
        title: "五行力量",
        conclusion: `力量最显为${sorted[0].name}，相对不足为${sorted[sorted.length - 1].name}。`,
        evidence: ctx.analysis.wuxingPower.map((item) => `${item.name}表层${item.surfaceCount}，力量${item.power}，状态${item.state}`),
        analysis: [
          `${sorted[0].name}在月令与藏干加权后力量突出。`,
          missing.length
            ? `${missing.map((item) => item.name).join("、")}表层个数为 0，是否需要补足仍看喜忌，不直接写成必须补充。`
            : "五种五行均在表层出现，仍需比较实际力量而非个数。"
        ],
        caution: ["五行缺失不等于用神。"]
      };
    }
  },
  {
    ruleId: "WX-HIGH-002",
    domain: "wuxing",
    priority: "high",
    themeKey: "wuxing-missing-not-need",
    match: (ctx) => ctx.analysis.wuxingPower.some((item) => item.missingSurface),
    render: (ctx) => {
      const missing = ctx.analysis.wuxingPower.filter((item) => item.missingSurface);
      const useful = `${ctx.analysis.xiyong.yong}${ctx.analysis.xiyong.xi}`;
      const missingButNotUseful = missing.filter((item) => !useful.includes(item.name));
      return {
        title: "缺失五行与取用",
        conclusion: missingButNotUseful.length
          ? `${missingButNotUseful.map((item) => item.name).join("、")}表层未见，但并非当然喜用，不建议按缺失直接补足。`
          : `${missing.map((item) => item.name).join("、")}表层未见，是否取用仍回到扶抑与调候，而非见到缺失就补。`,
        evidence: missing.map((item) => item.note),
        analysis: [ctx.analysis.xiyong.conclusion],
        caution: ["不得把数量为零直接写成需要补充。"]
      };
    }
  }
];
