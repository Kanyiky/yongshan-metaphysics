/**
 * 六亲一律以本卦宫五行为基准。变爻六亲也用本卦宫五行。
 */
import { najiaForHexagram } from "./najia";
import { palaceOfHexagram } from "./palaces";
import { relativeOf } from "./wuxing";
import type { Hexagram, NajiaLine, RelativeName, WuXing } from "./types";

export function relativesForNajia(palaceElement: WuXing, najia: NajiaLine[]): RelativeName[] {
  return najia.map((line) => relativeOf(palaceElement, line.element));
}

export function relativesForHexagram(hexagram: Hexagram, palaceElement?: WuXing): RelativeName[] {
  const element = palaceElement ?? palaceOfHexagram(hexagram).palaceElement;
  return relativesForNajia(element, najiaForHexagram(hexagram));
}

export function presentRelatives(relatives: RelativeName[]): Set<RelativeName> {
  return new Set(relatives);
}

export const ALL_RELATIVES: RelativeName[] = ["父母", "兄弟", "子孙", "妻财", "官鬼"];
