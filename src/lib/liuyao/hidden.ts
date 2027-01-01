/**
 * 伏神：本卦缺某六亲时，从本宫纯卦对应爻位取出。
 * 六亲齐全时返回空数组，不生成“无伏神”长文。
 */
import { najiaForHexagram } from "./najia";
import { palaceOfHexagram, pureHexagramOfPalace } from "./palaces";
import { ALL_RELATIVES, relativesForNajia } from "./relatives";
import { positionName, relationLabel } from "./wuxing";
import type { ChartLine, HiddenSpirit, Hexagram, RelativeName } from "./types";

function flyingRelation(flying: ChartLine["element"], hidden: HiddenSpirit["element"]) {
  const label = relationLabel(flying, hidden);
  if (label === "比和") return "飞伏比和";
  if (label === "生") return "飞来生伏";
  if (label === "被生") return "伏来生飞";
  if (label === "克") return "飞来克伏";
  if (label === "被克") return "伏来克飞";
  return "飞伏关系待察";
}

export function findHiddenSpirits(ben: Hexagram, chart: ChartLine[]): HiddenSpirit[] {
  const palace = palaceOfHexagram(ben);
  const present = new Set(chart.map((line) => line.relative));
  const missing = ALL_RELATIVES.filter((item) => !present.has(item));
  if (!missing.length) return [];

  const pure = pureHexagramOfPalace(palace.palace);
  const pureNajia = najiaForHexagram(pure);
  const pureRelatives = relativesForNajia(palace.palaceElement, pureNajia);
  const hidden: HiddenSpirit[] = [];

  missing.forEach((relative) => {
    pureRelatives.forEach((item, index) => {
      if (item !== relative) return;
      const flying = chart[index];
      const najia = pureNajia[index];
      hidden.push({
        relative,
        position: flying.position,
        positionName: positionName(flying.position),
        stem: najia.stem,
        branch: najia.branch,
        ganZhi: najia.ganZhi,
        element: najia.element,
        flyingRelative: flying.relative,
        flyingBranch: flying.branch,
        flyingElement: flying.element,
        flyingGanZhi: flying.ganZhi,
        relation: flyingRelation(flying.element, najia.element)
      });
    });
  });

  return hidden;
}

export function missingRelatives(chart: ChartLine[]): RelativeName[] {
  const present = new Set(chart.map((line) => line.relative));
  return ALL_RELATIVES.filter((item) => !present.has(item));
}
