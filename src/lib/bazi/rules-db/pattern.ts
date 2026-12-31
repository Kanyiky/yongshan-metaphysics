import type { BaziRule } from "./types";

export const patternRules: BaziRule[] = [
  {
    ruleId: "PT-CORE-001",
    domain: "pattern",
    priority: "core",
    themeKey: "pattern-judgement",
    match: (ctx) => Boolean(ctx.analysis.pattern.status),
    render: (ctx) => ({
      title: "格局判断",
      conclusion: ctx.analysis.pattern.conclusion,
      evidence: ctx.analysis.pattern.evidence,
      analysis: [
        `取格状态：${ctx.analysis.pattern.status}。`,
        ctx.analysis.pattern.forming.join("") || "成格入口尚未齐备。",
        ctx.analysis.pattern.breaking.join("") || "未见必须单列的破格因素。",
        ctx.analysis.pattern.rescue.join("") || "暂无需要单独写出的救应。"
      ],
      caution: ctx.analysis.pattern.established ? [] : ["条件不足时保持格局未定，不强行定格。"]
    })
  }
];
