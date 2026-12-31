/**
 * 干支关系唯一计算入口。合冲刑害、三合半合拱合、合化条件都在这里判定，
 * core.ts 与 lookups.ts 只复用本文件，避免同一关系被两套规则重复计入。
 */
import type { GanzhiRelation, PillarKey, WuXing } from "./types";

const STEM_ELEMENT: Record<string, WuXing> = {
  甲: "wood", 乙: "wood", 丙: "fire", 丁: "fire", 戊: "earth",
  己: "earth", 庚: "metal", 辛: "metal", 壬: "water", 癸: "water"
};
const BRANCH_ELEMENT: Record<string, WuXing> = {
  子: "water", 丑: "earth", 寅: "wood", 卯: "wood", 辰: "earth", 巳: "fire",
  午: "fire", 未: "earth", 申: "metal", 酉: "metal", 戌: "earth", 亥: "water"
};

export type VisiblePillar = {
  key: PillarKey | string;
  label: string;
  stem: string;
  branch: string;
};

const GENERATE: Record<WuXing, WuXing> = {
  wood: "fire",
  fire: "earth",
  earth: "metal",
  metal: "water",
  water: "wood"
};

export const STEM_HE: Array<[string, string, WuXing]> = [
  ["甲", "己", "earth"],
  ["乙", "庚", "metal"],
  ["丙", "辛", "water"],
  ["丁", "壬", "wood"],
  ["戊", "癸", "fire"]
];
export const STEM_CHONG: Array<[string, string]> = [
  ["甲", "庚"],
  ["乙", "辛"],
  ["丙", "壬"],
  ["丁", "癸"]
];
export const BRANCH_HE: Array<[string, string, WuXing]> = [
  ["子", "丑", "earth"],
  ["寅", "亥", "wood"],
  ["卯", "戌", "fire"],
  ["辰", "酉", "metal"],
  ["巳", "申", "water"],
  ["午", "未", "earth"]
];
export const BRANCH_CHONG: Array<[string, string]> = [
  ["子", "午"],
  ["丑", "未"],
  ["寅", "申"],
  ["卯", "酉"],
  ["辰", "戌"],
  ["巳", "亥"]
];
const BRANCH_HAI: Array<[string, string]> = [
  ["子", "未"],
  ["丑", "午"],
  ["寅", "巳"],
  ["卯", "辰"],
  ["申", "亥"],
  ["酉", "戌"]
];
const BRANCH_PO: Array<[string, string]> = [
  ["子", "酉"],
  ["卯", "午"],
  ["辰", "丑"],
  ["未", "戌"],
  ["寅", "亥"],
  ["巳", "申"]
];
const XING_GROUPS = [
  { members: ["寅", "巳", "申"], name: "寅巳申" },
  { members: ["丑", "戌", "未"], name: "丑戌未" }
];
const SELF_XING = ["辰", "午", "酉", "亥"];
export const SANHE_GROUPS = [
  { name: "申子辰", members: ["申", "子", "辰"], element: "water" as WuXing, birth: "申", peak: "子", tomb: "辰" },
  { name: "亥卯未", members: ["亥", "卯", "未"], element: "wood" as WuXing, birth: "亥", peak: "卯", tomb: "未" },
  { name: "寅午戌", members: ["寅", "午", "戌"], element: "fire" as WuXing, birth: "寅", peak: "午", tomb: "戌" },
  { name: "巳酉丑", members: ["巳", "酉", "丑"], element: "metal" as WuXing, birth: "巳", peak: "酉", tomb: "丑" }
];
export const SANHUI_GROUPS = [
  { name: "寅卯辰", members: ["寅", "卯", "辰"], element: "wood" as WuXing },
  { name: "巳午未", members: ["巳", "午", "未"], element: "fire" as WuXing },
  { name: "申酉戌", members: ["申", "酉", "戌"], element: "metal" as WuXing },
  { name: "亥子丑", members: ["亥", "子", "丑"], element: "water" as WuXing }
];

const ELEMENT_NAME: Record<WuXing, string> = { wood: "木", fire: "火", earth: "土", metal: "金", water: "水" };

function pairHit(pairs: Array<[string, string] | [string, string, WuXing]>, a: string, b: string) {
  return pairs.some(([left, right]) => (left === a && right === b) || (left === b && right === a));
}

function heHuaElement(pairs: Array<[string, string, WuXing]>, a: string, b: string) {
  return pairs.find(([left, right]) => (left === a && right === b) || (left === b && right === a))?.[2] || null;
}

function uniquePillars(pillars: Array<VisiblePillar | null | undefined>) {
  return pillars.filter((item): item is VisiblePillar => Boolean(item && item.stem && item.branch));
}

function monthSupportsHua(monthBranch: string, hua: WuXing) {
  const monthElement = BRANCH_ELEMENT[monthBranch];
  if (!monthElement) return false;
  return monthElement === hua || GENERATE[monthElement] === hua;
}

