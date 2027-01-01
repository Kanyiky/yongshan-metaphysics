/**
 * 五节短报告。只解释本次落宫与主题规则，不写成长篇命理文章。
 */
import { LEAP_MONTH_NOTE, NUMBER_CAST_NOTE, PALM_CONVENTION, ZI_HOUR_NOTE } from "./calculator";
import { topicPalaceRule } from "./rules/topics";
import type { ReportSection, XiaoliurenChart, XiaoliurenReport } from "./types";

export const XIAOLIUREN_BANNED_PHRASES = [
  "从传统命理来看",
  "需要结合实际情况",
  "整体来看有利也有不利",
  "具有一定的参考价值"
] as const;

export const XIAOLIUREN_EXTREME_PHRASES = [
  "死亡",
  "必然灾祸",
  "一定成功",
  "必然成功",
  "必死",
  "大凶必死"
] as const;

function assertClean(text: string) {
  for (const phrase of XIAOLIUREN_BANNED_PHRASES) {
    if (text.includes(phrase)) throw new Error(`报告含有禁用套话：${phrase}`);
  }
  for (const phrase of XIAOLIUREN_EXTREME_PHRASES) {
    if (text.includes(phrase)) throw new Error(`报告含有极端论断：${phrase}`);
  }
  return text;
}

function section(id: ReportSection["id"], title: string, paragraphs: string[]): ReportSection {
  paragraphs.forEach(assertClean);
  return { id, title, paragraphs };
}

function askedLine(chart: XiaoliurenChart) {
  if (chart.questionCheck.topicOnlyMode) {
    return `占问主题：${chart.topicLabel}。具体问题未填写，本次按该主题作简要解读。`;
  }
  return `占问主题：${chart.topicLabel}。具体问题：${chart.questionCheck.question}`;
}

function castingParagraphs(chart: XiaoliurenChart) {
  if (chart.cast.method === "time") {
    const lines = [
      `起课方式：时间起课。`,
      `起课时间：${chart.cast.solarText} ${chart.cast.clockText}，对应${chart.cast.lunarText}，时辰为${chart.cast.shichen.name}（序号${chart.cast.shichen.number}，${chart.cast.shichen.range}）。`,
      askedLine(chart),
      `${PALM_CONVENTION}${ZI_HOUR_NOTE}${LEAP_MONTH_NOTE}`
    ];
    if (chart.cast.leapMonthUsed) {
      lines.push(`本次为闰月，月宫按本月份 ${chart.cast.lunar.month} 月计数。`);
    }
    return lines;
  }
  return [
    `起课方式：数字起课。`,
    `三数依次为 ${chart.cast.numbers.join("、")}。`,
    askedLine(chart),
    `${PALM_CONVENTION}${NUMBER_CAST_NOTE}`
  ];
}

function resultParagraphs(chart: XiaoliurenChart) {
  const palace = chart.finalPalace;
  const role = chart.method === "time" ? "时宫" : "第三次落宫";
  return [
    `最终落宫为${palace.name}，这是本次${role}，也是主要判断依据。`,
    `${palace.imagery}`,
    `五行取象：${palace.element}。${palace.elementNote}`,
    `六神对照：${palace.spirit}。${palace.spiritNote}`
  ];
}

function processParagraphs(chart: XiaoliurenChart) {
  const [first, second, third] = chart.steps;
  if (chart.method === "time") {
    return [
      `时间起课按月、日、时三步走：月宫看背景，日宫看过程，时宫看最终落点。`,
      `月宫落${first.name}，取农历${first.countValue}月，说明事情开端的底色。`,
      `日宫落${second.name}，从月宫起日，说明中间如何展开。`,
      `时宫落${third.name}，从日宫起时，本次以此时宫为断。过程为${chart.processSummary}。`
    ];
  }
  return [
    `数字起课不按月、日、时命名，只记录三次数数的落宫。`,
    `第一次从大安起数 ${first.countValue}，落${first.name}。`,
    `第二次从${first.name}起数 ${second.countValue}，落${second.name}。`,
    `第三次从${second.name}起数 ${third.countValue}，落${third.name}，作为最终落点。过程为${chart.processSummary}。`
  ];
}

function topicParagraphs(chart: XiaoliurenChart) {
  const rule = topicPalaceRule(chart.topic, chart.finalPalace.index);
  const lines = [
    `按「${chart.topicLabel}」主题看最终落宫${chart.finalPalace.name}：${rule.interpretation}`,
    `有利倾向：${chart.finalPalace.favorable}`,
    `需要留意：${chart.finalPalace.unfavorable}`,
    `不宜直接下结论的地方：${chart.finalPalace.unsuitableConclusion}`
  ];
  if (!chart.questionCheck.topicOnlyMode) {
    lines.push(`对照所问「${chart.questionCheck.question}」，先看最终落宫给出的趋向，再核对手头已经掌握的事实。`);
  }
  return lines;
}

function adviceParagraphs(chart: XiaoliurenChart) {
  const rule = topicPalaceRule(chart.topic, chart.finalPalace.index);
  return [
    rule.advice,
    `适合关注：${chart.finalPalace.suitableFocus}`
  ];
}

export function buildXiaoliurenReport(chart: XiaoliurenChart): XiaoliurenReport {
  const sections: ReportSection[] = [
    section("01", "起课信息", castingParagraphs(chart)),
    section("02", "落宫结果", resultParagraphs(chart)),
    section("03", "过程变化", processParagraphs(chart)),
    section("04", "事项解读", topicParagraphs(chart)),
    section("05", "参考建议", adviceParagraphs(chart))
  ];

  const headline = `最终落宫 ${chart.finalPalace.name}`;
  const headlineNote = chart.finalPalace.imagery;
  const plainText = [
    headline,
    headlineNote,
    chart.processSummary,
    ...sections.flatMap((item) => [`${item.id} ${item.title}`, ...item.paragraphs])
  ].join("\n");
  assertClean(plainText);

  return {
    headline,
    headlineNote,
    method: chart.method,
    finalPalaceName: chart.finalPalace.name,
    sections,
    plainText
  };
}

export function reportHasBannedPhrase(report: XiaoliurenReport) {
  return XIAOLIUREN_BANNED_PHRASES.some((phrase) => report.plainText.includes(phrase));
}

export function reportHasExtremePhrase(report: XiaoliurenReport) {
  return XIAOLIUREN_EXTREME_PHRASES.some((phrase) => report.plainText.includes(phrase));
}

export function reportCharCount(report: XiaoliurenReport) {
  return report.plainText.replace(/\s+/g, "").length;
}
