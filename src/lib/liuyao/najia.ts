/**
 * 通行纳甲表。内卦装初至三爻，外卦装四至上爻，一律自下而上。
 */
import { branchElement } from "./wuxing";
import type { Hexagram, NajiaLine, TrigramId, YaoSix } from "./types";

type NajiaSeed = {
  innerStem: string;
  innerBranches: [string, string, string];
  outerStem: string;
  outerBranches: [string, string, string];
};

export const NAJIA_TABLE: Record<TrigramId, NajiaSeed> = {
  qian: { innerStem: "甲", innerBranches: ["子", "寅", "辰"], outerStem: "壬", outerBranches: ["午", "申", "戌"] },
  kun: { innerStem: "乙", innerBranches: ["未", "巳", "卯"], outerStem: "癸", outerBranches: ["丑", "亥", "酉"] },
  zhen: { innerStem: "庚", innerBranches: ["子", "寅", "辰"], outerStem: "庚", outerBranches: ["午", "申", "戌"] },
  xun: { innerStem: "辛", innerBranches: ["丑", "亥", "酉"], outerStem: "辛", outerBranches: ["未", "巳", "卯"] },
  kan: { innerStem: "戊", innerBranches: ["寅", "辰", "午"], outerStem: "戊", outerBranches: ["申", "戌", "子"] },
  li: { innerStem: "己", innerBranches: ["卯", "丑", "亥"], outerStem: "己", outerBranches: ["酉", "未", "巳"] },
  gen: { innerStem: "丙", innerBranches: ["辰", "午", "申"], outerStem: "丙", outerBranches: ["戌", "子", "寅"] },
  dui: { innerStem: "丁", innerBranches: ["巳", "卯", "丑"], outerStem: "丁", outerBranches: ["亥", "酉", "未"] }
};

function lineNajia(position: 1 | 2 | 3 | 4 | 5 | 6, stem: string, branch: string): NajiaLine {
  return {
    position,
    stem,
    branch,
    element: branchElement(branch),
    ganZhi: `${stem}${branch}`
  };
}

export function najiaForTrigrams(lower: TrigramId, upper: TrigramId): NajiaLine[] {
  const inner = NAJIA_TABLE[lower];
  const outer = NAJIA_TABLE[upper];
  if (!inner || !outer) throw new Error(`缺少纳甲表：${lower}/${upper}`);
  return [
    lineNajia(1, inner.innerStem, inner.innerBranches[0]),
    lineNajia(2, inner.innerStem, inner.innerBranches[1]),
    lineNajia(3, inner.innerStem, inner.innerBranches[2]),
    lineNajia(4, outer.outerStem, outer.outerBranches[0]),
    lineNajia(5, outer.outerStem, outer.outerBranches[1]),
    lineNajia(6, outer.outerStem, outer.outerBranches[2])
  ];
}

export function najiaForHexagram(hexagram: Hexagram): NajiaLine[] {
  return najiaForTrigrams(hexagram.lower.id, hexagram.upper.id);
}

export function najiaForLines(lines: YaoSix, lower: TrigramId, upper: TrigramId): NajiaLine[] {
  void lines;
  return najiaForTrigrams(lower, upper);
}