function huaRevealed(pillars: VisiblePillar[], hua: WuXing) {
  return pillars.some((item) => STEM_ELEMENT[item.stem] === hua);
}

function stemClashed(pillars: VisiblePillar[], stem: string, skipLabels: string[]) {
  return pillars.some((item) => !skipLabels.includes(item.label) && pairHit(STEM_CHONG, item.stem, stem));
}

function branchClashed(pillars: VisiblePillar[], branch: string, skipLabels: string[]) {
  return pillars.some((item) => !skipLabels.includes(item.label) && pairHit(BRANCH_CHONG, item.branch, branch));
}

function judgeHeHua(
  pillars: VisiblePillar[],
  monthBranch: string,
  hua: WuXing,
  leftLabel: string,
  rightLabel: string,
  kind: "stem" | "branch",
  left: string,
  right: string
): GanzhiRelation["hua"] {
  const skip = [leftLabel, rightLabel];
  const broken = kind === "stem"
    ? stemClashed(pillars, left, skip) || stemClashed(pillars, right, skip)
    : branchClashed(pillars, left, skip) || branchClashed(pillars, right, skip);
  if (broken) return "合而不化";
  if (monthSupportsHua(monthBranch, hua) && huaRevealed(pillars, hua)) return "合化";
  return "合而不化";
}

function huaText(hua: GanzhiRelation["hua"], element?: WuXing) {
  if (hua === "合化" && element) return `合化成${ELEMENT_NAME[element]}。`;
  if (hua === "成局" && element) return `三支齐全，成${ELEMENT_NAME[element]}局并具备合化条件。`;
  if (hua === "成局未化" && element) return `成${ELEMENT_NAME[element]}局，尚未合化。`;
  if (hua === "合而不化") return "合而不化。";
  return "";
}

export function classifySanheHit(present: string[], group: (typeof SANHE_GROUPS)[number]) {
  if (present.length === 3) return "三合" as const;
  const hasBirth = present.includes(group.birth);
  const hasPeak = present.includes(group.peak);
  const hasTomb = present.includes(group.tomb);
  if (hasBirth && hasPeak) return "生地半合" as const;
  if (hasPeak && hasTomb) return "墓地半合" as const;
  if (hasBirth && hasTomb && !hasPeak) return "拱合" as const;
  return "拱合" as const;
}

