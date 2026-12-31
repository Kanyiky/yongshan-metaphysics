import type { BaziRule } from "./types";
import { isStrong, isWeak } from "./types";

export const personalityRules: BaziRule[] = [
  {
    ruleId: "PS-CORE-001",
    domain: "personality",
    priority: "core",
    themeKey: "ps-core",
    match: (ctx) => Boolean(ctx.chart.dayMaster),
    render: (ctx) => {
      const text = isStrong(ctx)
        ? `日主${ctx.analysis.strength.level}，自主推进的意愿较强。`
        : isWeak(ctx)
          ? `日主${ctx.analysis.strength.level}，行动前往往先衡量支持是否足够。`
          : "日主接近中和，进退相对均衡。";
      return {
        title: "核心性格",
        conclusion: text,
        paragraphs: [text],
        evidence: [`日主${ctx.chart.dayMaster}`, `旺衰${ctx.analysis.strength.level}`],
        analysis: [text],
        caution: []
      };
    }
  },
  {
    ruleId: "PS-HIGH-002",
    domain: "personality",
    priority: "high",
    themeKey: "ps-think",
    match: (ctx) => Boolean(ctx.analysis.strength.level),
    render: (ctx) => {
      const text = "思维方式结合印星吸收与食伤表达，不单凭一个十神定性格。";
      return { title: "思维方式", conclusion: text, paragraphs: [text], evidence: [`日主${ctx.analysis.strength.level}`], analysis: [text], caution: [] };
    }
  }
];
