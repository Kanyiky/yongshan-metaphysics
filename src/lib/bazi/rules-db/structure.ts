import type { BaziRule } from "./types";

export const structureRules: BaziRule[] = [
  {
    ruleId: "JG-CORE-001",
    domain: "structure",
    priority: "core",
    themeKey: "structure-core",
    match: (ctx) => Boolean(ctx.analysis.structure.summary),
    render: (ctx) => {
      const keys = ctx.analysis.structure.keyRelations.slice(0, 3).map((item) => item.detail).join("");
      const text = keys
        ? `${ctx.analysis.structure.summary}${keys}`
        : `${ctx.analysis.structure.summary}月令与日支未见足以改写结构的冲刑合会。`;
      return {
        title: "命局结构",
        conclusion: text,
        paragraphs: [text],
        evidence: ctx.analysis.structure.evidence,
        analysis: [text],
        caution: []
      };
    }
  },
  {
    ruleId: "JG-HIGH-002",
    domain: "structure",
    priority: "high",
    themeKey: "structure-relations",
    match: (ctx) => ctx.analysis.structure.keyRelations.length > 0,
    render: (ctx) => {
      const text = ctx.analysis.structure.keyRelations.slice(0, 3).map((item) => item.detail).join("");
      return { title: "关键干支关系", conclusion: text, paragraphs: [text], evidence: ctx.analysis.structure.keyRelations.map((item) => item.detail), analysis: [text], caution: [] };
    }
  }
];
