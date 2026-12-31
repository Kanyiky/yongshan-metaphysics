import type { BaziRule } from "./types";

export const structureRules: BaziRule[] = [
  {
    ruleId: "JG-CORE-001",
    domain: "structure",
    priority: "core",
    themeKey: "structure-core",
    match: (ctx) => Boolean(ctx.analysis.structure.summary),
    render: (ctx) => ({
      title: "命局结构",
      conclusion: ctx.analysis.structure.summary,
      evidence: ctx.analysis.structure.evidence,
      analysis: [
        ctx.analysis.structure.combinations.join("") || "当前未见必须单独强调的十神混杂。",
        ctx.analysis.structure.flow,
        ctx.analysis.structure.contradiction
      ],
      caution: []
    })
  },
  {
    ruleId: "JG-HIGH-002",
    domain: "structure",
    priority: "high",
    themeKey: "structure-relations",
    match: (ctx) => ctx.analysis.structure.keyRelations.length > 0,
    render: (ctx) => ({
      title: "关键刑冲合会",
      conclusion: `对命局结构影响较明显的关系共 ${ctx.analysis.structure.keyRelations.length} 条。`,
      evidence: ctx.analysis.structure.keyRelations.map((item) => item.detail),
      analysis: ctx.analysis.structure.keyRelations.map((item) => `${item.detail}${item.reason}`),
      caution: ["未列入的害、破或远隔关系，不作为本章重点。"]
    })
  },
  {
    ruleId: "JG-MED-003",
    domain: "structure",
    priority: "medium",
    themeKey: "structure-quiet",
    match: (ctx) => ctx.analysis.structure.keyRelations.length === 0,
    render: (ctx) => ({
      title: "干支关系相对平稳",
      conclusion: "月令与日支未见足以改写结构的冲刑合会，分析回到月令与日主力量。",
      evidence: ["关键关系筛选后为空。"],
      analysis: [ctx.analysis.structure.flow],
      caution: []
    })
  }
];
