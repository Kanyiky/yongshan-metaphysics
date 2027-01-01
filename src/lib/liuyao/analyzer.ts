/**
 * 六爻分析总装。按固定步骤汇总世应、旺衰、动变、用神与规则冲突。
 */
import { collectBranchRelations, isClash, isCombine } from "./branches";
import { LIUYAO_CONVENTIONS, LIUYAO_LIMITATIONS } from "./conventions";
import { analyzeMovingLines } from "./moving";
import { analyzeLineStrength } from "./strength";
import { topicLabel } from "./topics";
import { selectUsefulSpirit } from "./useful-spirit";
import { generates, overcomes, relationLabel } from "./wuxing";
import type {
  AnalysisResult,
  CalendarSnapshot,
  ChartLine,
  GenderHint,
  Hexagram,
  HiddenSpirit,
  QuestionAcceptance,
  RuleHit,
  TopicId
} from "./types";

function shiYingRelation(shi: ChartLine, ying: ChartLine) {
  if (isClash(shi.branch, ying.branch)) return "世应相冲";
  if (isCombine(shi.branch, ying.branch)) return "世应相合";
  const label = relationLabel(shi.element, ying.element);
  if (label === "比和") return "世应比和";
  if (label === "生") return "世来生应";
  if (label === "被生") return "应来生世";
  if (label === "克") return "世来克应";
  if (label === "被克") return "应来克世";
  return "世应关系待察";
}

function collectHits(options: {
  topic: TopicId;
  chart: ChartLine[];
  analysis: Omit<AnalysisResult, "ruleHits" | "conflicts" | "trend" | "conventions" | "limitations">;
}): { hits: RuleHit[]; conflicts: string[]; trend: AnalysisResult["trend"] } {
  const hits: RuleHit[] = [];
  const { useful, strengths, moving, shiYing } = options.analysis;
  const usefulLines = useful.primary
    ? options.chart.filter((line) => useful.primary?.positions.includes(line.position))
    : [];
  const usefulStrength = strengths.filter((item) => useful.primary?.positions.includes(item.position));

  if (useful.unresolved) {
    hits.push({
      id: "useful-unresolved",
      priority: "high",
      polarity: "mixed",
      text: "用神候选不止一个，当前条件不足以唯一确定。",
      evidence: useful.candidates.map((item) => item.relative)
    });
  }

  if (useful.primary?.hidden) {
    hits.push({
      id: "useful-hidden",
      priority: "high",
      polarity: "mixed",
      text: `主用神${useful.primary.relative}不上卦，需看伏神能否出现。`,
      evidence: ["hidden"]
    });
  }

  usefulStrength.forEach((item) => {
    if (item.monthBroken) {
      hits.push({
        id: `month-break-${item.position}`,
        priority: "high",
        polarity: "unfavorable",
        text: `${item.relative}临月破，当月力量受伤。`,
        evidence: [item.summary]
      });
    }
    if (item.void) {
      hits.push({
        id: `void-${item.position}`,
        priority: "high",
        polarity: "mixed",
        text: `${item.relative}值旬空，眼下不易落实，需看出空条件。`,
        evidence: [item.summary]
      });
    }
    if (item.wangShuai === "旺" || item.wangShuai === "相") {
      hits.push({
        id: `strong-${item.position}`,
        priority: "medium",
        polarity: "favorable",
        text: `${item.relative}在月令为${item.wangShuai}，有气。`,
        evidence: [item.summary]
      });
    }
    if (item.wangShuai === "囚" || item.wangShuai === "死") {
      hits.push({
        id: `weak-${item.position}`,
        priority: "medium",
        polarity: "unfavorable",
        text: `${item.relative}在月令为${item.wangShuai}，气力不足。`,
        evidence: [item.summary]
      });
    }
  });

  moving.forEach((item) => {
    if (item.tags.includes("回头克") && useful.primary?.positions.includes(item.position)) {
      hits.push({
        id: `huitouke-${item.position}`,
        priority: "high",
        polarity: "unfavorable",
        text: `${item.positionName}用神化回头克，变化后反受牵制。`,
        evidence: item.notes
      });
    }
    if (item.tags.includes("回头生") && useful.primary?.positions.includes(item.position)) {
      hits.push({
        id: `huitousheng-${item.position}`,
        priority: "high",
        polarity: "favorable",
        text: `${item.positionName}用神化回头生，变化后仍有回助。`,
        evidence: item.notes
      });
    }
  });

  if (shiYing.relation.includes("冲")) {
    hits.push({
      id: "shiying-clash",
      priority: "medium",
      polarity: "unfavorable",
      text: "世应相冲，双方立场不易立刻合拢。",
      evidence: [shiYing.relation]
    });
  }
  if (shiYing.relation.includes("合")) {
    hits.push({
      id: "shiying-combine",
      priority: "medium",
      polarity: "favorable",
      text: "世应相合，双方仍有靠近或谈拢的条件。",
      evidence: [shiYing.relation]
    });
  }

  const shiStrength = strengths.find((item) => item.position === shiYing.shi.position);
  if (shiStrength && (shiStrength.wangShuai === "旺" || shiStrength.wangShuai === "相")) {
    hits.push({
      id: "shi-strong",
      priority: "assist",
      polarity: "favorable",
      text: "世爻得月令之气，自身尚能承事。",
      evidence: [shiStrength.summary]
    });
  }

  if (options.topic === "health") {
    hits.push({
      id: "health-limit",
      priority: "high",
      polarity: "neutral",
      text: "健康主题只提供传统文化参考，身体不适应当就医，不作诊断。",
      evidence: ["health"]
    });
  }

  const favorable = hits.filter((item) => item.polarity === "favorable").length;
  const unfavorable = hits.filter((item) => item.polarity === "unfavorable").length;
  const conflicts: string[] = [];
  if (favorable > 0 && unfavorable > 0) {
    conflicts.push("有利与不利条件同时出现，条件相互牵制，暂不宜作单一结论。");
  }
  if (useful.unresolved) {
    conflicts.push("用神未能唯一确定，相关判断只作分列说明。");
  }

  let trend: AnalysisResult["trend"] = "平稳";
  if (conflicts.length) trend = "宜慎";
  else if (favorable >= unfavorable + 2) trend = "较顺";
  else if (favorable > unfavorable) trend = "偏顺";
  else if (unfavorable >= favorable + 2) trend = "偏滞";
  else if (unfavorable > favorable) trend = "宜慎";

  void usefulLines;
  void generates;
  void overcomes;
  void topicLabel;
  return { hits, conflicts, trend };
}

