/**
 * 紫微斗数宫位与基础表。地支索引全库统一：0=子 … 11=亥。
 */
import type { ZiweiPalaceName, ZiweiShichen } from "../types";

export const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
export const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;

export const PALACE_NAMES: ZiweiPalaceName[] = [
  "命宫",
  "兄弟",
  "夫妻",
  "子女",
  "财帛",
  "疾厄",
  "迁移",
  "交友",
  "官禄",
  "田宅",
  "福德",
  "父母"
];

export const SHICHEN_INDEX: Record<ZiweiShichen, number> = {
  zi: 0,
  chou: 1,
  yin: 2,
  mao: 3,
  chen: 4,
  si: 5,
  wu: 6,
  wei: 7,
  shen: 8,
  you: 9,
  xu: 10,
  hai: 11
};

export const SHICHEN_LABEL: Record<ZiweiShichen, string> = {
  zi: "子时（23:00–00:59）",
  chou: "丑时（01:00–02:59）",
  yin: "寅时（03:00–04:59）",
  mao: "卯时（05:00–06:59）",
  chen: "辰时（07:00–08:59）",
  si: "巳时（09:00–10:59）",
  wu: "午时（11:00–12:59）",
  wei: "未时（13:00–14:59）",
  shen: "申时（15:00–16:59）",
  you: "酉时（17:00–18:59）",
  xu: "戌时（19:00–20:59）",
  hai: "亥时（21:00–22:59）"
};

/** 五虎遁：生年天干 → 寅宫天干 */
export const WUHU_YIN_STEM: Record<string, string> = {
  甲: "丙",
  己: "丙",
  乙: "戊",
  庚: "戊",
  丙: "庚",
  辛: "庚",
  丁: "壬",
  壬: "壬",
  戊: "甲",
  癸: "甲"
};

/** 命主：命宫地支 */
export const MING_ZHU_BY_BRANCH = [
  "贪狼",
  "巨门",
  "禄存",
  "文曲",
  "廉贞",
  "武曲",
  "破军",
  "武曲",
  "廉贞",
  "文曲",
  "禄存",
  "巨门"
] as const;

/** 身主：生年地支 */
export const SHEN_ZHU_BY_BRANCH = [
  "火星",
  "天相",
  "天梁",
  "天同",
  "文昌",
  "天机",
  "火星",
  "天相",
  "天梁",
  "天同",
  "文昌",
  "天机"
] as const;

export const YANG_STEMS = new Set(["甲", "丙", "戊", "庚", "壬"]);

export function wrap12(index: number) {
  return ((index % 12) + 12) % 12;
}

export function branchOf(index: number) {
  return BRANCHES[wrap12(index)];
}

export function stemIndexOf(stem: string) {
  const index = STEMS.indexOf(stem as (typeof STEMS)[number]);
  if (index < 0) throw new Error(`无法识别天干：${stem}`);
  return index;
}

export function palaceStemOf(yearStem: string, branchIndex: number) {
  const yinStem = WUHU_YIN_STEM[yearStem];
  if (!yinStem) throw new Error(`五虎遁缺少年干：${yearStem}`);
  const yinStemIndex = stemIndexOf(yinStem);
  const offset = wrap12(branchIndex - 2);
  return STEMS[(yinStemIndex + offset) % 10];
}

export function monthBranchOf(lunarMonth: number) {
  if (!Number.isInteger(lunarMonth) || lunarMonth < 1 || lunarMonth > 12) {
    throw new Error("农历月份须在正月至腊月之间。");
  }
  return wrap12(2 + lunarMonth - 1);
}

export function mingIndexOf(lunarMonth: number, shichenIndex: number) {
  return wrap12(monthBranchOf(lunarMonth) - shichenIndex);
}

export function shenIndexOf(lunarMonth: number, shichenIndex: number) {
  return wrap12(monthBranchOf(lunarMonth) + shichenIndex);
}

export function palaceBranchOf(mingIdx: number, palaceOrder: number) {
  return wrap12(mingIdx - palaceOrder);
}

export function sanfangOf(branchIndex: number) {
  return {
    self: wrap12(branchIndex),
    opposite: wrap12(branchIndex + 6),
    triadA: wrap12(branchIndex + 4),
    triadB: wrap12(branchIndex + 8)
  };
}

export function yearYinYangOf(stem: string) {
  return YANG_STEMS.has(stem) ? "阳" : "阴";
}
