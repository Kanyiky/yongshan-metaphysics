import { buildDisplayModel, BAZI_DISPLAY_DISCLAIMER } from "./analysis";
import { PENDING_RULES } from "./rules";
import type { BaziChartResult, BaziProfile, BaziReport, ReportChapter } from "./types";

export const REPORT_DISCLAIMER = BAZI_DISPLAY_DISCLAIMER;

function chapter(
  id: string,
  title: string,
  conclusion: string,
  evidence: string[],
  theory: string[],
  analysis: string[],
  relations: string[]
): ReportChapter {
  return { id, title, conclusion, evidence, theory, analysis, relations };
}

export function generateBaziReport(profile: BaziProfile, chart: Omit<BaziChartResult, "report">): BaziReport {
  const full = { ...chart, report: { chapters: [], disclaimer: REPORT_DISCLAIMER, limitations: [] } } as BaziChartResult;
  const model = buildDisplayModel(profile, full);
  const hourLimit = chart.hourUnknown
    ? "因出生时辰不详，时柱未提供，相关分析标明资料缺失。"
    : "时柱已列入当前命盘。";

  const chapters: ReportChapter[] = [
    chapter("01", "命盘总览", model.overview.coreFeature, [
      `称呼：${model.overview.name}`,
      `日期：${model.overview.dateText}`,
      `时辰：${model.overview.timeText}`,
      `日主：${model.overview.dayMaster}`
    ], [model.demoNote], [hourLimit], ["总览与后文章节共用同一份命盘。"]),
    chapter("02", "四柱排盘", "四柱表列出天干、十神、地支、藏干、藏干十神、纳音与十二长生。", [
      `${model.pillars.year.stem}${model.pillars.year.branch}`,
      `${model.pillars.month.stem}${model.pillars.month.branch}`,
      `${model.pillars.day.stem}${model.pillars.day.branch}`,
      model.pillars.hour ? `${model.pillars.hour.stem}${model.pillars.hour.branch}` : "时柱未提供"
    ], ["十二长生按通行阴阳顺逆表查阅。"], [hourLimit], ["点击干支可阅读取象，不改变排盘结果。"]),
    chapter("03", "五行结构", "表层数量、藏干分布与综合力量参考值分开列出。", model.wuxingRows.map((item) => `${item.name}表层${item.surface}，藏干${item.hidden}，参考值${item.reference}`), [chart.wuxingStrengthNote], ["数量最多不等于最旺。"], ["五行来源可回到四柱表核对。"]),
    chapter("04", "十神分布", "十神以日主为参照，列出位置、透干与藏干。", model.tenGods.filter((item) => item.count > 0).map((item) => `${item.name}${item.count}`), ["十神只说明与日主的生克阴阳关系。"], [hourLimit], ["十神章与四柱表一致。"]),
    chapter("05", "日主旺衰", model.strength.conclusion, model.strength.items.map((item) => `${item.label}：${item.value}`), model.strength.evidence, ["结论与依据分开阅读。"], ["旺衰规则待确认。"]),
    chapter("06", "格局分析", model.pattern.name, model.pattern.evidence, [model.pattern.monthRelation], model.pattern.factors, [model.pattern.special]),
    chapter("07", "干支关系", model.relations.length ? `共记录 ${model.relations.length} 条关系。` : "当前命盘未检出需要列出的干支关系。", model.relations.map((item) => item.detail), ["合化与刑冲有力与否仍待旺衰规则。"], [hourLimit], ["关系清单与四柱干支一致。"]),
    chapter("08", "喜用神分析", model.xiyong.conclusion.note, model.xiyong.layers.map((item) => `${item.id} ${item.title}：${item.direction}`), ["扶抑、调候、通关、病药分列。"], ["不强行给出唯一用神。"], ["取用结论待规则确认。"]),
    chapter("09", "人生领域分析", "八个领域均按结论、依据、解释、注意与建议组织。", model.domains.map((item) => item.title), ["健康一节只作五行文化参考。"], [hourLimit], ["全部领域共用同一命盘。"]),
    chapter("10", "大运详解", chart.dayunNote, chart.dayun.map((item) => `${item.ganzhi} ${item.startYear}-${item.endYear}`), ["大运顺逆与起运规则待确认。"], ["轴上干支为演示数据。"], ["大运十神仍以当前日主为参照。"]),
    chapter("11", "流年分析", "流年与当前选中大运联动展示。", [model.overview.currentLiunian], ["流年干支在规则确认前不作岁运判断。"], [hourLimit], ["流年阅读回到原局与大运。"]),
    chapter("12", "综合命理总结", model.summary[0].body, model.summary.map((item) => item.title), ["总结语言保持克制。"], model.summary.map((item) => item.body), ["总结不超出前文已列依据。"]),
    chapter("13", "测算依据与规则说明", "已实现、部分实现与尚未实现的能力分开列出。", model.rules.implemented.map((item) => `${item.name}：${item.status}`), PENDING_RULES.map((rule) => `${rule.name}：${rule.note}`), [model.rules.historyNote], [REPORT_DISCLAIMER])
  ];

  return {
    chapters,
    disclaimer: REPORT_DISCLAIMER,
    limitations: [
      model.demoNote,
      hourLimit,
      ...PENDING_RULES.map((rule) => `${rule.name}：${rule.note}`)
    ]
  };
}

export function reportPlainText(report: BaziReport) {
  return report.chapters
    .map((chapterItem) => {
      return [
        `${chapterItem.id} ${chapterItem.title}`,
        `本章结论：${chapterItem.conclusion}`,
        `命盘依据：${chapterItem.evidence.join(" ")}`,
        `相关传统理论：${chapterItem.theory.join(" ")}`,
        `具体分析：${chapterItem.analysis.join(" ")}`,
        `与其他命盘信息的关联：${chapterItem.relations.join(" ")}`
      ].join("\n");
    })
    .join("\n\n");
}
