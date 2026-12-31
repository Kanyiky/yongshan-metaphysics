import type { BaziRule } from "./types";
import { godCount, isStrong, isWeak, revealedGod } from "./types";

export const domainRules: BaziRule[] = [
  {
    ruleId: "DM-STUDY-001",
    domain: "study",
    priority: "high",
    themeKey: "study-main",
    match: (ctx) => godCount(ctx, ["正印", "偏印", "食神", "伤官", "正官"]) >= 1,
    render: (ctx) => {
      const yin = godCount(ctx, ["正印", "偏印"]);
      const shi = godCount(ctx, ["食神", "伤官"]);
      return {
        title: "学业与学习",
        conclusion: yin && shi
          ? "学习上既能吸收现成体系，也能把理解转成表达或技艺。"
          : yin
            ? "学习更依赖系统吸收与反复消化，适合按部就班推进。"
            : "学习更依赖动手、表达与问题牵引，纯记忆路径未必最顺。",
        evidence: [`印星 ${yin}，食伤 ${shi}，官星 ${godCount(ctx, ["正官", "七杀"])}。`, `日主${ctx.analysis.strength.level}。`],
        analysis: [
          yin >= 2 && isWeak(ctx) ? "印多而身弱时，吸收很快，但输出可能偏慢。" : "吸收与表达需要对照日主力量来看负担。",
          revealedGod(ctx, ["伤官"]) ? "伤官透出时，理解路径较活，也更容易质疑既定讲法。" : "表达欲不强时，成绩更取决于持续积累。"
        ],
        caution: ["不把印星数量写成考试名次。"]
      };
    }
  },
  {
    ruleId: "DM-CAREER-001",
    domain: "career",
    priority: "core",
    themeKey: "career-main",
    match: (ctx) => Boolean(ctx.analysis.strength.level),
    render: (ctx) => ({
      title: "事业与职业",
      conclusion: revealedGod(ctx, ["正官", "七杀"]) && (isStrong(ctx) || godCount(ctx, ["正印", "偏印"]) > 0)
        ? "事业上较能进入有规范、有责任的事务，发挥方式偏承担与裁断。"
        : revealedGod(ctx, ["食神", "伤官"])
          ? "事业发挥更靠技艺、表达与把事情做出来，不宜只按单一职位名称去套。"
          : "事业路径更看日主能否任财官，现阶段先观察能力落点，不指定具体职业。",
      evidence: [
        `官杀 ${godCount(ctx, ["正官", "七杀"])}，印星 ${godCount(ctx, ["正印", "偏印"])}，食伤 ${godCount(ctx, ["食神", "伤官"])}。`,
        ctx.analysis.pattern.conclusion
      ],
      analysis: [
        isWeak(ctx) && godCount(ctx, ["正官", "七杀"]) > 0 ? "日主偏弱而官杀不轻，事业压力感可能先于职位本身。" : "日主能够任事时，规范与目标反而成为助力。",
        `当前大运需结合后章阅读，此处只定原局倾向。`
      ],
      caution: ["不指定具体职业，也不预测升迁年份。"]
    })
  },
  {
    ruleId: "DM-WEALTH-001",
    domain: "wealth",
    priority: "core",
    themeKey: "wealth-main",
    match: (ctx) => godCount(ctx, ["正财", "偏财"]) >= 0,
    render: (ctx) => {
      const cai = godCount(ctx, ["正财", "偏财"]);
      const peer = godCount(ctx, ["比肩", "劫财"]);
      return {
        title: "财富与财运",
        conclusion: cai === 0
          ? "原局财星不显，求财更依赖岁运引出，不宜写成无财或必贫。"
          : isWeak(ctx)
            ? "财星出现而日主偏弱，能见机会，但任财之力需要印比或岁运补足。"
            : peer >= 2
              ? "日主有力且比劫不弱，求财有行动力，也要防止分夺与冲动开支。"
              : "财星与日主力量大致可配合，积累更看持续经营而非一次暴得。",
        evidence: [`正财 ${godCount(ctx, ["正财"])}，偏财 ${godCount(ctx, ["偏财"])}，比劫 ${peer}。`, `日主${ctx.analysis.strength.level}。`],
        analysis: [
          godCount(ctx, ["正财"]) && godCount(ctx, ["偏财"]) ? "正偏财并见，稳定收入与流动机会都可能出现，需看哪一方更有根。" : "财星种类不杂时，求财方式相对单纯。",
          "财富判断只谈结构与风险倾向。"
        ],
        caution: ["不预测具体收入、资产数字或必然发财的年份。"]
      };
    }
  },
  {
    ruleId: "DM-LOVE-001",
    domain: "love",
    priority: "core",
    themeKey: "love-main",
    match: (ctx) => Boolean(ctx.profile.gender),
    render: (ctx) => {
      const male = ctx.profile.gender === "male";
      const star = male ? godCount(ctx, ["正财", "偏财"]) : godCount(ctx, ["正官", "七杀"]);
      const dayBranch = ctx.chart.pillars.day.branch;
      const dayChong = ctx.analysis.structure.keyRelations.some((item) => item.type === "冲" && item.pillars.includes("日柱"));
      return {
        title: "感情与婚姻",
        conclusion: dayChong
          ? `日支${dayBranch}受到冲动，关系中变动感较强，相处需要更多确认与修复。`
          : star === 0
            ? "配偶星在原局不显，感情推进往往更看岁运，不据此断言迟婚或无缘。"
            : "配偶宫与配偶星可以合看，关系态度偏认真，但仍取决于双方经营。",
        evidence: [
          `日支${dayBranch}为夫妻宫。`,
          male ? `男命以财星为配偶星，合计 ${star}。` : `女命以官杀为配偶星，合计 ${star}。`
        ],
        analysis: [
          isStrong(ctx) ? "日主偏旺时，关系中主导意识较强。" : "日主偏弱时，更在意对方是否稳定可靠。",
          dayChong ? "日支逢冲只说明宫位易动，不断婚姻结果。" : "宫位平稳时，重点看相处方式而非事件预言。"
        ],
        caution: ["不凭一个神煞或单一组合断言婚姻结果。"]
      };
    }
  },
  {
    ruleId: "DM-FAMILY-001",
    domain: "family",
    priority: "high",
    themeKey: "family-main",
    match: (ctx) => Boolean(ctx.chart.pillars.year.branch && ctx.chart.pillars.month.branch),
    render: (ctx) => ({
      title: "家庭与六亲",
      conclusion: ctx.analysis.structure.keyRelations.some((item) => item.pillars.includes("月柱") || item.pillars.includes("年柱"))
        ? "年月柱卷入关键合冲，早年家庭互动更容易出现立场拉扯或责任分担。"
        : "年月提纲相对平稳，家庭互动更受体贴与责任分配影响，而非剧烈对冲。",
      evidence: [
        `年柱${ctx.chart.pillars.year.stem}${ctx.chart.pillars.year.branch}，月柱${ctx.chart.pillars.month.stem}${ctx.chart.pillars.month.branch}。`,
        `印星 ${godCount(ctx, ["正印", "偏印"])}，财星 ${godCount(ctx, ["正财", "偏财"])}。`
      ],
      analysis: [
        "印星观察母系承接，财星观察父系与现实责任，比劫观察同辈。",
        "只描述互动倾向，不编造具体家庭事件。"
      ],
      caution: ["缺乏依据时不推断家人际遇。"]
    })
  },
  {
    ruleId: "DM-HEALTH-001",
    domain: "health",
    priority: "medium",
    themeKey: "health-main",
    match: (ctx) => ctx.analysis.wuxingPower.length === 5,
    render: (ctx) => {
      const sorted = [...ctx.analysis.wuxingPower].sort((a, b) => b.power - a.power);
      return {
        title: "健康与五行倾向",
        conclusion: `传统五行观察中，${sorted[0].name}气较显，${sorted[sorted.length - 1].name}气相对不足。这只是文化取象，不是疾病判断。`,
        evidence: ctx.analysis.wuxingPower.map((item) => `${item.name}力量${item.power}，状态${item.state}`),
        analysis: [
          `月令气候为${ctx.analysis.climate}，起居上可留意寒暖燥湿是否过度。`,
          "偏盛偏衰只提示生活习惯上的平衡方向，例如作息、饮食节奏与情绪疏导。"
        ],
        caution: ["本章仅供传统文化参考，不得诊断疾病或预测具体病症。身体不适请寻求合格医疗意见。"]
      };
    }
  }
];
