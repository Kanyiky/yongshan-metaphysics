/**
 * 二十四节气 × 上中下三元局数表。
 * 冬至至芒种为阳遁，夏至至大雪为阴遁。
 */
import type { DunType, YuanType } from "../types";

export type JuTableRow = {
  jieqi: string;
  dun: DunType;
  upper: number;
  middle: number;
  lower: number;
};

export const JU_TABLE: JuTableRow[] = [
  { jieqi: "冬至", dun: "yang", upper: 1, middle: 7, lower: 4 },
  { jieqi: "小寒", dun: "yang", upper: 2, middle: 8, lower: 5 },
  { jieqi: "大寒", dun: "yang", upper: 3, middle: 9, lower: 6 },
  { jieqi: "立春", dun: "yang", upper: 8, middle: 5, lower: 2 },
  { jieqi: "雨水", dun: "yang", upper: 9, middle: 6, lower: 3 },
  { jieqi: "惊蛰", dun: "yang", upper: 1, middle: 7, lower: 4 },
  { jieqi: "春分", dun: "yang", upper: 3, middle: 9, lower: 6 },
  { jieqi: "清明", dun: "yang", upper: 4, middle: 1, lower: 7 },
  { jieqi: "谷雨", dun: "yang", upper: 5, middle: 2, lower: 8 },
  { jieqi: "立夏", dun: "yang", upper: 4, middle: 1, lower: 7 },
  { jieqi: "小满", dun: "yang", upper: 5, middle: 2, lower: 8 },
  { jieqi: "芒种", dun: "yang", upper: 6, middle: 3, lower: 9 },
  { jieqi: "夏至", dun: "yin", upper: 9, middle: 3, lower: 6 },
  { jieqi: "小暑", dun: "yin", upper: 8, middle: 2, lower: 5 },
  { jieqi: "大暑", dun: "yin", upper: 7, middle: 1, lower: 4 },
  { jieqi: "立秋", dun: "yin", upper: 2, middle: 5, lower: 8 },
  { jieqi: "处暑", dun: "yin", upper: 1, middle: 4, lower: 7 },
  { jieqi: "白露", dun: "yin", upper: 9, middle: 3, lower: 6 },
  { jieqi: "秋分", dun: "yin", upper: 7, middle: 1, lower: 4 },
  { jieqi: "寒露", dun: "yin", upper: 6, middle: 9, lower: 3 },
  { jieqi: "霜降", dun: "yin", upper: 5, middle: 8, lower: 2 },
  { jieqi: "立冬", dun: "yin", upper: 6, middle: 9, lower: 3 },
  { jieqi: "小雪", dun: "yin", upper: 5, middle: 8, lower: 2 },
  { jieqi: "大雪", dun: "yin", upper: 4, middle: 7, lower: 1 }
];

export const JIEQI_NAMES = JU_TABLE.map((row) => row.jieqi);

export const YUAN_BY_BRANCH: Record<string, YuanType> = {
  子: "upper",
  午: "upper",
  卯: "upper",
  酉: "upper",
  寅: "middle",
  申: "middle",
  巳: "middle",
  亥: "middle",
  辰: "lower",
  戌: "lower",
  丑: "lower",
  未: "lower"
};

export const YUAN_LABEL: Record<YuanType, string> = {
  upper: "上元",
  middle: "中元",
  lower: "下元"
};

export const DUN_LABEL: Record<DunType, string> = {
  yang: "阳遁",
  yin: "阴遁"
};

export function juRowOf(jieqi: string): JuTableRow {
  const row = JU_TABLE.find((item) => item.jieqi === jieqi);
  if (!row) throw new Error(`节气不在奇门局表中：${jieqi}`);
  return row;
}

export function juOf(jieqi: string, yuan: YuanType): { dun: DunType; ju: number } {
  const row = juRowOf(jieqi);
  return { dun: row.dun, ju: row[yuan] };
}

export function assertJuTableComplete() {
  if (JU_TABLE.length !== 24) throw new Error("局表必须覆盖二十四节气。");
  const yang = new Set<number>();
  const yin = new Set<number>();
  JU_TABLE.forEach((row) => {
    [row.upper, row.middle, row.lower].forEach((ju) => {
      if (ju < 1 || ju > 9) throw new Error(`局数越界：${row.jieqi} ${ju}`);
      if (row.dun === "yang") yang.add(ju);
      else yin.add(ju);
    });
  });
  for (let ju = 1; ju <= 9; ju += 1) {
    if (!yang.has(ju) || !yin.has(ju)) throw new Error(`十八局不可达：${ju}`);
  }
}
