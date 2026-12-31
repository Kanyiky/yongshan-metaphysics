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
      const text = `五行力量最显为${sorted[0].name}，相对受限为${sorted[sorted.length - 1].name}。${
        missing.length ? `${missing.map((item) => item.name).join("、")}表层未见，不等于必须补充。` : "仍比较实际力量而非个数。"
      }`;
      return {
        title: "五行力量",
        conclusion: text,
        paragraphs: [text],
        evidence: ctx.analysis.wuxingPower.map((item) => item.note),
        analysis: [text],
        caution: []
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
      const text = `${missing.map((item) => item.name).join("、")}表层未见，是否取用仍回到扶抑与调候。`;
      return { title: "缺失五行与取用", conclusion: text, paragraphs: [text], evidence: missing.map((item) => item.note), analysis: [text], caution: [] };
    }
  }
];
