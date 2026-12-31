import type { BaziRule } from "./types";
import { godCount, isStrong, isWeak, revealedGod } from "./types";

export const personalityRules: BaziRule[] = [
  {
    ruleId: "PS-CORE-001",
    domain: "personality",
    priority: "core",
    themeKey: "ps-core",
    match: (ctx) => Boolean(ctx.chart.dayMaster),
    render: (ctx) => {
      const stem = ctx.chart.pillars.day.stem;
      const month = ctx.chart.pillars.month.branch;
      const trait = isStrong(ctx)
        ? "自主意识较强，遇事更倾向先按自己的节奏推进。"
        : isWeak(ctx)
          ? "对环境与他人反应更敏感，行动前往往先衡量支持是否足够。"
          : "进退相对均衡，既能坚持己见，也能根据条件调整。";
      return {
        title: "核心性格",
        conclusion: `${stem}日主生于${month}月，日主${ctx.analysis.strength.level}。${trait}`,
        evidence: [`日干${stem}，月支${month}。`, ctx.analysis.strength.conclusion],
        analysis: [`现实中表现为：${trait}`],
        caution: []
      };
    }
  },
  {
    ruleId: "PS-HIGH-002",
    domain: "personality",
    priority: "high",
    themeKey: "ps-think",
    match: (ctx) => godCount(ctx, ["正印", "偏印", "食神", "伤官"]) >= 2 && (ctx.analysis.strength.deLing || ctx.analysis.strength.rooted),
    render: (ctx) => {
      const yin = godCount(ctx, ["正印", "偏印"]);
      const shi = godCount(ctx, ["食神", "伤官"]);
      const conclusion = yin >= shi
        ? "思维更偏吸收、归纳与内证，先求理解再表达。"
        : "思维更偏输出、联想与外化，想法形成后较愿意说出来。";
      return {
        title: "思维方式",
        conclusion,
        evidence: [`印星合计 ${yin}，食伤合计 ${shi}。`, `日主${ctx.analysis.strength.level}，月令参与判断。`],
        analysis: ["这一判断同时看印星、食伤与日主能否承载，不单凭一个十神定性格。"],
        caution: []
      };
    }
  },
  {
    ruleId: "PS-HIGH-003",
    domain: "personality",
    priority: "high",
    themeKey: "ps-decide",
    match: (ctx) => (revealedGod(ctx, ["正官", "七杀"]) || revealedGod(ctx, ["正财", "偏财"])) && Boolean(ctx.analysis.strength.level),
    render: (ctx) => {
      const guan = revealedGod(ctx, ["正官", "七杀"]);
      const conclusion = guan && isWeak(ctx)
        ? "决策时较容易感到规范或压力，重大选择会反复权衡后果。"
        : guan && isStrong(ctx)
          ? "面对规则与目标时较能扛压，决策更干脆，但仍需避免过刚。"
          : "决策更看实际得失与可执行性，不轻易被场面推动。";
      return {
        title: "决策习惯",
        conclusion,
        evidence: [
          guan ? "官杀在天干出现。" : "财星在天干出现。",
          `日主${ctx.analysis.strength.level}。`
        ],
        analysis: [conclusion],
        caution: []
      };
    }
  },
  {
    ruleId: "PS-MED-004",
    domain: "personality",
    priority: "medium",
    themeKey: "ps-act",
    match: (ctx) => godCount(ctx, ["比肩", "劫财", "食神", "伤官"]) >= 2,
    render: (ctx) => ({
      title: "行为处事",
      conclusion: isStrong(ctx)
        ? "处事主动，愿意自己扛事，合作时也希望保有主导。"
        : "处事较谨慎，先观察局势，再决定是否出手。",
      evidence: [`比劫食伤合计 ${godCount(ctx, ["比肩", "劫财", "食神", "伤官"])}。`, `日主${ctx.analysis.strength.level}。`],
      analysis: ["行为倾向由日主力量与泄耗是否通畅共同决定。"],
      caution: []
    })
  },
  {
    ruleId: "PS-HIGH-005",
    domain: "personality",
    priority: "high",
    themeKey: "ps-relation",
    match: (ctx) => godCount(ctx, ["比肩", "劫财", "正官", "正印"]) >= 1 && ctx.analysis.structure.keyRelations.length >= 0,
    render: (ctx) => ({
      title: "人际关系",
      conclusion: godCount(ctx, ["比肩", "劫财"]) >= 2
        ? "与同辈互动频繁，既有互助，也容易出现立场相持。"
        : "人际上更看重可信与边界，关系推进通常不快。",
      evidence: [`比劫 ${godCount(ctx, ["比肩", "劫财"])}，官星 ${godCount(ctx, ["正官", "七杀"])}。`],
      analysis: [ctx.analysis.structure.contradiction],
      caution: []
    })
  },
  {
    ruleId: "PS-HIGH-006",
    domain: "personality",
    priority: "high",
    themeKey: "ps-advantage",
    match: (ctx) => ctx.analysis.strength.rooted || revealedGod(ctx, ["食神", "正印", "正官"]),
    render: (ctx) => ({
      title: "主要优势",
      conclusion: revealedGod(ctx, ["食神", "伤官"]) && isStrong(ctx)
        ? "日主有根又能泄秀，优势在把想法做成具体成果。"
        : ctx.analysis.strength.rooted
          ? "日主通根，遇压时较能稳住，不容易被一时得失打乱。"
          : "有印或官透出时，优势在学习承接与按规则完成事务。",
      evidence: [ctx.analysis.strength.factors.find((item) => item.key === "root")?.detail || "", `日主${ctx.analysis.strength.level}。`],
      analysis: ["优势判断回到通根、透干与日主能否任泄，不写成空泛赞美。"],
      caution: []
    })
  },
  {
    ruleId: "PS-MED-007",
    domain: "personality",
    priority: "medium",
    themeKey: "ps-short",
    match: (ctx) => isStrong(ctx) || isWeak(ctx) || ctx.analysis.structure.keyRelations.some((item) => item.type === "冲"),
    render: (ctx) => ({
      title: "潜在不足",
      conclusion: isStrong(ctx)
        ? "气势偏旺时，容易坚持己见，忽略缓冲。"
        : isWeak(ctx)
          ? "日主偏弱时，容易在压力下犹豫，或过度依赖外部支持。"
          : "冲克明显时，情绪与安排容易被突发变动打断。",
      evidence: [ctx.analysis.strength.conclusion, ctx.analysis.structure.contradiction],
      analysis: ["不足只描述倾向，不写成不可改变的人格缺陷。"],
      caution: []
    })
  }
];
