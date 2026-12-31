import type { BaziRule } from "./types";
import { godCount, isStrong, revealedGod } from "./types";

export const domainRules: BaziRule[] = [
  {
    ruleId: "DM-STUDY-001",
    domain: "study",
    priority: "high",
    themeKey: "study-main",
    match: (ctx) => godCount(ctx, ["正印", "偏印", "食神", "伤官", "正官"]) >= 1,
    render: (ctx) => {
      const text = "学业判断回到印星吸收与食伤表达，并结合日主能否承担。";
      return { title: "学业", conclusion: text, paragraphs: [text], evidence: [`印${godCount(ctx, ["正印", "偏印"])}`], analysis: [text], caution: [] };
    }
  },
  {
    ruleId: "DM-CAREER-001",
    domain: "career",
    priority: "core",
    themeKey: "career-main",
    match: (ctx) => Boolean(ctx.analysis.strength.level),
    render: (ctx) => {
      const text = revealedGod(ctx, ["正官", "七杀"]) && isStrong(ctx)
        ? "事业上较能进入有规范、有责任的事务。"
        : "事业路径更看日主能否任财官，不指定具体职业。";
      return { title: "事业", conclusion: text, paragraphs: [text], evidence: [ctx.analysis.pattern.conclusion], analysis: [text], caution: [] };
    }
  },
  {
    ruleId: "DM-WEALTH-001",
    domain: "wealth",
    priority: "core",
    themeKey: "wealth-main",
    match: (ctx) => Boolean(ctx.analysis.strength.level),
    render: (ctx) => {
      const text = godCount(ctx, ["正财", "偏财"]) === 0
        ? "原局财星不显，求财更依赖岁运引出。"
        : "财星与日主力量合看，不写具体数额。";
      return { title: "财富", conclusion: text, paragraphs: [text], evidence: [`财星${godCount(ctx, ["正财", "偏财"])}`], analysis: [text], caution: [] };
    }
  },
  {
    ruleId: "DM-LOVE-001",
    domain: "love",
    priority: "core",
    themeKey: "love-main",
    match: (ctx) => Boolean(ctx.profile.gender),
    render: (ctx) => {
      const text = `日支${ctx.chart.pillars.day.branch}为夫妻宫，感情判断合看配偶星与宫位是否受冲。`;
      return { title: "感情婚姻", conclusion: text, paragraphs: [text], evidence: [`日支${ctx.chart.pillars.day.branch}`], analysis: [text], caution: [] };
    }
  },
  {
    ruleId: "DM-FAMILY-001",
    domain: "family",
    priority: "high",
    themeKey: "family-main",
    match: (ctx) => Boolean(ctx.chart.pillars.year.branch && ctx.chart.pillars.month.branch),
    render: (ctx) => {
      const text = "家庭六亲只描述年月柱互动倾向，不编造具体事件。";
      return { title: "家庭六亲", conclusion: text, paragraphs: [text], evidence: [`年柱${ctx.chart.pillars.year.branch}`], analysis: [text], caution: [] };
    }
  },
  {
    ruleId: "DM-HEALTH-001",
    domain: "health",
    priority: "medium",
    themeKey: "health-main",
    match: (ctx) => ctx.analysis.wuxingPower.length === 5,
    render: (ctx) => {
      const text = "健康只作传统五行倾向参考，不是疾病判断。";
      return { title: "健康五行倾向", conclusion: text, paragraphs: [text], evidence: [ctx.analysis.climate], analysis: [text], caution: [] };
    }
  }
];
