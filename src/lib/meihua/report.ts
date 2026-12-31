/**
 * 报告模块。六章各自承担不同信息，不套用固定四段标签，也不跨章复述同一句。
 */
import { topicLabel } from "./casting";
import { matchRules } from "./rules-db";
import { TOPIC_FOCUS } from "./rules-db/topics";
import type { AnalysisResult, CastDetail, Hexagram, MeihuaReading, MeihuaReport, ReportChapter, TopicId } from "./types";

export const MEIHUA_REPORT_DISCLAIMER =
  "以上内容依据传统梅花易数体用、互变与四时旺衰规则整理，仅供传统文化研究参考，不构成对现实事件的确定性预测。";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function yaoText(lines: readonly number[]) {
  return lines.map((yao, index) => `${["初", "二", "三", "四", "五", "上"][index]}${yao === 1 ? "阳" : "阴"}`).join("、");
}

function chapter(id: ReportChapter["id"], title: string, paragraphs: string[]): ReportChapter {
  return { id, title, paragraphs: uniqueParagraphs(paragraphs) };
}

function uniqueParagraphs(paragraphs: string[]) {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const paragraph of paragraphs) {
    const text = paragraph.trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    result.push(text);
  }
  return result;
}

function ruleTexts(reading: Omit<MeihuaReading, "report">, domains: string[]) {
  const matched = matchRules({
    topic: reading.input.topic,
    question: reading.input.question,
    cast: reading.cast,
    upper: reading.upper,
    lower: reading.lower,
    ben: reading.ben,
    hu: reading.hu,
    bian: reading.bian,
    change: reading.change,
    tiYong: reading.analysis.tiYong,
    analysis: reading.analysis
  });
  return matched.filter((item) => domains.includes(item.domain)).map((item) => item.text);
}

function castingChapter(cast: CastDetail, topic: TopicId, question: string): string[] {
  if (cast.method === "time") {
    const solar = `${cast.solar.year}年${cast.solar.month}月${cast.solar.day}日 ${pad(cast.solar.hour)}:${pad(cast.solar.minute)}`;
    const zi = cast.ziHourCrossed ? "本次时刻落在夜子时，农历日已按次日取用。" : "本次时刻未触发夜子时跨日。";
    return [
      `起卦方式为时间起卦。公历时刻按 ${cast.timeZone} 记为 ${solar}。`,
      `换算后参与计算的是${cast.lunarText}，年支${cast.yearZhi}（数${cast.yearZhiNumber}），时支${cast.hourZhi}（数${cast.hourZhiNumber}）。${zi}`,
      `上卦之和为年支数加农历月加农历日，得 ${cast.upperSum}，除八余数取 ${cast.upperNumber}。下卦之和再加时支数，得 ${cast.lowerSum}，除八余数取 ${cast.lowerNumber}。动爻以同一总和除六，余数取 ${cast.movingLine}。`,
      `本次主题为${topicLabel(topic)}${question.trim() ? `，具体问题写作「${question.trim()}」` : ""}。`
    ];
  }
  return [
    `起卦方式为数字起卦。原始输入依次为 ${cast.raw.n1}、${cast.raw.n2}、${cast.raw.n3}。`,
    `第一数除八取上卦，余数按 ${cast.upperNumber} 计；第二数除八取下卦，余数按 ${cast.lowerNumber} 计；第三数除六取动爻，余数按 ${cast.movingLine} 计。余数为零时，八卦取八、动爻取六。`,
    `数字本身不参与旺衰。旺衰仍按占问时刻 ${cast.timeZone} 的${cast.lunarText}判定。`,
    `本次主题为${topicLabel(topic)}${question.trim() ? `，具体问题写作「${question.trim()}」` : ""}。`
  ];
}

function overviewChapter(ben: Hexagram, hu: Hexagram, bian: Hexagram, movingLine: number): string[] {
  return [
    `本卦为${ben.fullName}，上${ben.upper.name}${ben.upper.symbol}、下${ben.lower.name}${ben.lower.symbol}。六爻自下而上为${yaoText(ben.lines)}。本卦表示当前整体卦象。`,
    `本卦卦辞：${ben.judgment}`,
    `互卦为${hu.fullName}，上${hu.upper.name}、下${hu.lower.name}，六爻为${yaoText(hu.lines)}。互卦取本卦中间四爻，用来观察事情的中间过程。`,
    `变卦为${bian.fullName}，由${["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"][movingLine - 1]}阴阳反转后重新识别，六爻为${yaoText(bian.lines)}。变卦表示动爻变化之后形成的结果卦象。`
  ];
}

function tiyongChapter(analysis: AnalysisResult): string[] {
  const { tiYong, tiStrength, yongStrength } = analysis;
  return [
    `${tiYong.ruleNote}`,
    `体卦是${tiYong.ti.name}${tiYong.ti.symbol}，五行属${tiYong.ti.element}，位于${tiYong.tiPosition === "upper" ? "上" : "下"}卦。用卦是${tiYong.yong.name}${tiYong.yong.symbol}，五行属${tiYong.yong.element}，位于${tiYong.yongPosition === "upper" ? "上" : "下"}卦。动爻为${tiYong.movingLineName}。`,
    `体用关系判定为${tiYong.relation}。这一关系只给出传统判断方向，还要结合旺衰与互变。`,
    `以农历${tiStrength.season}计，体卦${tiStrength.element}为${tiStrength.state}，用卦${yongStrength.element}为${yongStrength.state}。旺衰已经计入后续强弱判断。`
  ];
}

