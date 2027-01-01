import { CHENGGU_SCOPE, CHENGGU_SOURCE, CHENGGU_VERSION_NOTE } from "../version";
import type { ChengguWeightEntry } from "../types";

const DAYS: Array<[number, string, number]> = [
  [1, "初一", 5], [2, "初二", 10], [3, "初三", 8], [4, "初四", 15], [5, "初五", 16],
  [6, "初六", 15], [7, "初七", 8], [8, "初八", 16], [9, "初九", 8], [10, "初十", 16],
  [11, "十一", 9], [12, "十二", 17], [13, "十三", 8], [14, "十四", 17], [15, "十五", 10],
  [16, "十六", 8], [17, "十七", 9], [18, "十八", 18], [19, "十九", 5], [20, "二十", 15],
  [21, "廿一", 10], [22, "廿二", 9], [23, "廿三", 8], [24, "廿四", 9], [25, "廿五", 15],
  [26, "廿六", 18], [27, "廿七", 7], [28, "廿八", 8], [29, "廿九", 16], [30, "三十", 6]
];

export const DAY_WEIGHTS: ChengguWeightEntry[] = DAYS.map(([day, label, qian]) => ({
  key: String(day),
  label,
  qian,
  source: CHENGGU_SOURCE,
  versionNote: `${CHENGGU_VERSION_NOTE}${day === 20 ? "本表二十取一两五钱。" : ""}`,
  scope: CHENGGU_SCOPE
}));

export function dayWeightOf(day: number) {
  return DAY_WEIGHTS.find((item) => item.key === String(day)) || null;
}
