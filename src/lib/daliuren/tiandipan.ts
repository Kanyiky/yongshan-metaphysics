/**
 * 月将加占时，排出十二宫天地盘。地盘固定，天盘为刚体旋转。
 */
import { BRANCHES, CHONG, branchIndex, isBranch, shiftBranch } from "./data/constants";
import type { Branch, TianDiPan } from "./types";

function emptyMap(): Record<Branch, Branch> {
  return {
    子: "子",
    丑: "丑",
    寅: "寅",
    卯: "卯",
    辰: "辰",
    巳: "巳",
    午: "午",
    未: "未",
    申: "申",
    酉: "酉",
    戌: "戌",
    亥: "亥"
  };
}

export function buildTianDiPan(yueJiang: Branch, occupyHour: Branch): TianDiPan {
  if (!isBranch(yueJiang) || !isBranch(occupyHour)) {
    throw new Error("月将或占时无法识别。");
  }
  const offset = (branchIndex(yueJiang) - branchIndex(occupyHour) + 12) % 12;
  const earthToHeaven = emptyMap();
  const heavenToEarth = emptyMap();
  for (const earth of BRANCHES) {
    const heaven = shiftBranch(earth, offset);
    earthToHeaven[earth] = heaven;
    heavenToEarth[heaven] = earth;
  }
  if (earthToHeaven[occupyHour] !== yueJiang) {
    throw new Error("月将未能加到占时。");
  }
  const fuYin = BRANCHES.every((earth) => earthToHeaven[earth] === earth);
  const fanYin = BRANCHES.every((earth) => earthToHeaven[earth] === CHONG[earth]);
  return { yueJiang, occupyHour, earthToHeaven, heavenToEarth, fuYin, fanYin };
}

export function heavenOn(pan: TianDiPan, earth: Branch): Branch {
  return pan.earthToHeaven[earth];
}

export function earthUnder(pan: TianDiPan, heaven: Branch): Branch {
  return pan.heavenToEarth[heaven];
}

export function assertTianDiPanCycle(pan: TianDiPan) {
  const seenHeaven = new Set<Branch>();
  const seenEarth = new Set<Branch>();
  for (const earth of BRANCHES) {
    const heaven = pan.earthToHeaven[earth];
    if (pan.heavenToEarth[heaven] !== earth) {
      throw new Error(`天地盘双向映射不一致：地${earth}天${heaven}`);
    }
    seenHeaven.add(heaven);
    seenEarth.add(earth);
  }
  if (seenHeaven.size !== 12 || seenEarth.size !== 12) {
    throw new Error("天地盘十二宫有重漏。");
  }
  const offset = (branchIndex(pan.yueJiang) - branchIndex(pan.occupyHour) + 12) % 12;
  for (const earth of BRANCHES) {
    if (pan.earthToHeaven[earth] !== shiftBranch(earth, offset)) {
      throw new Error(`天地盘未满足固定旋转：地${earth}`);
    }
  }
}