function changeChapter(analysis: AnalysisResult, hu: Hexagram, bian: Hexagram): string[] {
  return [
    `互卦${hu.fullName}中，体侧经卦为${analysis.huTiSide.name}${analysis.huTiSide.element}，与原体的关系是${analysis.huRelationToTi}；用侧经卦为${analysis.huYongSide.name}${analysis.huYongSide.element}，与原用的关系是${analysis.huRelationToYong}。`,
    `变卦${bian.fullName}中，体侧变为${analysis.bianTiSide.name}${analysis.bianTiSide.element}，对原体为${analysis.bianRelationToTi}；用侧变为${analysis.bianYongSide.name}${analysis.bianYongSide.element}，对原用为${analysis.bianRelationToYong}。`,
    analysis.shifts.map((item) => `从${item.from}看到${item.to}，属于${item.kind}。`).join(""),
    `互卦与变卦都不另立体用。原先的体卦、用卦身份保持到分析结束。`
  ];
}

function topicChapter(reading: Omit<MeihuaReading, "report">): string[] {
  const focus = TOPIC_FOCUS[reading.input.topic];
  const { analysis, ben, hu, bian } = reading;
  const asked = reading.input.question.trim();
  const paragraphs = [
    `围绕${focus.label}，本次只讨论${focus.focus}。`,
    asked ? `用户写下的问题是「${asked}」。解释仍回到本卦体用，不离开这个问题另起一套结论。` : `用户没有补写细节，因此只按${focus.label}主题说明条件，不补充未提供的情节。`,
    `就${focus.label}而言，本卦${ben.fullName}给出当前格局：体${analysis.tiYong.ti.name}、用${analysis.tiYong.yong.name}，关系为${analysis.tiYong.relation}。`,
    `中段看互卦${hu.fullName}，体侧${analysis.huTiSide.name}对原体为${analysis.huRelationToTi}。后段看变卦${bian.fullName}，体侧${analysis.bianTiSide.name}对原体为${analysis.bianRelationToTi}。`,
    `体卦在此时为${analysis.tiStrength.state}，用卦为${analysis.yongStrength.state}，所以${focus.label}上的推进力度要按这个强弱来读，不能只看卦名。`
  ];
  return paragraphs.filter((text) => focus.forbidden.every((word) => !text.includes(word)));
}

function summaryChapter(analysis: AnalysisResult, ben: Hexagram, hu: Hexagram, bian: Hexagram): string[] {
  const uncertainty = analysis.uncertainty.length
    ? analysis.uncertainty.join("")
    : "现有信息足以排出体用、互变与旺衰，但仍不能把传统判断写成必然结果。";
  return [
    `综合本卦${ben.fullName}、互卦${hu.fullName}、变卦${bian.fullName}，体用关系为${analysis.tiYong.relation}，体卦${analysis.tiStrength.state}、用卦${analysis.yongStrength.state}，趋势归纳为${analysis.trend}。`,
    `这个归纳同时用了生克方向和四时力量。若体克用而体卦囚死，不会写成一面倒的顺利；若用克体而用卦囚死，也不会写成毫无余地。`,
    uncertainty,
    `传统梅花易数提供的是象数推演框架。同一卦在不同问题上侧重点不同，最终仍需对照现实条件。`
  ];
}

export function buildReport(reading: Omit<MeihuaReading, "report">): MeihuaReport {
  const chapters: ReportChapter[] = [
    chapter("01", "起卦信息", castingChapter(reading.cast, reading.input.topic, reading.input.question)),
    chapter("02", "卦象总览", overviewChapter(reading.ben, reading.hu, reading.bian, reading.movingLine)),
    chapter("03", "体用分析", [...tiyongChapter(reading.analysis), ...ruleTexts(reading, ["tiyong", "season", "element", "moving", "ben"])]),
    chapter("04", "卦象变化", [...changeChapter(reading.analysis, reading.hu, reading.bian), ...ruleTexts(reading, ["hu", "bian", "change"])]),
    chapter("05", "事项分析", topicChapter(reading)),
    chapter("06", "综合判断", summaryChapter(reading.analysis, reading.ben, reading.hu, reading.bian))
  ];

  const seen = new Set<string>();
  for (const item of chapters) {
    item.paragraphs = item.paragraphs.filter((paragraph) => {
      if (seen.has(paragraph)) return false;
      seen.add(paragraph);
      return true;
    });
  }

  return { chapters, disclaimer: MEIHUA_REPORT_DISCLAIMER };
}

export function reportPlainText(report: MeihuaReport) {
  return report.chapters
    .map((item) => `${item.id} ${item.title}\n${item.paragraphs.join("\n")}`)
    .join("\n\n");
}
