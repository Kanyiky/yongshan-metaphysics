import type { RelativeName, WangShuai, WuXing } from "./types";

export const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
export const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;

export const BRANCH_ELEMENT: Record<string, WuXing> = {
  子: "水",
  丑: "土",
  寅: "木",
  卯: "木",
  辰: "土",
  巳: "火",
  午: "火",
  未: "土",
  申: "金",
  酉: "金",
  戌: "土",
  亥: "水"
};

export const STEM_ELEMENT: Record<string, WuXing> = {
  甲: "木",
  乙: "木",
  丙: "火",
  丁: "火",
  戊: "土",
  己: "土",
  庚: "金",
  辛: "金",
  壬: "水",
  癸: "水"
};

const GENERATES: Record<WuXing, WuXing> = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
const OVERCOMES: Record<WuXing, WuXing> = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };

export function generates(from: WuXing, to: WuXing) {
  return GENERATES[from] === to;
}

export function overcomes(from: WuXing, to: WuXing) {
  return OVERCOMES[from] === to;
}

export function branchElement(branch: string): WuXing {
  const element = BRANCH_ELEMENT[branch];
  if (!element) throw new Error(`未知地支：${branch}`);
  return element;
}

export function relativeOf(palace: WuXing, line: WuXing): RelativeName {
  if (palace === line) return "兄弟";
  if (generates(line, palace)) return "父母";
  if (generates(palace, line)) return "子孙";
  if (overcomes(palace, line)) return "妻财";
  if (overcomes(line, palace)) return "官鬼";
  throw new Error(`无法判定六亲：宫${palace} 爻${line}`);
}

export function relationLabel(from: WuXing, to: WuXing): string {
  if (from === to) return "比和";
  if (generates(from, to)) return "生";
  if (generates(to, from)) return "被生";
  if (overcomes(from, to)) return "克";
  if (overcomes(to, from)) return "被克";
  return "无直接生克";
}

export function wangShuaiOf(element: WuXing, monthElement: WuXing): WangShuai {
  if (element === monthElement) return "旺";
  if (generates(monthElement, element)) return "相";
  if (generates(element, monthElement)) return "休";
  if (overcomes(element, monthElement)) return "囚";
  return "死";
}

export const TOMB_OF: Record<WuXing, string> = {
  木: "未",
  火: "戌",
  金: "丑",
  水: "辰",
  土: "辰"
};

export const POSITION_NAMES = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"] as const;

export function positionName(position: number) {
  const name = POSITION_NAMES[position - 1];
  if (!name) throw new Error(`爻位必须是 1 至 6：${position}`);
  return name;
}
