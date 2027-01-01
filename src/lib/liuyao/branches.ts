/**
 * 地支关系。三合必须三支齐见才记成局。
 */
import type { BranchRelation } from "./types";

export const CLASH_PAIRS: [string, string][] = [
  ["子", "午"],
  ["丑", "未"],
  ["寅", "申"],
  ["卯", "酉"],
  ["辰", "戌"],
  ["巳", "亥"]
];

export const COMBINE_PAIRS: [string, string][] = [
  ["子", "丑"],
  ["寅", "亥"],
  ["卯", "戌"],
  ["辰", "酉"],
  ["巳", "申"],
  ["午", "未"]
];

export const HARM_PAIRS: [string, string][] = [
  ["子", "未"],
  ["丑", "午"],
  ["寅", "巳"],
  ["卯", "辰"],
  ["申", "亥"],
  ["酉", "戌"]
];

export const TRIPLE_HARMONY = [
  { branches: ["申", "子", "辰"], element: "水" },
  { branches: ["亥", "卯", "未"], element: "木" },
  { branches: ["寅", "午", "戌"], element: "火" },
  { branches: ["巳", "酉", "丑"], element: "金" }
] as const;

export const PUNISH_GROUPS = [
  { branches: ["寅", "巳", "申"], kind: "三刑" as const },
  { branches: ["丑", "戌", "未"], kind: "三刑" as const },
  { branches: ["子", "卯"], kind: "三刑" as const }
];

export const SELF_PUNISH = ["辰", "午", "酉", "亥"];

export function isClash(a: string, b: string) {
  return CLASH_PAIRS.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
}

export function isCombine(a: string, b: string) {
  return COMBINE_PAIRS.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
}

export function isHarm(a: string, b: string) {
  return HARM_PAIRS.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
}

export function clashOf(branch: string) {
  const pair = CLASH_PAIRS.find(([x, y]) => x === branch || y === branch);
  if (!pair) throw new Error(`无法取冲：${branch}`);
  return pair[0] === branch ? pair[1] : pair[0];
}

export function collectBranchRelations(branches: string[]): BranchRelation[] {
  const unique = [...new Set(branches.filter(Boolean))];
  const relations: BranchRelation[] = [];

  for (const [a, b] of CLASH_PAIRS) {
    if (unique.includes(a) && unique.includes(b)) {
      relations.push({ kind: "六冲", branches: [a, b], complete: true, note: `${a}${b}相冲` });
    }
  }
  for (const [a, b] of COMBINE_PAIRS) {
    if (unique.includes(a) && unique.includes(b)) {
      relations.push({ kind: "六合", branches: [a, b], complete: true, note: `${a}${b}相合` });
    }
  }
  for (const [a, b] of HARM_PAIRS) {
    if (unique.includes(a) && unique.includes(b)) {
      relations.push({ kind: "六害", branches: [a, b], complete: true, note: `${a}${b}相害` });
    }
  }
  for (const group of TRIPLE_HARMONY) {
    const hit = group.branches.filter((item) => unique.includes(item));
    if (hit.length === 3) {
      relations.push({
        kind: "三合",
        branches: [...group.branches],
        complete: true,
        note: `${group.branches.join("")}三合${group.element}局已成`
      });
    } else if (hit.length === 2) {
      relations.push({
        kind: "半合",
        branches: hit,
        complete: false,
        note: `${hit.join("")}只见两支，未成${group.element}局`
      });
    }
  }
  for (const group of PUNISH_GROUPS) {
    const hit = group.branches.filter((item) => unique.includes(item));
    if (group.branches.length === 2 && hit.length === 2) {
      relations.push({ kind: "三刑", branches: hit, complete: true, note: `${hit.join("")}相刑` });
    } else if (hit.length >= 2) {
      relations.push({
        kind: "三刑",
        branches: hit,
        complete: hit.length === 3,
        note: hit.length === 3 ? `${hit.join("")}三刑齐全` : `${hit.join("")}见刑，尚未三支齐全`
      });
    }
  }
  for (const branch of SELF_PUNISH) {
    if (branches.filter((item) => item === branch).length >= 2) {
      relations.push({ kind: "自刑", branches: [branch, branch], complete: true, note: `${branch}${branch}自刑` });
    }
  }
  return relations;
}