export function analyzeReading(options: {
  topic: TopicId;
  question: string;
  questionCheck: QuestionAcceptance;
  gender?: GenderHint;
  ben: Hexagram;
  chart: ChartLine[];
  hidden: HiddenSpirit[];
  calendar: CalendarSnapshot;
}): AnalysisResult {
  const shi = options.chart.find((line) => line.shi);
  const ying = options.chart.find((line) => line.ying);
  if (!shi || !ying) throw new Error("世应未能定位。");

  const strengths = analyzeLineStrength(options.chart, options.calendar);
  const moving = analyzeMovingLines(options.chart, options.calendar);
  const useful = selectUsefulSpirit({
    topic: options.topic,
    gender: options.gender,
    question: options.question,
    chart: options.chart,
    hidden: options.hidden,
    strengths
  });
  const branchRelations = collectBranchRelations([
    options.calendar.monthBranch,
    options.calendar.dayBranch,
    ...options.chart.map((line) => line.branch),
    ...options.chart.filter((line) => line.moving && line.changedBranch).map((line) => line.changedBranch as string)
  ]);
  const shiYing = { shi, ying, relation: shiYingRelation(shi, ying) };
  const partial = { shiYing, strengths, moving, useful, hidden: options.hidden, branchRelations };
  const judged = collectHits({ topic: options.topic, chart: options.chart, analysis: partial });

  return {
    ...partial,
    ruleHits: judged.hits,
    conflicts: judged.conflicts,
    trend: judged.trend,
    conventions: [...LIUYAO_CONVENTIONS],
    limitations: [...LIUYAO_LIMITATIONS]
  };
}