export function analyzeGanzhiRelations(
  pillars: Array<VisiblePillar | null | undefined>,
  monthBranch?: string
): GanzhiRelation[] {
  const visible = uniquePillars(pillars);
  const month = monthBranch || visible.find((item) => item.label === "月柱" || item.key === "month")?.branch || visible[1]?.branch || "";
  const relations: GanzhiRelation[] = [];
  const seen = new Set<string>();

  const push = (relation: GanzhiRelation) => {
    const key = `${relation.scope}|${relation.type}|${relation.comboKind || ""}|${[...relation.members].sort().join("")}|${[...relation.pillars].sort().join("")}`;
    if (seen.has(key)) return;
    seen.add(key);
    relations.push(relation);
  };

  for (let i = 0; i < visible.length; i += 1) {
    for (let j = i + 1; j < visible.length; j += 1) {
      const left = visible[i];
      const right = visible[j];
      const stemHua = heHuaElement(STEM_HE, left.stem, right.stem);
      if (stemHua) {
        const hua = judgeHeHua(visible, month, stemHua, left.label, right.label, "stem", left.stem, right.stem);
        push({
          type: "合",
          scope: "天干",
          members: [left.stem, right.stem],
          pillars: [left.label, right.label],
          comboKind: "五合",
          hua,
          huaElement: stemHua,
          detail: `${left.label}${left.stem}与${right.label}${right.stem}构成天干五合，化神为${ELEMENT_NAME[stemHua]}。${huaText(hua, stemHua)}`
        });
      }
      if (pairHit(STEM_CHONG, left.stem, right.stem)) {
        push({
          type: "冲",
          scope: "天干",
          members: [left.stem, right.stem],
          pillars: [left.label, right.label],
          detail: `${left.label}${left.stem}与${right.label}${right.stem}构成天干相冲。`
        });
      }
      const branchHua = heHuaElement(BRANCH_HE, left.branch, right.branch);
      if (branchHua) {
        const hua = judgeHeHua(visible, month, branchHua, left.label, right.label, "branch", left.branch, right.branch);
        push({
          type: "合",
          scope: "地支",
          members: [left.branch, right.branch],
          pillars: [left.label, right.label],
          comboKind: "六合",
          hua,
          huaElement: branchHua,
          detail: `${left.label}${left.branch}与${right.label}${right.branch}构成地支六合，化神为${ELEMENT_NAME[branchHua]}。${huaText(hua, branchHua)}`
        });
      }
      if (pairHit(BRANCH_CHONG, left.branch, right.branch)) {
        push({
          type: "冲",
          scope: "地支",
          members: [left.branch, right.branch],
          pillars: [left.label, right.label],
          detail: `${left.label}${left.branch}与${right.label}${right.branch}构成地支六冲。`
        });
      }
      if (pairHit(BRANCH_HAI, left.branch, right.branch)) {
        push({
          type: "害",
          scope: "地支",
          members: [left.branch, right.branch],
          pillars: [left.label, right.label],
          detail: `${left.label}${left.branch}与${right.label}${right.branch}构成地支六害。`
        });
      }
      if (pairHit(BRANCH_PO, left.branch, right.branch)) {
        push({
          type: "破",
          scope: "地支",
          members: [left.branch, right.branch],
          pillars: [left.label, right.label],
          detail: `${left.label}${left.branch}与${right.label}${right.branch}构成地支相破。`
        });
      }
      if (
        (left.branch === "子" && right.branch === "卯") ||
        (left.branch === "卯" && right.branch === "子")
      ) {
        push({
          type: "刑",
          scope: "地支",
          members: [left.branch, right.branch],
          pillars: [left.label, right.label],
          comboKind: "相刑",
          detail: `${left.label}${left.branch}与${right.label}${right.branch}构成子卯相刑。`
        });
      }
    }
  }

  SELF_XING.forEach((branch) => {
    const hits = visible.filter((item) => item.branch === branch);
    if (hits.length < 2) return;
    push({
      type: "刑",
      scope: "地支",
      members: hits.map((item) => item.branch),
      pillars: hits.map((item) => item.label),
      comboKind: "自刑",
      detail: `${hits.map((item) => item.label).join("、")}同见${branch}，构成${branch}${branch}自刑。同支多见只记一次。`
    });
  });

  const branches = visible.map((item) => item.branch);
  XING_GROUPS.forEach((group) => {
    const present = group.members.filter((item) => branches.includes(item));
    if (present.length < 2) return;
    const labels = visible.filter((item) => present.includes(item.branch)).map((item) => item.label);
    const complete = present.length === 3;
    push({
      type: "刑",
      scope: "地支",
      members: present,
      pillars: labels,
      comboKind: complete ? "三刑" : "相刑",
      detail: complete
        ? `命盘地支见${group.members.join("、")}，构成${group.name}三刑。`
        : `命盘地支见${present.join("、")}，构成${group.name}相刑，尚未三支齐全。`
    });
  });

  SANHE_GROUPS.forEach((group) => {
    const present = group.members.filter((item) => branches.includes(item));
    if (present.length < 2) return;
    const labels = visible.filter((item) => present.includes(item.branch)).map((item) => item.label);
    const kind = classifySanheHit(present, group);
    if (kind === "三合") {
      const hua: GanzhiRelation["hua"] = monthSupportsHua(month, group.element) && huaRevealed(visible, group.element) ? "成局" : "成局未化";
      push({
        type: "三合",
        scope: "地支",
        members: present,
        pillars: labels,
        comboKind: "三合",
        hua,
        huaElement: group.element,
        detail: `命盘地支成${group.name}三合。${huaText(hua, group.element)}`
      });
      return;
    }
    if (kind === "拱合") {
      push({
        type: "拱合",
        scope: "地支",
        members: present,
        pillars: labels,
        comboKind: "拱合",
        hua: "拱合",
        huaElement: group.element,
        detail: `命盘地支见${present.join("、")}，属${group.name}拱合，缺帝旺${group.peak}，不成三合局。`
      });
      return;
    }
    push({
      type: "半合",
      scope: "地支",
      members: present,
      pillars: labels,
      comboKind: kind,
      hua: "半合",
      huaElement: group.element,
      detail: `命盘地支见${present.join("、")}，属${group.name}${kind}，未成三合局。`
    });
  });

  SANHUI_GROUPS.forEach((group) => {
    const present = group.members.filter((item) => branches.includes(item));
    if (present.length < 3) return;
    push({
      type: "会",
      scope: "地支",
      members: group.members,
      pillars: visible.filter((item) => group.members.includes(item.branch)).map((item) => item.label),
      comboKind: "三会",
      hua: "成局",
      huaElement: group.element,
      detail: `命盘地支成${group.name}三会，五行属${ELEMENT_NAME[group.element]}。`
    });
  });

  return relations;
}

export function relationsInvolving(relations: GanzhiRelation[], labels: string[]) {
  return relations.filter((item) => item.pillars.some((label) => labels.includes(label)));
}

export function isStemHe(a: string, b: string) {
  return Boolean(heHuaElement(STEM_HE, a, b));
}

export function isStemChong(a: string, b: string) {
  return pairHit(STEM_CHONG, a, b);
}
