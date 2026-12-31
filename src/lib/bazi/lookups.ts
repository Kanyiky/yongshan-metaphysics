/**
 * 确定性传统查表。不改动 core.ts 中已验证的合冲刑害与藏干表，
 * 只补充十二长生、半合分类、三会核对与天干生克等阅读辅助。
 */
import { BRANCHES, BRANCH_META, HIDDEN_STEMS, STEM_META, hiddenStemsOf, tenGod } from "./core";
import type { HiddenStem, PillarKey, TenGodName, WuXing } from "./types";

export const TWELVE_STAGES = [
  "长生", "沐浴", "冠带", "临官", "帝旺", "衰", "病", "死", "墓", "绝", "胎", "养"
] as const;

export type TwelveStage = (typeof TWELVE_STAGES)[number];

/** 阳干顺行、阴干逆行的长生起点。土随火：戊同丙、己同丁，属通行子平表。 */
const CHANGSHENG_START: Record<string, string> = {
  甲: "亥",
  乙: "午",
  丙: "寅",
  丁: "酉",
  戊: "寅",
  己: "酉",
  庚: "巳",
  辛: "子",
  壬: "申",
  癸: "卯"
};

const SANHE_GROUPS = [
  { name: "申子辰", members: ["申", "子", "辰"], element: "water" as WuXing, birth: "申", peak: "子", tomb: "辰" },
  { name: "亥卯未", members: ["亥", "卯", "未"], element: "wood" as WuXing, birth: "亥", peak: "卯", tomb: "未" },
  { name: "寅午戌", members: ["寅", "午", "戌"], element: "fire" as WuXing, birth: "寅", peak: "午", tomb: "戌" },
  { name: "巳酉丑", members: ["巳", "酉", "丑"], element: "metal" as WuXing, birth: "巳", peak: "酉", tomb: "丑" }
];

const SANHUI_GROUPS = [
  { name: "寅卯辰", members: ["寅", "卯", "辰"], element: "wood" as WuXing },
  { name: "巳午未", members: ["巳", "午", "未"], element: "fire" as WuXing },
  { name: "申酉戌", members: ["申", "酉", "戌"], element: "metal" as WuXing },
  { name: "亥子丑", members: ["亥", "子", "丑"], element: "water" as WuXing }
];

const GENERATE: Record<WuXing, WuXing> = {
  wood: "fire",
  fire: "earth",
  earth: "metal",
  metal: "water",
  water: "wood"
};

const RESTRAIN: Record<WuXing, WuXing> = {
  wood: "earth",
  fire: "metal",
  earth: "water",
  metal: "wood",
  water: "fire"
};

export type VisiblePillarRef = {
  key: PillarKey;
  label: string;
  stem: string;
  branch: string;
};

export type HalfComboHit = {
  group: string;
  kind: "三合" | "生地半合" | "墓地半合" | "拱合";
  members: string[];
  pillars: string[];
  element: WuXing;
  detail: string;
};

export type SanhuiHit = {
  group: string;
  members: string[];
  pillars: string[];
  element: WuXing;
  complete: boolean;
  detail: string;
};

export type StemShengKe = {
  from: string;
  to: string;
  fromPillar: string;
  toPillar: string;
  kind: "生" | "克";
  detail: string;
};

function branchIndex(branch: string) {
  return BRANCHES.indexOf(branch as (typeof BRANCHES)[number]);
}

export function twelveStage(stem: string, branch: string): TwelveStage | "" {
  const start = CHANGSHENG_START[stem];
  const meta = STEM_META[stem];
  const startIndex = branchIndex(start);
  const targetIndex = branchIndex(branch);
  if (!start || !meta || startIndex < 0 || targetIndex < 0) return "";
  const offset = meta.yinyang === "yang"
    ? (targetIndex - startIndex + 12) % 12
    : (startIndex - targetIndex + 12) % 12;
  return TWELVE_STAGES[offset];
}

export function twelveStageTable(stem: string) {
  return BRANCHES.map((branch) => ({
    branch,
    stage: twelveStage(stem, branch)
  }));
}

export function hiddenStemTenGods(branch: string, dayStem: string): HiddenStem[] {
  return hiddenStemsOf(branch, dayStem);
}

export function detectSanheAndBanhe(pillars: Array<VisiblePillarRef | null | undefined>): HalfComboHit[] {
  const visible = pillars.filter((item): item is VisiblePillarRef => Boolean(item?.branch));
  const branches = visible.map((item) => item.branch);
  const hits: HalfComboHit[] = [];

  SANHE_GROUPS.forEach((group) => {
    const present = group.members.filter((item) => branches.includes(item));
    if (present.length < 2) return;
    const labels = visible.filter((item) => present.includes(item.branch)).map((item) => item.label);
    if (present.length === 3) {
      hits.push({
        group: group.name,
        kind: "三合",
        members: present,
        pillars: labels,
        element: group.element,
        detail: `地支成${group.name}三合，五行属${elementName(group.element)}。合化是否成功仍待旺衰规则确认。`
      });
      return;
    }
    const hasBirth = present.includes(group.birth);
    const hasPeak = present.includes(group.peak);
    const hasTomb = present.includes(group.tomb);
    let kind: HalfComboHit["kind"] = "拱合";
    if (hasBirth && hasPeak) kind = "生地半合";
    else if (hasPeak && hasTomb) kind = "墓地半合";
    hits.push({
      group: group.name,
      kind,
      members: present,
      pillars: labels,
      element: group.element,
      detail: `地支见${present.join("、")}，属${group.name}${kind}。是否成化仍待旺衰规则确认。`
    });
  });

  return hits;
}

