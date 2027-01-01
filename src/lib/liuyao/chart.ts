/**
 * 排盘组装：纳甲、六亲、世应、六神、变爻干支。
 */
import { hexagramFromLines } from "./hexagrams";
import { najiaForHexagram } from "./najia";
import { palaceOfHexagram } from "./palaces";
import { relativesForNajia } from "./relatives";
import { spiritsFromDayStem } from "./spirits";
import { positionName } from "./wuxing";
import type { CastLine, ChartLine, Hexagram } from "./types";

export function buildChart(options: {
  ben: Hexagram;
  bian: Hexagram;
  castLines: CastLine[];
  dayStem: string;
}): ChartLine[] {
  const palace = palaceOfHexagram(options.ben);
  const najia = najiaForHexagram(options.ben);
  const relatives = relativesForNajia(palace.palaceElement, najia);
  const spirits = spiritsFromDayStem(options.dayStem);
  const bianNajia = najiaForHexagram(options.bian);
  const bianRelatives = relativesForNajia(palace.palaceElement, bianNajia);

  return options.castLines.map((cast, index) => {
    const lineNajia = najia[index];
    const changed = cast.moving
      ? {
          changedStem: bianNajia[index].stem,
          changedBranch: bianNajia[index].branch,
          changedGanZhi: bianNajia[index].ganZhi,
          changedElement: bianNajia[index].element,
          changedRelative: bianRelatives[index],
          changedYinYang: (cast.changed === 1 ? "阳" : "阴") as ChartLine["changedYinYang"]
        }
      : {};
    return {
      position: cast.position,
      positionName: positionName(cast.position),
      yinYang: cast.yinYang,
      original: cast.original,
      changed: cast.changed,
      moving: cast.moving,
      value: cast.value,
      label: cast.label,
      stem: lineNajia.stem,
      branch: lineNajia.branch,
      ganZhi: lineNajia.ganZhi,
      element: lineNajia.element,
      relative: relatives[index],
      spirit: spirits[index],
      shi: palace.shi === cast.position,
      ying: palace.ying === cast.position,
      ...changed
    };
  });
}

export function identifyHexagrams(castLines: CastLine[]) {
  const ben = hexagramFromLines(castLines.map((line) => line.original));
  const bian = hexagramFromLines(castLines.map((line) => line.changed));
  return { ben, bian };
}
