/**
 * 八卦基础表。二进制自下而上，1 阳 0 阴。
 */
import type { Trigram, TrigramId, Yao } from "./types";

export const TRIGRAMS: readonly Trigram[] = [
  { id: "qian", name: "乾", symbol: "☰", element: "金", direction: "西北", lines: [1, 1, 1], binary: "111" },
  { id: "dui", name: "兑", symbol: "☱", element: "金", direction: "西", lines: [1, 1, 0], binary: "110" },
  { id: "li", name: "离", symbol: "☲", element: "火", direction: "南", lines: [1, 0, 1], binary: "101" },
  { id: "zhen", name: "震", symbol: "☳", element: "木", direction: "东", lines: [1, 0, 0], binary: "100" },
  { id: "xun", name: "巽", symbol: "☴", element: "木", direction: "东南", lines: [0, 1, 1], binary: "011" },
  { id: "kan", name: "坎", symbol: "☵", element: "水", direction: "北", lines: [0, 1, 0], binary: "010" },
  { id: "gen", name: "艮", symbol: "☶", element: "土", direction: "东北", lines: [0, 0, 1], binary: "001" },
  { id: "kun", name: "坤", symbol: "☷", element: "土", direction: "西南", lines: [0, 0, 0], binary: "000" }
] as const;

const BY_ID = new Map(TRIGRAMS.map((item) => [item.id, item]));
const BY_LINES = new Map(TRIGRAMS.map((item) => [item.binary, item]));

export function trigramById(id: TrigramId): Trigram {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`未知八卦：${id}`);
  return found;
}

export function trigramFromLines(lines: readonly Yao[]): Trigram {
  if (lines.length !== 3 || lines.some((yao) => yao !== 0 && yao !== 1)) {
    throw new Error("三爻数组必须是长度为 3 的阴阳值。");
  }
  const found = BY_LINES.get(lines.join(""));
  if (!found) throw new Error(`无法识别三爻结构：${lines.join("")}`);
  return found;
}

export function linesKey(lines: readonly Yao[]) {
  return lines.join("");
}
