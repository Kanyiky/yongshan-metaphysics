import { CHENGGU_LEAP_NOTE, CHENGGU_SCOPE, CHENGGU_SOURCE, CHENGGU_VERSION_NOTE } from "../version";
import type { ChengguWeightEntry } from "../types";

const MONTHS: Array<[number, string, number]> = [
  [1, "正月", 6],
  [2, "二月", 7],
  [3, "三月", 18],
  [4, "四月", 9],
  [5, "五月", 5],
  [6, "六月", 16],
  [7, "七月", 9],
  [8, "八月", 15],
  [9, "九月", 18],
  [10, "十月", 8],
  [11, "冬月", 9],
  [12, "腊月", 5]
];

export const MONTH_WEIGHTS: ChengguWeightEntry[] = MONTHS.map(([month, label, qian]) => ({
  key: String(month),
  label,
  qian,
  source: CHENGGU_SOURCE,
  versionNote: CHENGGU_VERSION_NOTE,
  scope: `${CHENGGU_SCOPE}${CHENGGU_LEAP_NOTE}`
}));

export function monthWeightOf(month: number) {
  return MONTH_WEIGHTS.find((item) => item.key === String(month)) || null;
}
