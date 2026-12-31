/**
 * 分析模块。体用、互变、旺衰一并进入趋势分，旺衰不是只供展示的标签。
 */
import { matchRules, type RuleContext } from "./rules-db";
import { describeSideRelation, resolveTiYong, sideTrigram } from "./tiyong";
import { generates, isStrongState, isWeakState, overcomes, relationOf, strengthOf } from "./wuxing";
import type {
  AnalysisResult,
  CastDetail,
  Hexagram,
  HexagramChange,
  RelationShift,
  TopicId,
  Trigram
} from "./types";

function shiftKind(fromRel: string, toRel: string): RelationShift["kind"] {
  const fromSheng = fromRel.includes("生") && !fromRel.includes("克");
  const toSheng = toRel.includes("生") && !toRel.includes("克");
  const fromKe = fromRel.includes("克");
  const toKe = toRel.includes("克");
  if (fromSheng && toSheng) return "连续生助";
  if (fromSheng && toKe) return "由生转克";
  if (fromKe && toSheng) return "由克转生";
  if (fromRel.includes("比和") && toRel.includes("比和")) return "比和延续";
  if (fromRel === toRel) return "关系延续";
  return "关系改向";
}

function baseScore(relation: AnalysisResult["tiYong"]["relation"]): number {
  if (relation === "用生体") return 4;
  if (relation === "体用比和") return 3;
  if (relation === "体克用") return 2;
  if (relation === "体生用") return 0;
  return -3;
}

function trendFromScore(score: number): AnalysisResult["trend"] {
  if (score >= 6) return "较顺";
  if (score >= 4) return "偏顺";
  if (score >= 2) return "平稳";
  if (score >= 0) return "宜慎";
  return "阻力偏大";
}

export function analyzeReading(args: {
  topic: TopicId;
  question: string;
  cast: CastDetail;
  upper: Trigram;
  lower: Trigram;
  ben: Hexagram;
  change: HexagramChange;
  movingLine: number;
}): AnalysisResult {
  const tiYong = resolveTiYong(args.upper, args.lower, args.movingLine);
  const lunarMonth = args.cast.lunarMonth;
  const tiStrength = strengthOf(tiYong.ti.element, lunarMonth);
  const yongStrength = strengthOf(tiYong.yong.element, lunarMonth);
  const huTiSide = sideTrigram(args.change.hu, tiYong.tiPosition);
  const huYongSide = sideTrigram(args.change.hu, tiYong.yongPosition);
  const bianTiSide = sideTrigram(args.change.bian, tiYong.tiPosition);
  const bianYongSide = sideTrigram(args.change.bian, tiYong.yongPosition);
  const huRelationToTi = describeSideRelation(huTiSide, tiYong.ti);
  const huRelationToYong = describeSideRelation(huYongSide, tiYong.yong);
  const bianRelationToTi = describeSideRelation(bianTiSide, tiYong.ti);
  const bianRelationToYong = describeSideRelation(bianYongSide, tiYong.yong);

  const huTowardTi = relationOf(tiYong.ti.element, huYongSide.element);
  const bianTowardTi = relationOf(bianTiSide.element, bianYongSide.element);
  const shifts: RelationShift[] = [
    {
      from: tiYong.relation,
      to: `互卦用侧${huYongSide.name}${huYongSide.element}对原体为${huTowardTi}`,
      kind: shiftKind(tiYong.relation, huTowardTi)
    },
    {
      from: tiYong.relation,
      to: `变卦体用侧为${bianTowardTi}`,
      kind: shiftKind(tiYong.relation, bianTowardTi)
    }
  ];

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

  if (generates(huTiSide.element, tiYong.ti.element)) score += 1;
  if (overcomes(huTiSide.element, tiYong.ti.element)) score -= 1;
  if (generates(bianTiSide.element, tiYong.ti.element) || bianTiSide.element === tiYong.ti.element) score += 1;
  if (overcomes(bianTiSide.element, tiYong.ti.element)) score -= 1;
  if (overcomes(bianYongSide.element, tiYong.ti.element)) score -= 1;
  if (generates(bianYongSide.element, tiYong.ti.element)) score += 1;

  const uncertainty: string[] = [];
  if (isWeakState(tiStrength.state) && (tiYong.relation === "体克用" || tiYong.relation === "用生体")) {
    uncertainty.push("体卦不当令，原有有利关系未必能按表面生克落实。");
  }
  if (shifts.some((item) => item.kind === "由生转克" || item.kind === "由克转生")) {
    uncertainty.push("本卦与互变之间出现生克转向，前后判断不能只用本卦一项概括。");
  }
  if (!args.question.trim()) {
    uncertainty.push("未填写具体问题，事项分析只能按主题范围展开，不能细化到未提供的情节。");
  }

  const partial = {
    tiYong,
    tiStrength,
    yongStrength,
    huTiSide,
    huYongSide,
    bianTiSide,
    bianYongSide,
    huRelationToTi,
    huRelationToYong,
    bianRelationToTi,
    bianRelationToYong,
    shifts,
    uncertainty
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
