/**
 * 四课：日干寄宫上神、干阴、日支上神、支阴。第一课下神用日干本身论生克。
 */
import {
  STEM_LODGING,
  elementOf,
  generates,
  overcomes,
  yinYangOf
} from "./data/constants";
import { heavenOn } from "./tiandipan";
import type { Branch, KeRelation, SiKeChart, SiKeItem, Stem, TianDiPan } from "./types";

function relationOf(lower: string, upper: Branch): { relation: KeRelation; text: string } {
  const lowerEl = elementOf(lower);
  const upperEl = elementOf(upper);
  if (overcomes(lowerEl, upperEl)) {
    return { relation: "下贼上", text: `${lower}${lowerEl}克${upper}${upperEl}，下贼上` };
  }
  if (overcomes(upperEl, lowerEl)) {
    return { relation: "上克下", text: `${upper}${upperEl}克${lower}${lowerEl}，上克下` };
  }
  if (generates(lowerEl, upperEl)) {
    return { relation: "下生上", text: `${lower}${lowerEl}生${upper}${upperEl}` };
  }
  if (generates(upperEl, lowerEl)) {
    return { relation: "上生下", text: `${upper}${upperEl}生${lower}${lowerEl}` };
  }
  return { relation: "比和", text: `${lower}与${upper}同属${lowerEl}，比和` };
}

function makeKe(
  index: 1 | 2 | 3 | 4,
  label: string,
  upper: Branch,
  lower: string,
  lowerKind: "stem" | "branch",
  earth: Branch
): SiKeItem {
  const judged = relationOf(lower, upper);
  return {
    index,
    label,
    upper,
    lower,
    lowerKind,
    earth,
    upperElement: elementOf(upper),
    lowerElement: elementOf(lower),
    upperYinYang: yinYangOf(upper),
    lowerYinYang: yinYangOf(lower),
    relation: judged.relation,
    relationText: judged.text
  };
}

export function buildSiKe(pan: TianDiPan, dayStem: Stem, dayBranch: Branch): SiKeChart {
  const lodging = STEM_LODGING[dayStem];
  const ganShang = heavenOn(pan, lodging);
  const ganYin = heavenOn(pan, ganShang);
  const zhiShang = heavenOn(pan, dayBranch);
  const zhiYin = heavenOn(pan, zhiShang);
  const items: [SiKeItem, SiKeItem, SiKeItem, SiKeItem] = [
    makeKe(1, "第一课 日干", ganShang, dayStem, "stem", lodging),
    makeKe(2, "第二课 干阴", ganYin, ganShang, "branch", ganShang),
    makeKe(3, "第三课 日支", zhiShang, dayBranch, "branch", dayBranch),
    makeKe(4, "第四课 支阴", zhiYin, zhiShang, "branch", zhiShang)
  ];
  const unique = new Set(items.map((item) => `${item.upper}@${item.earth}`));
  return {
    items,
    uniqueCount: unique.size,
    ganShang,
    zhiShang,
    ganYin,
    zhiYin,
    lodging
  };
}

export function uniqueKeItems(sike: SiKeChart): SiKeItem[] {
  const seen = new Set<string>();
  const result: SiKeItem[] = [];
  for (const item of sike.items) {
    const key = `${item.index}:${item.upper}@${item.earth}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}
