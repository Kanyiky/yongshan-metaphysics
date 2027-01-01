/**
 * 纳音五行生克比和。只比较纳音五行，不把普通干支五行或八字旺衰混进来。
 */
import type {
  NayinDayLink,
  NayinDistribution,
  NayinElementCount,
  NayinElementKey,
  NayinElementName,
  NayinPairRelation,
  NayinPillar,
  NayinRelationKind
} from "./types";

export const NAYIN_ELEMENTS: NayinElementName[] = ["金", "木", "水", "火", "土"];

const ELEMENT_KEY: Record<NayinElementName, NayinElementKey> = {
  金: "metal",
  木: "wood",
  水: "water",
  火: "fire",
  土: "earth"
};

const GENERATE: Record<NayinElementName, NayinElementName> = {
  金: "水",
  水: "木",
  木: "火",
  火: "土",
  土: "金"
};

const RESTRAIN: Record<NayinElementName, NayinElementName> = {
  金: "木",
  木: "土",
  土: "水",
  水: "火",
  火: "金"
};

const PAIR_ORDER: Array<[NayinPillar["key"], NayinPillar["key"]]> = [
  ["year", "month"],
  ["year", "day"],
  ["year", "hour"],
  ["month", "day"],
  ["month", "hour"],
  ["day", "hour"]
];

export function elementKeyOf(element: NayinElementName): NayinElementKey {
  return ELEMENT_KEY[element];
}

export function generates(from: NayinElementName, to: NayinElementName) {
  return GENERATE[from] === to;
}

export function restrains(from: NayinElementName, to: NayinElementName) {
  return RESTRAIN[from] === to;
}

export function relationKind(left: NayinElementName, right: NayinElementName): NayinRelationKind {
  if (left === right) return "比和";
  if (generates(left, right) || generates(right, left)) return "相生";
  if (restrains(left, right) || restrains(right, left)) return "相克";
  throw new Error(`无法判断纳音五行关系：${left} 与 ${right}`);
}

export function relationDirection(leftLabel: string, left: NayinElementName, rightLabel: string, right: NayinElementName) {
  if (left === right) return `${leftLabel}${left}与${rightLabel}${right}比和`;
  if (generates(left, right)) return `${leftLabel}${left}生${rightLabel}${right}`;
  if (generates(right, left)) return `${rightLabel}${right}生${leftLabel}${left}`;
  if (restrains(left, right)) return `${leftLabel}${left}克${rightLabel}${right}`;
  if (restrains(right, left)) return `${rightLabel}${right}克${leftLabel}${left}`;
  throw new Error(`无法写出纳音五行方向：${left} 与 ${right}`);
}

function pillarMap(pillars: NayinPillar[]) {
  return new Map(pillars.map((item) => [item.key, item]));
}

export function analyzePairRelations(pillars: NayinPillar[]): NayinPairRelation[] {
  const map = pillarMap(pillars);
  const items: NayinPairRelation[] = [];
  PAIR_ORDER.forEach(([leftKey, rightKey]) => {
    const left = map.get(leftKey);
    const right = map.get(rightKey);
    if (!left || !right) return;
    const kind = relationKind(left.nayinElement, right.nayinElement);
    const direction = relationDirection(left.label, left.nayinElement, right.label, right.nayinElement);
    items.push({
      id: `${leftKey}-${rightKey}`,
      leftKey,
      rightKey,
      leftLabel: left.label,
      rightLabel: right.label,
      leftNayinName: left.nayinName,
      rightNayinName: right.nayinName,
      leftElement: left.nayinElement,
      rightElement: right.nayinElement,
      kind,
      direction,
      summary: `${left.label}${left.ganzhi}纳音${left.nayinName}（${left.nayinElement}）与${right.label}${right.ganzhi}纳音${right.nayinName}（${right.nayinElement}）为${kind}：${direction}。`
    });
  });
  return items;
}

export function analyzeDayLinks(pillars: NayinPillar[]): NayinDayLink[] {
  const day = pillars.find((item) => item.key === "day");
  if (!day) return [];
  return pillars
    .filter((item) => item.key !== "day")
    .map((other) => {
      const kind = relationKind(day.nayinElement, other.nayinElement);
      const direction = relationDirection("日柱", day.nayinElement, other.label, other.nayinElement);
      return {
        otherKey: other.key,
        otherLabel: other.label,
        dayNayinName: day.nayinName,
        otherNayinName: other.nayinName,
        dayElement: day.nayinElement,
        otherElement: other.nayinElement,
        kind,
        direction,
        summary: `日柱纳音${day.nayinName}（${day.nayinElement}）与${other.label}纳音${other.nayinName}（${other.nayinElement}）${kind}，${direction}。`
      };
    });
}

export function analyzeDistribution(pillars: NayinPillar[]): NayinDistribution {
  const counts: NayinElementCount[] = NAYIN_ELEMENTS.map((element) => {
    const hits = pillars.filter((item) => item.nayinElement === element);
    return {
      element,
      elementKey: ELEMENT_KEY[element],
      count: hits.length,
      pillars: hits.map((item) => `${item.label}${item.nayinName}`)
    };
  });
  const present = counts.filter((item) => item.count > 0).map((item) => item.element);
  const missing = counts.filter((item) => item.count === 0).map((item) => item.element);
  const repeated = counts.filter((item) => item.count >= 2);
  const parts: string[] = [];
  parts.push(`本次共统计${pillars.length}柱纳音五行，只计出现次数，不计力量百分比。`);
  if (repeated.length) {
    parts.push(`重复出现的纳音五行：${repeated.map((item) => `${item.element}${item.count}见（${item.pillars.join("、")}）`).join("；")}。`);
  } else {
    parts.push("各柱纳音五行没有重复，分布较为分散。");
  }
  if (missing.length) {
    parts.push(`未出现的纳音五行：${missing.join("、")}。未出现只说明这几柱没有取到该纳音五行，不等于八字原局缺这一行。`);
  } else {
    parts.push("金木水火土五种纳音五行都有出现。");
  }
  return {
    pillarCount: pillars.length,
    counts,
    present,
    missing,
    feature: parts.join("")
  };
}

export function ordinaryWuXingNote(stem: string, stemElement: NayinElementName, branch: string, branchElement: NayinElementName, nayinName: string, nayinElement: NayinElementName) {
  return `天干${stem}属普通干支五行${stemElement}，地支${branch}属普通干支五行${branchElement}；本柱纳音为${nayinName}，纳音五行属${nayinElement}。普通干支五行与纳音五行是两套取法，不能互相替换。`;
}
