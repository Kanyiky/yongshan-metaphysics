/**
 * 报告内容筛选。每条拟输出文字必须通过六项准入检查后才能进入最终报告。
 */
import type { AnalysisResult, QuestionAcceptance, TopicId } from "./types";

export const BANNED_PHRASES = [
  "本卦表示当前整体卦象",
  "互卦表示事情的中间过程",
  "互卦取本卦中间四爻，用来观察事情的中间过程",
  "变卦表示变化之后的结果",
  "变卦表示动爻变化之后形成的结果卦象",
  "体卦力量较足",
  "用卦力量不足",
  "关系出现改向",
  "还需要结合其他因素综合判断",
  "还要结合旺衰与互变",
  "旺衰已经计入后续强弱判断",
  "这一关系只给出传统判断方向",
  "不能只看卦名",
  "解释仍回到本卦体用",
  "最终仍需对照现实条件",
  "传统梅花易数提供的是象数推演框架"
];

export type ClaimPolarity = "favorable" | "unfavorable" | "mixed" | "neutral";

export type ReportClaim = {
  id: string;
  chapter: "02" | "03" | "04" | "05";
  text: string;
  evidenceKeys: string[];
  ruleOk: boolean;
  topics: TopicId[] | "*";
  impact: boolean;
  claimKey: string;
  polarity: ClaimPolarity;
};

export type FactBook = Record<string, string | number | boolean>;

export function buildFactBook(analysis: AnalysisResult, questionCheck: QuestionAcceptance, topic: TopicId): FactBook {
  return {
    "cast.ready": true,
    "tiyong.relation": analysis.originalRelation,
    "originalTi.name": analysis.originalTi.name,
    "originalYong.name": analysis.originalYong.name,
    "season.ti": analysis.tiStrength.state,
    "season.yong": analysis.yongStrength.state,
    "hu.upper.relation": analysis.huUpperToOriginalTi.relation,
    "hu.lower.relation": analysis.huLowerToOriginalTi.relation,
    "bian.newYong.relation": analysis.bianNewYongToOriginalTi.relation,
    "shift.changed": analysis.relationShift.from !== analysis.relationShift.to,
    "trend": analysis.trend,
    "topic": topic,
    "topicOnly": questionCheck.topicOnlyMode,
    "question": questionCheck.question
  };
}

function normalizeText(text: string) {
  return text.replace(/\s+/g, "").trim();
}

function similar(a: string, b: string) {
  const left = normalizeText(a);
  const right = normalizeText(b);
  if (!left || !right) return false;
  if (left === right) return true;
  if (left.length >= 12 && right.includes(left)) return true;
  if (right.length >= 12 && left.includes(right)) return true;
  return false;
}

function hasBanned(text: string) {
  return BANNED_PHRASES.some((phrase) => text.includes(phrase));
}

function hasAbsoluteOrFear(text: string) {
  return /一定会|绝对会|注定如此|大凶|必死|无救|百分百|必然成功|必然失败/.test(text);
}

function hasUnsupportedTime(text: string) {
  return /[0-9]+天后|[0-9]+日内|本月必定|下周一定|某月某日必/.test(text);
}

export function evidenceSupported(claim: ReportClaim, facts: FactBook) {
  if (!claim.evidenceKeys.length) return false;
  return claim.evidenceKeys.every((key) => facts[key] !== undefined && facts[key] !== "");
}

export function filterClaims(
  claims: ReportClaim[],
  facts: FactBook,
  topic: TopicId
): { accepted: ReportClaim[]; rejected: { id: string; reason: string }[] } {
  const accepted: ReportClaim[] = [];
  const rejected: { id: string; reason: string }[] = [];
  const seenKeys = new Set<string>();
  const seenTexts: string[] = [];
  const polarityByKey = new Map<string, ClaimPolarity>();

  for (const claim of claims) {
    const text = claim.text.trim();
    if (!text) {
      rejected.push({ id: claim.id, reason: "空内容" });
      continue;
    }
    if (!evidenceSupported(claim, facts)) {
      rejected.push({ id: claim.id, reason: "缺少计算依据" });
      continue;
    }
    if (!claim.ruleOk) {
      rejected.push({ id: claim.id, reason: "不符合当前梅花易数规则" });
      continue;
    }
    if (claim.topics !== "*" && !claim.topics.includes(topic)) {
      rejected.push({ id: claim.id, reason: "与用户问题主题无关" });
      continue;
    }
    if (!claim.impact) {
      rejected.push({ id: claim.id, reason: "对最终判断无实质影响" });
      continue;
    }
    if (hasBanned(text) || hasAbsoluteOrFear(text) || hasUnsupportedTime(text)) {
      rejected.push({ id: claim.id, reason: "含禁止套话、绝对化或无依据时间预测" });
      continue;
    }
    if (seenKeys.has(claim.claimKey) || seenTexts.some((item) => similar(item, text))) {
      rejected.push({ id: claim.id, reason: "与已表达结论重复" });
      continue;
    }
    const previous = polarityByKey.get(claim.claimKey);
    if (
      previous &&
      previous !== "neutral" &&
      claim.polarity !== "neutral" &&
      previous !== claim.polarity &&
      previous !== "mixed" &&
      claim.polarity !== "mixed"
    ) {
      rejected.push({ id: claim.id, reason: "与其他结论逻辑冲突" });
      continue;
    }
    accepted.push({ ...claim, text });
    seenKeys.add(claim.claimKey);
    seenTexts.push(text);
    polarityByKey.set(claim.claimKey, claim.polarity);
  }

  return { accepted, rejected };
}

export function admitParagraphs(paragraphs: string[], existing: string[] = []): string[] {
  const result: string[] = [];
  const pool = [...existing];
  for (const paragraph of paragraphs) {
    const text = paragraph.trim();
    if (!text) continue;
    if (hasBanned(text) || hasAbsoluteOrFear(text) || hasUnsupportedTime(text)) continue;
    if (pool.some((item) => similar(item, text))) continue;
    result.push(text);
    pool.push(text);
  }
  return result;
}
