/**
 * 展示辅助。真实分析在 analyzer.ts，报告在 report-engine.ts。
 * 保留少量格式化函数，供结果页与打印页复用。
 */
import { formatShichen } from "./core";
import { formatBirthplace } from "./location";
import type { BaziChartResult, BaziProfile } from "./types";

export function formatProfileTime(profile: BaziProfile) {
  if (profile.hourUnknown) return "时辰不详，时柱未提供";
  return formatShichen(profile.shichen, profile.hourUnknown);
}

export function formatProfilePlace(profile: BaziProfile) {
  return formatBirthplace(profile.location);
}

export function pillarSummary(chart: BaziChartResult) {
  const hour = chart.pillars.hour ? `${chart.pillars.hour.stem}${chart.pillars.hour.branch}` : "未提供";
  return `${chart.pillars.year.stem}${chart.pillars.year.branch} ${chart.pillars.month.stem}${chart.pillars.month.branch} ${chart.pillars.day.stem}${chart.pillars.day.branch} ${hour}`;
}