export function detectSanhui(pillars: Array<VisiblePillarRef | null | undefined>): SanhuiHit[] {
  const visible = pillars.filter((item): item is VisiblePillarRef => Boolean(item?.branch));
  const branches = visible.map((item) => item.branch);
  return SANHUI_GROUPS.flatMap((group) => {
    const present = group.members.filter((item) => branches.includes(item));
    if (present.length < 2) return [];
    const complete = present.length === 3;
    return [{
      group: group.name,
      members: present,
      pillars: visible.filter((item) => present.includes(item.branch)).map((item) => item.label),
      element: group.element,
      complete,
      detail: complete
        ? `地支成${group.name}三会，五行属${elementName(group.element)}。`
        : `地支见${present.join("、")}，尚未成${group.name}三会全会。`
    }];
  });
}

export function detectStemShengKe(pillars: Array<VisiblePillarRef | null | undefined>): StemShengKe[] {
  const visible = pillars.filter((item): item is VisiblePillarRef => Boolean(item?.stem));
  const hits: StemShengKe[] = [];
  for (let i = 0; i < visible.length; i += 1) {
    for (let j = 0; j < visible.length; j += 1) {
      if (i === j) continue;
      const left = visible[i];
      const right = visible[j];
      const a = STEM_META[left.stem];
      const b = STEM_META[right.stem];
      if (!a || !b) continue;
      if (GENERATE[a.element] === b.element) {
        hits.push({
          from: left.stem,
          to: right.stem,
          fromPillar: left.label,
          toPillar: right.label,
          kind: "生",
          detail: `${left.label}${left.stem}生${right.label}${right.stem}。`
        });
      }
      if (RESTRAIN[a.element] === b.element) {
        hits.push({
          from: left.stem,
          to: right.stem,
          fromPillar: left.label,
          toPillar: right.label,
          kind: "克",
          detail: `${left.label}${left.stem}克${right.label}${right.stem}。`
        });
      }
    }
  }
  return hits;
}

export function monthSeason(branch: string): "春" | "夏" | "秋" | "冬" | "四季" | "" {
  if (["寅", "卯"].includes(branch)) return "春";
  if (["巳", "午"].includes(branch)) return "夏";
  if (["申", "酉"].includes(branch)) return "秋";
  if (["亥", "子"].includes(branch)) return "冬";
  if (["辰", "戌", "丑", "未"].includes(branch)) return "四季";
  return "";
}

/** 四季旺相休囚死，仅作月令参考，不替代尚未确认的旺衰规则。 */
export function seasonalState(element: WuXing, monthBranch: string): string {
  const season = monthSeason(monthBranch);
  const table: Record<string, Record<WuXing, string>> = {
    春: { wood: "旺", fire: "相", water: "休", metal: "囚", earth: "死" },
    夏: { fire: "旺", earth: "相", wood: "休", water: "囚", metal: "死" },
    秋: { metal: "旺", water: "相", earth: "休", fire: "囚", wood: "死" },
    冬: { water: "旺", wood: "相", metal: "休", earth: "囚", fire: "死" },
    四季: { earth: "旺", metal: "相", fire: "休", wood: "囚", water: "死" }
  };
  if (!season) return "月令未明";
  return table[season][element];
}

export function elementName(element: WuXing) {
  return { wood: "木", fire: "火", earth: "土", metal: "金", water: "水" }[element];
}

export function hiddenElementCounts(pillars: Array<{ branch: string } | null | undefined>) {
  const counts: Record<WuXing, { count: number; sources: string[] }> = {
    wood: { count: 0, sources: [] },
    fire: { count: 0, sources: [] },
    earth: { count: 0, sources: [] },
    metal: { count: 0, sources: [] },
    water: { count: 0, sources: [] }
  };
  pillars.forEach((pillar, index) => {
    if (!pillar?.branch) return;
    const labels = ["年柱", "月柱", "日柱", "时柱"];
    (HIDDEN_STEMS[pillar.branch] || []).forEach((hidden) => {
      const meta = STEM_META[hidden.stem];
      if (!meta) return;
      counts[meta.element].count += 1;
      counts[meta.element].sources.push(`${labels[index] || "柱"}藏干${hidden.stem}${hidden.role}`);
    });
  });
  return counts;
}

export function weightedHiddenScore(pillars: Array<{ branch: string } | null | undefined>) {
  const weight = { 本气: 1, 中气: 0.5, 余气: 0.3 } as const;
  const scores: Record<WuXing, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  pillars.forEach((pillar) => {
    if (!pillar?.branch) return;
    (HIDDEN_STEMS[pillar.branch] || []).forEach((hidden) => {
      const meta = STEM_META[hidden.stem];
      if (!meta) return;
      scores[meta.element] += weight[hidden.role];
    });
  });
  return scores;
}

export function tenGodOfHidden(dayStem: string, hiddenStem: string): TenGodName | "未知" {
  return tenGod(dayStem, hiddenStem);
}

export function branchElement(branch: string) {
  return BRANCH_META[branch]?.element || null;
}
