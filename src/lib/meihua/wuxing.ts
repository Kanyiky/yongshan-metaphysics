/**
 * 五行生克与四时旺衰。
 *
 * 四季末统一采用农历月建口径：辰、未、戌、丑月，即农历三、六、九、十二月。
 * 春取正、二月，夏取四、五月，秋取七、八月，冬取十、十一月。闰月沿用该月数字。
 * 不按公历月末划分，也不改用节气前十八日的另一套口径。
 */
import type { ElementStrength, SeasonName, TiYongRelation, WangShuai, WuXing } from "./types";

const SHENG: Record<WuXing, WuXing> = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
const KE: Record<WuXing, WuXing> = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };

export const WANG_SHUAI_SCORE: Record<WangShuai, number> = {
  旺: 5,
  相: 4,
  休: 3,
  囚: 2,
  死: 1
};

const SEASON_TABLE: Record<SeasonName, Record<WuXing, WangShuai>> = {
  春: { 木: "旺", 火: "相", 水: "休", 金: "囚", 土: "死" },
  夏: { 火: "旺", 土: "相", 木: "休", 水: "囚", 金: "死" },
  秋: { 金: "旺", 水: "相", 土: "休", 火: "囚", 木: "死" },
  冬: { 水: "旺", 木: "相", 金: "休", 土: "囚", 火: "死" },
  四季末: { 土: "旺", 金: "相", 火: "休", 木: "囚", 水: "死" }
};

export function generates(from: WuXing, to: WuXing): boolean {
  return SHENG[from] === to;
}

export function overcomes(from: WuXing, to: WuXing): boolean {
  return KE[from] === to;
}

export function relationOf(ti: WuXing, yong: WuXing): TiYongRelation {
  if (ti === yong) return "体用比和";
  if (generates(yong, ti)) return "用生体";
  if (generates(ti, yong)) return "体生用";
  if (overcomes(ti, yong)) return "体克用";
  if (overcomes(yong, ti)) return "用克体";
  throw new Error(`无法判断五行关系：${ti}/${yong}`);
}

export function relationBetween(from: WuXing, to: WuXing): string {
  if (from === to) return "比和";
  if (generates(from, to)) return "生";
  if (overcomes(from, to)) return "克";
  if (generates(to, from)) return "被生";
  if (overcomes(to, from)) return "被克";
  return "无直接生克";
}

export function seasonFromLunarMonth(lunarMonth: number): SeasonName {
  if (lunarMonth === 3 || lunarMonth === 6 || lunarMonth === 9 || lunarMonth === 12) return "四季末";
  if (lunarMonth === 1 || lunarMonth === 2) return "春";
  if (lunarMonth === 4 || lunarMonth === 5) return "夏";
  if (lunarMonth === 7 || lunarMonth === 8) return "秋";
  if (lunarMonth === 10 || lunarMonth === 11) return "冬";
  throw new Error(`农历月份无效：${lunarMonth}`);
}

export function wangShuaiOf(element: WuXing, season: SeasonName): WangShuai {
  return SEASON_TABLE[season][element];
}

export function strengthOf(element: WuXing, lunarMonth: number): ElementStrength {
  const season = seasonFromLunarMonth(lunarMonth);
  const state = wangShuaiOf(element, season);
  return { element, season, state, score: WANG_SHUAI_SCORE[state] };
}

export function isStrongState(state: WangShuai): boolean {
  return state === "旺" || state === "相";
}

export function isWeakState(state: WangShuai): boolean {
  return state === "囚" || state === "死";
}
