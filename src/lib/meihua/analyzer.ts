/**
 * 分析模块。体用、互变、旺衰一并进入趋势分。
 * 互卦与变卦的比较基准固定为本卦原体 originalTi。
 */
import { matchRules, type RuleContext } from "./rules-db";
import {
  actionOnOriginalTi,
  changedYongTrigram,
  internalRelation,
  resolveTiYong,
  shiftKind,
  unchangedSideTrigram
} from "./tiyong";
import { isStrongState, isWeakState, strengthOf } from "./wuxing";
import type {
  AnalysisResult,
  CastDetail,
  Hexagram,
  HexagramChange,
  OriginalTiAction,
  QuestionAcceptance,
  RelationShift,
  TiYongRelation,
  TopicId,
  Trigram
} from "./types";

function baseScore(relation: TiYongRelation): number {
  if (relation === "用生体") return 4;
  if (relation === "体用比和") return 3;
  if (relation === "体克用") return 2;
  if (relation === "体生用") return 0;
  return -3;
}

function actionScore(action: OriginalTiAction): number {
  if (action.relation === "用生体") return 1;
  if (action.relation === "体用比和") return 1;
  if (action.relation === "体克用") return 0;
  if (action.relation === "体生用") return -1;
  return -1;
}

function trendFromScore(score: number): AnalysisResult["trend"] {
  if (score >= 6) return "较顺";
  if (score >= 4) return "偏顺";
  if (score >= 2) return "平稳";
  if (score >= 0) return "宜慎";
  return "阻力偏大";
}

function huHelpsTi(action: OriginalTiAction) {
  return action.relation === "用生体" || action.relation === "体用比和";
}

function huPressesTi(action: OriginalTiAction) {
  return action.relation === "用克体";
}

export function analyzeReading(args: {
  topic: TopicId;
  question: string;
  questionCheck: QuestionAcceptance;
  cast: CastDetail;
  upper: Trigram;
  lower: Trigram;
  ben: Hexagram;
  change: HexagramChange;
  movingLine: number;
}): AnalysisResult {
  const tiYong = resolveTiYong(args.upper, args.lower, args.movingLine);
  const originalTi = tiYong.originalTi;
  const originalYong = tiYong.originalYong;
  const lunarMonth = args.cast.lunarMonth;
  const tiStrength = strengthOf(originalTi.element, lunarMonth);
  const yongStrength = strengthOf(originalYong.element, lunarMonth);

  const huUpperToOriginalTi = actionOnOriginalTi(originalTi, args.change.huUpper, "上互");
  const huLowerToOriginalTi = actionOnOriginalTi(originalTi, args.change.huLower, "下互");
  const bianNewYong = changedYongTrigram(args.change.bian, tiYong.movingIn);
  const bianUnchangedSide = unchangedSideTrigram(args.change.bian, tiYong.movingIn);
  const bianNewYongToOriginalTi = actionOnOriginalTi(originalTi, bianNewYong, "变出用卦");
  const huInternal = internalRelation(args.change.hu, "互卦内部上下卦关系");
  const bianInternal = internalRelation(args.change.bian, "变卦内部上下卦关系");

  const relationShift: RelationShift = {
    from: tiYong.relation,
    to: bianNewYongToOriginalTi.relation,
    kind: shiftKind(tiYong.relation, bianNewYongToOriginalTi.relation),
    note: `本卦原用对原体为${tiYong.relation}，变出用卦${bianNewYong.name}${bianNewYong.element}对原体为${bianNewYongToOriginalTi.relation}`
  };

  let score = baseScore(tiYong.relation);
  score += tiStrength.score - 3;
  score -= Math.max(0, yongStrength.score - 3) * (tiYong.relation === "用克体" ? 1 : 0);
  score += Math.max(0, 3 - yongStrength.score) * (tiYong.relation === "用克体" ? 1 : 0);

  if (tiYong.relation === "体克用" && isWeakState(tiStrength.state)) score -= 3;
  if (tiYong.relation === "体克用" && isStrongState(tiStrength.state) && isWeakState(yongStrength.state)) score += 1;
  if (tiYong.relation === "用生体" && isWeakState(yongStrength.state)) score -= 2;
  if (tiYong.relation === "用生体" && isStrongState(yongStrength.state) && isStrongState(tiStrength.state)) score += 1;
  if (tiYong.relation === "用克体" && isStrongState(yongStrength.state)) score -= 1;
  if (tiYong.relation === "体生用" && isWeakState(tiStrength.state)) score -= 1;

  score += actionScore(huUpperToOriginalTi);
  score += actionScore(huLowerToOriginalTi);
  score += actionScore(bianNewYongToOriginalTi);

  const uncertainty: string[] = [];
  if (isWeakState(tiStrength.state) && (tiYong.relation === "体克用" || tiYong.relation === "用生体")) {
    uncertainty.push("主体此时力量偏弱，表面上有利的生克未必能按原样落实。");
  }
  if (relationShift.from !== relationShift.to) {
    uncertainty.push("变化之后主体与所问之事的作用方向与开端不同，前后判断不能只用开端一项概括。");
  }
  const huMixed =
    (huHelpsTi(huUpperToOriginalTi) && huPressesTi(huLowerToOriginalTi)) ||
    (huPressesTi(huUpperToOriginalTi) && huHelpsTi(huLowerToOriginalTi));
  if (huMixed) {
    uncertainty.push("事情中段上下两股作用并不一致，中间过程可能出现反复。");
  }
  if (args.questionCheck.topicOnlyMode) {
    uncertainty.push("未填写具体事件，以下只就所选主题给出概括参考，不针对特定处境。");
  }

  const huSame =
    huUpperToOriginalTi.relation === tiYong.relation && huLowerToOriginalTi.relation === tiYong.relation;
  const noShift = relationShift.from === relationShift.to;
  const complexity: AnalysisResult["complexity"] =
    !noShift || huMixed || uncertainty.length >= 2 ? "complex" : huSame && noShift ? "simple" : "moderate";

  const partial = {
    tiYong,
    originalTi,
    originalYong,
    tiStrength,
    yongStrength,
    originalRelation: tiYong.relation,
    huUpperToOriginalTi,
    huLowerToOriginalTi,
    bianNewYong,
    bianUnchangedSide,
    bianNewYongToOriginalTi,
    huInternal,
    bianInternal,
    relationShift,
    uncertainty,
    complexity
  };

  const ctx: RuleContext = {
    topic: args.topic,
    question: args.question,
    cast: args.cast,
    upper: args.upper,
    lower: args.lower,
    ben: args.ben,
    hu: args.change.hu,
    bian: args.change.bian,
    change: args.change,
    tiYong,
    analysis: partial
  };
  const matched = matchRules(ctx);

  return {
    ...partial,
    trend: trendFromScore(score),
    trendScore: score,
    matchedRuleIds: matched.map((item) => item.id)
  };
}
