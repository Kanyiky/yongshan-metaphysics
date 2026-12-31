/**
 * 体用模块。
 *
 * 本卦口径：有动爻的经卦为用，无动爻的经卦为体。
 * 动爻在初、二、三，则下卦为用、上卦为体；动爻在四、五、上，则上卦为用、下卦为体。
 *
 * 互卦与变卦口径（本引擎固定采用，不与其他流派混用）：
 * 体用身份以本卦一次确定后保持不变。互卦、变卦不再重新按动爻划分体用。
 * 对照时，取该卦中与本卦体卦同一侧的经卦，观察其对原体、原用的五行作用。
 */
import { movingLineName } from "./hexagrams";
import { relationBetween, relationOf } from "./wuxing";
import type { Hexagram, TiYongSnapshot, Trigram } from "./types";

export const TIYONG_RULE_NOTE =
  "体用只在本卦按动爻确定一次。互卦与变卦沿用本卦体用身份，取同侧经卦与原体、原用作五行对照，不重新交换体用。";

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
    tiPosition: movingIn === "lower" ? "upper" : "lower",
    yongPosition: movingIn,
    relation: relationOf(ti.element, yong.element),
    ruleNote: TIYONG_RULE_NOTE
  };
}

export function sideTrigram(hexagram: Hexagram, position: "upper" | "lower"): Trigram {
  return position === "upper" ? hexagram.upper : hexagram.lower;
}

export function describeSideRelation(actor: Trigram, target: Trigram): string {
  const kind = relationBetween(actor.element, target.element);
  if (kind === "比和") return `${actor.name}${actor.element}与${target.name}${target.element}比和`;
  if (kind === "生") return `${actor.name}${actor.element}生${target.name}${target.element}`;
  if (kind === "克") return `${actor.name}${actor.element}克${target.name}${target.element}`;
  if (kind === "被生") return `${actor.name}${actor.element}受${target.name}${target.element}所生`;
  if (kind === "被克") return `${actor.name}${actor.element}受${target.name}${target.element}所克`;
  return `${actor.name}${actor.element}与${target.name}${target.element}无直接生克`;
}
