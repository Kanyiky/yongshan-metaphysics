/**
 * 五章阅读报告。按实际卦盘事实组织语句，跨章去重，首次术语附白话。
 */
import { topicLabel } from "./topics";
import type {
  AnalysisResult,
  CalendarSnapshot,
  ChartLine,
  Hexagram,
  LiuyaoReading,
  LiuyaoReport,
  QuestionAcceptance,
  ReportChapter,
  TopicId
} from "./types";

export const LIUYAO_REPORT_VERSION = "liuyao-report-1.0.0";
export const LIUYAO_REPORT_DISCLAIMER =
  "以上内容依据京房八宫、纳甲、六亲、世应、月建日辰与动变等传统规则整理，仅供传统文化研究参考，不构成对现实事件的确定性预测。健康相关内容不作医疗诊断。";

const GLOSSARY: Record<string, string> = {
  用神: "用神指这次所问之事对应的那一类六亲，例如问事业多看官鬼。",
  世爻: "世爻代表问卦的一方自己。",
  应爻: "应爻代表对方、环境或所对之事。",
  月建: "月建是按节气划分的当月地支，用来衡量爻的旺衰。",
  日辰: "日辰是起卦当天的日支，能生克冲合卦中之爻。",
  旬空: "旬空是日柱所在旬中轮空的两个地支，表示眼下不易落实。",
  月破: "月破是被当月月建冲到的地支，力量受伤。",
  伏神: "伏神是本卦缺少的六亲，藏在本宫卦对应爻位之下。",
  动爻: "动爻是老阴或老阳，会变成相反阴阳并装出变爻。",
  六亲: "六亲是以本卦宫五行为基准，给各爻定出的父母、兄弟、子孙、妻财、官鬼。"
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function uniqueParagraphs(paragraphs: string[], seen: Set<string>) {
  const kept: string[] = [];
  for (const raw of paragraphs) {
    const text = raw.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const key = text.replace(/[，。；、\s]/g, "");
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(text);
  }
  return kept;
}

function withGlossary(text: string, used: Set<string>) {
  let next = text;
  for (const [term, explain] of Object.entries(GLOSSARY)) {
    if (next.includes(term) && !used.has(term)) {
      used.add(term);
      next = `${next}（${explain}）`;
      break;
    }
  }
  return next;
}

function askedLabel(questionCheck: QuestionAcceptance, topic: TopicId) {
  if (questionCheck.topicOnlyMode) return `${topicLabel(topic)}这一主题`;
  return `「${questionCheck.question}」`;
}

function topicFocus(topic: TopicId) {
  if (topic === "career" || topic === "job") return "职责、职位与能否推进";
  if (topic === "wealth") return "款项、收入与得失";
  if (topic === "love" || topic === "marriage") return "双方关系与回应";
  if (topic === "study") return "文书、考试与准备";
  if (topic === "cooperation") return "双方配合与分工";
  if (topic === "travel") return "行程安排与路上条件";
  if (topic === "health") return "传统病象参考，不是诊断";
  if (topic === "find") return "寻人或寻物的线索";
  return "所问之事本身";
}

function movingSummary(analysis: AnalysisResult) {
  if (!analysis.moving.length) return "本卦无动爻，局面以静爻和日月作用为主。";
  return analysis.moving
    .map((item) => `${item.positionName}${item.originalRelative}${item.originalBranch}化${item.changedBranch}${item.tags.length ? `，见${item.tags.join("、")}` : ""}`)
    .join("；");
}

function usefulSummary(analysis: AnalysisResult) {
  if (analysis.useful.unresolved) {
    return `用神候选为${analysis.useful.candidates.map((item) => item.relative).join("、")}，目前不能唯一确定。`;
  }
  if (!analysis.useful.primary) return "本次以世爻为自身观察，不强行指定单一用神。";
  const primary = analysis.useful.primary;
  if (primary.hidden) return `主用神取${primary.relative}，本卦不现，已查伏神。`;
  return `主用神取${primary.relative}，见于${primary.positions.map((item) => ["", "初爻", "二爻", "三爻", "四爻", "五爻", "上爻"][item]).join("、")}。`;
}

export function buildReport(reading: Omit<LiuyaoReading, "report">): LiuyaoReport {
  const seen = new Set<string>();
  const glossaryUsed = new Set<string>();
  const { ben, bian, palace, calendar, analysis, questionCheck, input, chart, hidden } = reading;
  const questionLine = questionCheck.topicOnlyMode
    ? `用户问题：未填写具体事件，仅选择主题「${topicLabel(input.topic)}」。当前未填写具体事件，仅就所选主题给出概括性参考，不针对特定处境。`
    : `用户问题：${questionCheck.question}`;

  const chapter1 = uniqueParagraphs(
    [
      `起卦方式：${input.method === "coins" ? "三枚铜钱摇卦" : "手动录入"}`,
      `起卦时间：${calendar.solar.year}年${calendar.solar.month}月${calendar.solar.day}日 ${pad(calendar.solar.hour)}:${pad(calendar.solar.minute)}（${calendar.timeZone}），对应${calendar.lunarText}`,
      `干支核对：年${calendar.yearGanZhi}，月建${calendar.monthBranch}（${calendar.monthJie}后），日${calendar.dayGanZhi}，时${calendar.hourGanZhi}。时柱只作记录。`,
      `旬空：${calendar.xun}旬空${calendar.voidBranches.join("、")}。月破：${calendar.monthBreak}。二者分开计算。`,
      questionLine,
      `本卦：${ben.fullName}，属${palace.palaceName}${palace.palaceElement}，${palace.rank}。世爻在${chart.find((line) => line.shi)?.positionName}，应爻在${chart.find((line) => line.ying)?.positionName}。`,
      reading.movingPositions.length
        ? `变卦：${bian.fullName}。动爻：${reading.movingPositions.map((item) => chart[item - 1].positionName).join("、")}。`
        : `本卦无动爻，不变卦。`,
      `卦辞对照：${ben.judgment}`,
      ben.lineTextsStatus === "unverified-missing" ? "六爻爻辞尚未完成本地核对，本版不展示未核对原文。" : ""
    ],
    seen
  ).map((text) => withGlossary(text, glossaryUsed));

  const conflictLead = analysis.conflicts.length
    ? "条件相互牵制，暂不宜作单一结论。"
    : `就${askedLabel(questionCheck, input.topic)}来看，整体趋向偏${analysis.trend}。`;

  const chapter2 = uniqueParagraphs(
    [
      conflictLead,
      usefulSummary(analysis),
      `世应关系：${analysis.shiYing.relation}。世爻为${analysis.shiYing.shi.relative}${analysis.shiYing.shi.ganZhi}，应爻为${analysis.shiYing.ying.relative}${analysis.shiYing.ying.ganZhi}。`,
      movingSummary(analysis),
      ...analysis.conflicts,
      analysis.useful.notes[0] || ""
    ],
    seen
  ).map((text) => withGlossary(text, glossaryUsed));

  const keyLines = analysis.strengths
    .filter((item) => item.moving || item.void || item.monthBroken || analysis.useful.primary?.positions.includes(item.position) || chart[item.position - 1].shi)
    .slice(0, reading.movingPositions.length > 2 ? 6 : 4);

  const chapter3 = uniqueParagraphs(
    [
      `本卦六亲以${palace.palaceName}${palace.palaceElement}为基准。变爻六亲仍用此宫，不改用变卦所属宫。`,
      ...keyLines.map((item) => item.summary),
      hidden.length
        ? `伏神：${hidden.map((item) => `${item.positionName}伏${item.ganZhi}${item.relative}，飞神${item.flyingGanZhi}${item.flyingRelative}，${item.relation}`).join("；")}。`
        : "",
      analysis.branchRelations.filter((item) => item.kind === "三合" || item.kind === "半合").map((item) => item.note).join("；"),
      ...analysis.moving.flatMap((item) => item.notes.slice(0, 2)),
      "六神只作取象辅助，不单独决定吉凶。"
    ],
    seen
  ).map((text) => withGlossary(text, glossaryUsed));

  const usefulHits = analysis.ruleHits.filter((item) => item.priority !== "assist").slice(0, 5);
  const chapter4 = uniqueParagraphs(
    [
      `本次只围绕${topicLabel(input.topic)}来看，重点是${topicFocus(input.topic)}。`,
      questionCheck.topicOnlyMode
        ? `因为没有具体问题，下面只按${topicLabel(input.topic)}的常见取用说明，范围有限。`
        : `所问「${questionCheck.question}」会对照用神、世应和动变来说明。`,
      usefulSummary(analysis),
      ...usefulHits.map((item) => item.text),
      input.topic === "health" ? "若身体不适，应以专业医疗意见为准，此处不作诊断或用药建议。" : "",
      input.topic === "career" || input.topic === "job"
        ? "事业或求职还要看自身世爻能否承事，以及父母文书是否到位。"
        : "",
      input.topic === "wealth" ? "财运还要看子孙是否生财、兄弟是否劫财。" : "",
      input.topic === "love" || input.topic === "marriage" ? "感情婚姻还要看世应是否相合或相冲，以及对方位置是否有气。" : "",
      input.topic === "study" ? "学业还要看父母文书是否得生，官鬼是否形成压力。" : "",
      input.topic === "cooperation" ? "合作以世应为主，再看兄弟是否同心、财与文书是否清楚。" : ""
    ],
    seen
  ).map((text) => withGlossary(text, glossaryUsed));

  const chapter5 = uniqueParagraphs(
    [
      analysis.conflicts.length
        ? "综合来看，有利与不利条件同时存在，宜先处理最明显的牵制，再决定是否推进。"
        : `综合来看，事情趋向${analysis.trend}，但仍须对照现实条件，不能把单一生克当成最终结果。`,
      usefulSummary(analysis),
      reading.movingPositions.length
        ? "有动爻时，先看动爻是否回头生克、化空化破，再决定下一步。"
        : "无动爻时，先看用神和世爻在月日下是否有气。",
      "建议把报告当作传统文化参考，重要决定仍需结合事实、时间和可执行的准备。",
      ...analysis.limitations.slice(0, 2)
    ],
    seen
  ).map((text) => withGlossary(text, glossaryUsed));

  const chapters: ReportChapter[] = [
    { id: "01", title: "卦象总览", paragraphs: chapter1 },
    { id: "02", title: "核心判断", paragraphs: chapter2 },
    { id: "03", title: "关键卦象解析", paragraphs: chapter3 },
    { id: "04", title: "具体事项分析", paragraphs: chapter4 },
    { id: "05", title: "综合结论与建议", paragraphs: chapter5 }
  ];

  return {
    version: LIUYAO_REPORT_VERSION,
    chapters,
    disclaimer: LIUYAO_REPORT_DISCLAIMER,
    glossaryUsed: [...glossaryUsed]
  };
}

export function reportPlainText(report: LiuyaoReport) {
  return report.chapters.map((chapter) => `${chapter.id} ${chapter.title}\n${chapter.paragraphs.join("\n")}`).join("\n\n");
}

export function chartPlainLines(chart: ChartLine[], calendar: CalendarSnapshot, ben: Hexagram) {
  return chart
    .slice()
    .reverse()
    .map((line) => {
      const marks = [line.shi ? "世" : "", line.ying ? "应" : "", line.moving ? "动" : ""].filter(Boolean).join("");
      return `${line.positionName} ${line.spirit} ${line.relative} ${line.ganZhi}${line.yinYang}${marks ? ` ${marks}` : ""}${
        line.moving ? ` → ${line.changedGanZhi}${line.changedRelative}` : ""
      }`;
    })
    .concat([
      `${ben.fullName}`,
      `月建${calendar.monthBranch} 日辰${calendar.dayGanZhi} 旬空${calendar.voidBranches.join("")} 月破${calendar.monthBreak}`
    ]);
}
