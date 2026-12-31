/**
 * 八卦模块。先天数：1乾 2兑 3离 4震 5巽 6坎 7艮 8坤。
 * 三爻一律自下而上保存，计算只依据阴阳数组，不依据卦名字符串。
 */
import type { Trigram, TrigramId, Yao, YaoTriple } from "./types";

export const TRIGRAMS: readonly Trigram[] = [
  { id: "qian", number: 1, name: "乾", symbol: "☰", element: "金", lines: [1, 1, 1], image: "天" },
  { id: "dui", number: 2, name: "兑", symbol: "☱", element: "金", lines: [1, 1, 0], image: "泽" },
  { id: "li", number: 3, name: "离", symbol: "☲", element: "火", lines: [1, 0, 1], image: "火" },
  { id: "zhen", number: 4, name: "震", symbol: "☳", element: "木", lines: [1, 0, 0], image: "雷" },
  { id: "xun", number: 5, name: "巽", symbol: "☴", element: "木", lines: [0, 1, 1], image: "风" },
  { id: "kan", number: 6, name: "坎", symbol: "☵", element: "水", lines: [0, 1, 0], image: "水" },
  { id: "gen", number: 7, name: "艮", symbol: "☶", element: "土", lines: [0, 0, 1], image: "山" },
  { id: "kun", number: 8, name: "坤", symbol: "☷", element: "土", lines: [0, 0, 0], image: "地" }
] as const;

const BY_NUMBER = new Map(TRIGRAMS.map((item) => [item.number, item]));
const BY_ID = new Map(TRIGRAMS.map((item) => [item.id, item]));
const BY_LINES = new Map(TRIGRAMS.map((item) => [linesKey(item.lines), item]));

export function linesKey(lines: readonly Yao[]): string {
  return lines.join("");
}

export function trigramByNumber(value: number): Trigram {
  const found = BY_NUMBER.get(value as Trigram["number"]);
  if (!found) throw new Error(`八卦数超出范围：${value}`);
  return found;
}

export function trigramById(id: TrigramId): Trigram {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`未知八卦：${id}`);
  return found;
}

export function trigramFromLines(lines: readonly Yao[]): Trigram {
  if (lines.length !== 3 || lines.some((yao) => yao !== 0 && yao !== 1)) {
    throw new Error("三爻数组必须是长度为 3 的阴阳值。");
  }
  const found = BY_LINES.get(linesKey(lines));
  if (!found) throw new Error(`无法识别三爻结构：${linesKey(lines)}`);
  return found;
}

export function cloneTriple(lines: YaoTriple): YaoTriple {
  return [lines[0], lines[1], lines[2]];
}

export function remainderEight(value: bigint): number {
  const rem = Number(value % 8n);
  return rem === 0 ? 8 : rem;
}

export function remainderSix(value: bigint): number {
  const rem = Number(value % 6n);
  return rem === 0 ? 6 : rem;
}
