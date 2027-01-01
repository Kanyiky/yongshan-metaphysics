/**
 * 起卦模块。铜钱与手动录入共用同一套 6/7/8/9 校验与爻结构。
 * 正面=3，反面=2。六爻按初爻到上爻保存。
 */
import { POSITION_NAMES, positionName } from "./wuxing";
import type { CastLine, CoinFace, LineValue, Yao } from "./types";

export const LINE_LABELS: Record<LineValue, CastLine["label"]> = {
  6: "老阴",
  7: "少阳",
  8: "少阴",
  9: "老阳"
};

export function isLineValue(value: unknown): value is LineValue {
  return value === 6 || value === 7 || value === 8 || value === 9;
}

export function isCoinFace(value: unknown): value is CoinFace {
  return value === 2 || value === 3;
}

export function originalYao(value: LineValue): Yao {
  return value === 7 || value === 9 ? 1 : 0;
}

export function changedYao(value: LineValue): Yao {
  if (value === 6) return 1;
  if (value === 9) return 0;
  return originalYao(value);
}

export function isMovingValue(value: LineValue) {
  return value === 6 || value === 9;
}

export function sumCoins(coins: readonly CoinFace[]): LineValue {
  if (coins.length !== 3 || coins.some((face) => !isCoinFace(face))) {
    throw new Error("每次摇卦必须给出三枚铜钱，且正面为 3、反面为 2。");
  }
  const total = coins[0] + coins[1] + coins[2];
  if (!isLineValue(total)) throw new Error(`铜钱合计无效：${total}`);
  return total;
}

export function coinsFromValue(value: LineValue): [CoinFace, CoinFace, CoinFace] {
  if (value === 6) return [2, 2, 2];
  if (value === 7) return [2, 2, 3];
  if (value === 8) return [3, 3, 2];
  return [3, 3, 3];
}

export function lineFromValue(value: LineValue, position: number, coins: [CoinFace, CoinFace, CoinFace] | null = null): CastLine {
  if (!isLineValue(value)) throw new Error(`爻值必须是 6、7、8、9：${value}`);
  if (position < 1 || position > 6) throw new Error(`爻位必须是 1 至 6：${position}`);
  if (coins) {
    const summed = sumCoins(coins);
    if (summed !== value) throw new Error(`铜钱合计 ${summed} 与爻值 ${value} 不一致。`);
  }
  return {
    position: position as CastLine["position"],
    positionName: positionName(position),
    coins,
    value,
    yinYang: originalYao(value) === 1 ? "阳" : "阴",
    original: originalYao(value),
    changed: changedYao(value),
    moving: isMovingValue(value),
    label: LINE_LABELS[value]
  };
}

export function lineFromCoins(coins: [CoinFace, CoinFace, CoinFace], position: number): CastLine {
  return lineFromValue(sumCoins(coins), position, coins);
}

export function tossCoins(random: () => number = Math.random): [CoinFace, CoinFace, CoinFace] {
  const face = (): CoinFace => (random() < 0.5 ? 2 : 3);
  return [face(), face(), face()];
}

export function validateSixValues(values: readonly unknown[]): { ok: true; values: LineValue[] } | { ok: false; message: string } {
  if (!Array.isArray(values) || values.length !== 6) {
    return { ok: false, message: "必须完成六次起卦，并按初爻到上爻保存。" };
  }
  const parsed: LineValue[] = [];
  for (let i = 0; i < 6; i += 1) {
    const value = Number(values[i]);
    if (!isLineValue(value)) {
      return { ok: false, message: `${POSITION_NAMES[i]}的结果无效，必须是老阴、少阳、少阴或老阳。` };
    }
    parsed.push(value);
  }
  return { ok: true, values: parsed };
}

export function buildCastLines(
  values: readonly unknown[],
  coins?: Array<[CoinFace, CoinFace, CoinFace] | null>
): { ok: true; lines: CastLine[] } | { ok: false; message: string } {
  const checked = validateSixValues(values);
  if (!checked.ok) return checked;
  try {
    const lines = checked.values.map((value, index) => {
      const coin = coins?.[index] ?? null;
      return lineFromValue(value, index + 1, coin);
    });
    return { ok: true, lines };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "起卦数据无法校验。" };
  }
}

export function originalLines(lines: CastLine[]): [0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1] {
  return [lines[0].original, lines[1].original, lines[2].original, lines[3].original, lines[4].original, lines[5].original];
}

export function changedLines(lines: CastLine[]): [0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1] {
  return [lines[0].changed, lines[1].changed, lines[2].changed, lines[3].changed, lines[4].changed, lines[5].changed];
}
