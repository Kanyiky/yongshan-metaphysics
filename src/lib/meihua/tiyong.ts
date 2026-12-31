/**
 * 体用模块。流派口径固定为「原体基准追踪法」，不与其他流派混用。
 *
 * 1. 本卦体用只按动爻确定一次：
 *    动爻在 1/2/3（下卦）则上体下用；动爻在 4/5/6（上卦）则下体上用。
 * 2. 本卦原体 originalTi、本卦原用 originalYong 一经确定，全程作为显式字段保存。
 * 3. 互卦、变卦不再重新划分体用。一切后续比较都以本卦原体为唯一基准：
 *    - 本卦体用：原用对原体
 *    - 互卦：上互、下互各自对原体
 *    - 变卦：动爻所在那一侧变出的新用卦对原体
 * 4. 若观察互卦或变卦自身上下卦，必须标明为该卦内部关系，不得称为原卦体用。
 */
import { movingLineName } from "./hexagrams";
import { relationOf } from "./wuxing";
import type {
  Hexagram,
  InternalGuaRelation,
  OriginalTiAction,
  TiYongRelation,
  TiYongSnapshot,
  Trigram
} from "./types";

export const TIYONG_RULE_NOTE =
  "本卦体用只按动爻确定一次。此后互卦与变卦一律以本卦原体为比较基准，不重新交换体用，也不把互卦或变卦内部上下卦关系称作原卦体用。";

export function resolveTiYong(upper: Trigram, lower: Trigram, movingLine: number): TiYongSnapshot {
  if (!Number.isInteger(movingLine) || movingLine < 1 || movingLine > 6) {
    throw new Error(`动爻必须是 1 至 6：${movingLine}`);
  }
  const movingIn = movingLine <= 3 ? "lower" : "upper";
  const ti = movingIn === "lower" ? upper : lower;
  const yong = movingIn === "lower" ? lower : upper;
  return {
    movingLine,
    movingLineName: movingLineName(movingLine),
    movingIn,
    ti,
    yong,
    originalTi: ti,
    originalYong: yong,
    tiPosition: movingIn === "lower" ? "upper" : "lower",
    yongPosition: movingIn,
    relation: relationOf(ti.element, yong.element),
    ruleNote: TIYONG_RULE_NOTE
  };
}

export function sideTrigram(hexagram: Hexagram, position: "upper" | "lower"): Trigram {
  return position === "upper" ? hexagram.upper : hexagram.lower;
}

/** 以本卦原体为体、对方为用，计算五行关系。 */
export function relationToOriginalTi(originalTi: Trigram, actor: Trigram): TiYongRelation {
  return relationOf(originalTi.element, actor.element);
}

export function plainOriginalTiAction(originalTi: Trigram, actor: Trigram, relation: TiYongRelation): string {
  const actorLabel = `${actor.name}${actor.element}`;
  const tiLabel = `${originalTi.name}${originalTi.element}`;
  if (relation === "体用比和") return `${actorLabel}与原体${tiLabel}同气，对主体有扶助`;
  if (relation === "用生体") return `${actorLabel}生原体${tiLabel}，对主体有生助`;
  if (relation === "体生用") return `原体${tiLabel}生${actorLabel}，主体气力向外付出`;
  if (relation === "体克用") return `原体${tiLabel}克${actorLabel}，主体仍能制约这一方`;
  return `${actorLabel}克原体${tiLabel}，对主体形成压力`;
}

export function actionOnOriginalTi(
  originalTi: Trigram,
  actor: Trigram,
  actorRole: OriginalTiAction["actorRole"]
): OriginalTiAction {
  const relation = relationToOriginalTi(originalTi, actor);
  return {
    actor,
    actorRole,
    baseline: "originalTi",
    relation,
    plain: plainOriginalTiAction(originalTi, actor, relation)
  };
}

export function changedYongTrigram(bian: Hexagram, movingIn: "upper" | "lower"): Trigram {
  return movingIn === "upper" ? bian.upper : bian.lower;
}

export function unchangedSideTrigram(bian: Hexagram, movingIn: "upper" | "lower"): Trigram {
  return movingIn === "upper" ? bian.lower : bian.upper;
}

function internalPlain(scope: InternalGuaRelation["scope"], upper: Trigram, lower: Trigram, relation: TiYongRelation): string {
  return `${scope}：上${upper.name}${upper.element}与下${lower.name}${lower.element}之间为${relation}。这是该卦自身结构，不是原卦体用。`;
}

export function internalRelation(
  hexagram: Hexagram,
  scope: InternalGuaRelation["scope"]
): InternalGuaRelation {
  const upperToLower = relationOf(hexagram.upper.element, hexagram.lower.element);
  return {
    scope,
    upper: hexagram.upper,
    lower: hexagram.lower,
    upperToLower,
    plain: internalPlain(scope, hexagram.upper, hexagram.lower, upperToLower)
  };
}

export function shiftKind(from: TiYongRelation, to: TiYongRelation): RelationShiftKind {
  if (from === to && from === "体用比和") return "比和延续";
  if (from === to) return "关系延续";
  const fromSheng = from === "用生体" || from === "体生用";
  const toSheng = to === "用生体" || to === "体生用";
  const fromKe = from === "体克用" || from === "用克体";
  const toKe = to === "体克用" || to === "用克体";
  if (fromSheng && toSheng) return "连续生助";
  if (fromSheng && toKe) return "由生转克";
  if (fromKe && toSheng) return "由克转生";
  return "关系改向";
}

type RelationShiftKind = "连续生助" | "由生转克" | "由克转生" | "关系延续" | "关系改向" | "比和延续";
