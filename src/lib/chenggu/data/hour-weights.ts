import { CHENGGU_SCOPE, CHENGGU_SOURCE, CHENGGU_VERSION_NOTE } from "../version";
import type { ChengguShichen, ChengguWeightEntry } from "../types";

const HOURS: Array<[ChengguShichen, string, string, number]> = [
  ["zi", "子时", "子时（23:00–00:59）", 16],
  ["chou", "丑时", "丑时（01:00–02:59）", 6],
  ["yin", "寅时", "寅时（03:00–04:59）", 7],
  ["mao", "卯时", "卯时（05:00–06:59）", 10],
  ["chen", "辰时", "辰时（07:00–08:59）", 9],
  ["si", "巳时", "巳时（09:00–10:59）", 16],
  ["wu", "午时", "午时（11:00–12:59）", 10],
  ["wei", "未时", "未时（13:00–14:59）", 8],
  ["shen", "申时", "申时（15:00–16:59）", 8],
  ["you", "酉时", "酉时（17:00–18:59）", 9],
  ["xu", "戌时", "戌时（19:00–20:59）", 6],
  ["hai", "亥时", "亥时（21:00–22:59）", 6]
];

export const HOUR_WEIGHTS: Array<ChengguWeightEntry & { shichen: ChengguShichen; clockLabel: string }> = HOURS.map(
  ([shichen, label, clockLabel, qian]) => ({
    key: shichen,
    shichen,
    label,
    clockLabel,
    qian,
    source: CHENGGU_SOURCE,
    versionNote: CHENGGU_VERSION_NOTE,
    scope: `${CHENGGU_SCOPE}用户直接选择十二时辰，本模块不再把钟点另行折算。`
  })
);

export function hourWeightOf(shichen: string) {
  return HOUR_WEIGHTS.find((item) => item.shichen === shichen) || null;
}
