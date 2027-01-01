/**
 * 生年四化采用单一完整十天干表。
 * 口径：通行《紫微斗数全书》／中州派常用表。
 * 庚干：太阳禄、武曲权、太阴科、天同忌。
 * 壬干：天梁禄、紫微权、左辅科、武曲忌。
 * 第一版只安生年干四化，不混入宫干飞化与自化。
 */
import type { ZiweiSihuaKind } from "../types";

export const SIHUA_SCHOOL = "通行全书／中州口径";
export const SIHUA_SCHOOL_NOTE =
  "生年四化采用通行《紫微斗数全书》与中州派常用十天干表：庚干太阳化禄、武曲化权、太阴化科、天同化忌；壬干天梁化禄、紫微化权、左辅化科、武曲化忌。本版只安生年干四化，不排宫干飞化与自化。";

export const SIHUA_TABLE: Record<string, Record<ZiweiSihuaKind, string>> = {
  甲: { 禄: "廉贞", 权: "破军", 科: "武曲", 忌: "太阳" },
  乙: { 禄: "天机", 权: "天梁", 科: "紫微", 忌: "太阴" },
  丙: { 禄: "天同", 权: "天机", 科: "文昌", 忌: "廉贞" },
  丁: { 禄: "太阴", 权: "天同", 科: "天机", 忌: "巨门" },
  戊: { 禄: "贪狼", 权: "太阴", 科: "右弼", 忌: "天机" },
  己: { 禄: "武曲", 权: "贪狼", 科: "天梁", 忌: "文曲" },
  庚: { 禄: "太阳", 权: "武曲", 科: "太阴", 忌: "天同" },
  辛: { 禄: "巨门", 权: "太阳", 科: "文曲", 忌: "文昌" },
  壬: { 禄: "天梁", 权: "紫微", 科: "左辅", 忌: "武曲" },
  癸: { 禄: "破军", 权: "巨门", 科: "太阴", 忌: "贪狼" }
};

export const SIHUA_ORDER: ZiweiSihuaKind[] = ["禄", "权", "科", "忌"];

export function sihuaOfStem(stem: string) {
  const row = SIHUA_TABLE[stem];
  if (!row) throw new Error(`四化表缺少天干：${stem}`);
  return row;
}
