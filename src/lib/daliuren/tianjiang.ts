/**
 * 十二天将。昼夜按卯酉分界；贵人所临地盘亥至辰顺布，巳至戌逆布。
 */
import {
  BRANCHES,
  GUIREN_TABLE,
  TIAN_JIANG_ORDER,
  dayNightOfHour,
  shiftBranch
} from "./data/constants";
import { earthUnder } from "./tiandipan";
import type { Branch, DayNight, Stem, TianDiPan, TianJiangChart, TianJiangName, TianJiangPlacement } from "./types";

const FORWARD_EARTH: Branch[] = ["亥", "子", "丑", "寅", "卯", "辰"];

export function resolveGuiRen(dayStem: Stem, dayNight: DayNight): Branch {
  const row = GUIREN_TABLE[dayStem];
  return dayNight === "昼" ? row.day : row.night;
}

export function buildTianJiang(
  pan: TianDiPan,
  dayStem: Stem,
  occupyHour: Branch,
  dayNight = dayNightOfHour(occupyHour)
): TianJiangChart {
  const guiRenBranch = resolveGuiRen(dayStem, dayNight);
  const guiRenEarth = earthUnder(pan, guiRenBranch);
  const direction: "顺" | "逆" = FORWARD_EARTH.includes(guiRenEarth) ? "顺" : "逆";
  const step = direction === "顺" ? 1 : -1;
  const heavenToGeneral = {} as Record<Branch, TianJiangName>;
  const placements: TianJiangPlacement[] = [];
  for (let i = 0; i < 12; i += 1) {
    const heaven = shiftBranch(guiRenBranch, step * i);
    const general = TIAN_JIANG_ORDER[i];
    heavenToGeneral[heaven] = general;
    placements.push({
      heaven,
      earth: earthUnder(pan, heaven),
      general
    });
  }
  const generals = new Set(placements.map((item) => item.general));
  const heavens = new Set(placements.map((item) => item.heaven));
  if (generals.size !== 12 || heavens.size !== 12) {
    throw new Error("十二天将布盘有重漏。");
  }
  for (const branch of BRANCHES) {
    if (!heavenToGeneral[branch]) throw new Error(`天盘${branch}未布天将。`);
  }
  return {
    dayNight,
    guiRenBranch,
    guiRenEarth,
    direction,
    placements,
    heavenToGeneral
  };
}
