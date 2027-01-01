/**
 * 六神按日干起例，从初爻向上排。只作辅助取象。
 */
import type { SpiritName } from "./types";

export const SPIRIT_ORDER: SpiritName[] = ["青龙", "朱雀", "勾陈", "螣蛇", "白虎", "玄武"];

export const SPIRIT_START: Record<string, SpiritName> = {
  甲: "青龙",
  乙: "青龙",
  丙: "朱雀",
  丁: "朱雀",
  戊: "勾陈",
  己: "螣蛇",
  庚: "白虎",
  辛: "白虎",
  壬: "玄武",
  癸: "玄武"
};

export function spiritsFromDayStem(dayStem: string): SpiritName[] {
  const start = SPIRIT_START[dayStem];
  if (!start) throw new Error(`未知日干，无法起六神：${dayStem}`);
  const startIndex = SPIRIT_ORDER.indexOf(start);
  return Array.from({ length: 6 }, (_, index) => SPIRIT_ORDER[(startIndex + index) % 6]);
}
