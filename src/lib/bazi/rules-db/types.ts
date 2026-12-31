import type { BaziAnalysis, BaziChartResult, BaziProfile, RenderedRule, RuleDomain, RulePriority } from "../types";

export type RuleContext = {
  profile: BaziProfile;
  chart: Omit<BaziChartResult, "report" | "analysis"> & { analysis: BaziAnalysis };
  analysis: BaziAnalysis;
  usedThemes: Set<string>;
};

export type BaziRule = {
  ruleId: string;
  domain: RuleDomain;
  priority: RulePriority;
  themeKey: string;
  match: (ctx: RuleContext) => boolean;
  render: (ctx: RuleContext) => Omit<RenderedRule, "ruleId" | "domain" | "priority" | "themeKey">;
};

export function godCount(ctx: RuleContext, names: string[]) {
  return names.reduce((sum, name) => sum + (ctx.chart.tenGods.find((item) => item.name === name)?.count || 0), 0);
}

export function revealedGod(ctx: RuleContext, names: string[]) {
  const pillars = [ctx.chart.pillars.year, ctx.chart.pillars.month, ctx.chart.pillars.hour].filter(Boolean);
  return pillars.some((pillar) => names.includes(pillar!.stemTenGod));
}

export function isStrong(ctx: RuleContext) {
  return ctx.analysis.strength.level === "偏旺" || ctx.analysis.strength.level === "中和偏旺";
}

export function isWeak(ctx: RuleContext) {
  return ctx.analysis.strength.level === "偏弱" || ctx.analysis.strength.level === "中和偏弱";
}

export function powerOf(ctx: RuleContext, key: string) {
  return ctx.analysis.wuxingPower.find((item) => item.key === key)?.power || 0;
}
