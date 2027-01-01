/**
 * 五行局 × 农历日 安紫微星表。
 * 150 组均按《紫微斗数全书》补数法生成，并与通行速查表逐格核对。
 * 口诀：生日除局取商，补数至整除；补数为偶则顺进，为奇则逆退。
 */
import { BRANCHES, wrap12 } from "./palaces";
import type { ZiweiJuNumber } from "../types";

export const ZIWEI_JU_NUMBERS: ZiweiJuNumber[] = [2, 3, 4, 5, 6];

export const ZIWEI_START_BY_JU: Record<ZiweiJuNumber, string> = {
  2: "丑",
  3: "辰",
  4: "亥",
  5: "午",
  6: "酉"
};

/** 通行速查表：行=农历日 1–30，列=水二、木三、金四、土五、火六 */
export const ZIWEI_LOOKUP_BRANCHES: Record<ZiweiJuNumber, string[]> = {
  2: ["丑", "寅", "寅", "卯", "卯", "辰", "辰", "巳", "巳", "午", "午", "未", "未", "申", "申", "酉", "酉", "戌", "戌", "亥", "亥", "子", "子", "丑", "丑", "寅", "寅", "卯", "卯", "辰"],
  3: ["辰", "丑", "寅", "巳", "寅", "卯", "午", "卯", "辰", "未", "辰", "巳", "申", "巳", "午", "酉", "午", "未", "戌", "未", "申", "亥", "申", "酉", "子", "酉", "戌", "丑", "戌", "亥"],
  4: ["亥", "辰", "丑", "寅", "子", "巳", "寅", "卯", "丑", "午", "卯", "辰", "寅", "未", "辰", "巳", "卯", "申", "巳", "午", "辰", "酉", "午", "未", "巳", "戌", "未", "申", "午", "亥"],
  5: ["午", "亥", "辰", "丑", "寅", "未", "子", "巳", "寅", "卯", "申", "丑", "午", "卯", "辰", "酉", "寅", "未", "辰", "巳", "戌", "卯", "申", "巳", "午", "亥", "辰", "酉", "午", "未"],
  6: ["酉", "午", "亥", "辰", "丑", "寅", "戌", "未", "子", "巳", "寅", "卯", "亥", "申", "丑", "午", "卯", "辰", "子", "酉", "寅", "未", "辰", "巳", "丑", "戌", "卯", "申", "巳", "午"]
};

export function ziweiIndexByAlgorithm(juNumber: ZiweiJuNumber, lunarDay: number) {
  if (!Number.isInteger(lunarDay) || lunarDay < 1 || lunarDay > 30) {
    throw new Error("农历日须在初一至三十之间。");
  }
  const remainder = lunarDay % juNumber;
  const offset = remainder === 0 ? 0 : juNumber - remainder;
  const quotient = (lunarDay + offset) / juNumber;
  const base = wrap12(2 + quotient - 1);
  if (offset === 0) return base;
  return offset % 2 === 0 ? wrap12(base + offset) : wrap12(base - offset);
}

export function ziweiIndexByTable(juNumber: ZiweiJuNumber, lunarDay: number) {
  const branch = ZIWEI_LOOKUP_BRANCHES[juNumber][lunarDay - 1];
  const index = BRANCHES.indexOf(branch as (typeof BRANCHES)[number]);
  if (index < 0) throw new Error(`紫微表缺少年局 ${juNumber} 日 ${lunarDay}`);
  return index;
}

export function ziweiIndexOf(juNumber: ZiweiJuNumber, lunarDay: number) {
  const byTable = ziweiIndexByTable(juNumber, lunarDay);
  const byAlgo = ziweiIndexByAlgorithm(juNumber, lunarDay);
  if (byTable !== byAlgo) {
    throw new Error(`紫微表与补数算法不一致：${juNumber}局 ${lunarDay}日`);
  }
  return byTable;
}

export function tianfuIndexOf(ziweiIndex: number) {
  return wrap12(4 - ziweiIndex);
}

export function assertZiweiTableComplete() {
  const mismatches: string[] = [];
  ZIWEI_JU_NUMBERS.forEach((ju) => {
    if (ZIWEI_LOOKUP_BRANCHES[ju].length !== 30) {
      mismatches.push(`${ju}局不足 30 日`);
    }
    if (ZIWEI_LOOKUP_BRANCHES[ju][0] !== ZIWEI_START_BY_JU[ju]) {
      mismatches.push(`${ju}局初一应为${ZIWEI_START_BY_JU[ju]}`);
    }
    for (let day = 1; day <= 30; day += 1) {
      const table = ziweiIndexByTable(ju, day);
      const algo = ziweiIndexByAlgorithm(ju, day);
      if (table !== algo) {
        mismatches.push(`${ju}局${day}日 表=${BRANCHES[table]} 算法=${BRANCHES[algo]}`);
      }
    }
  });
  return mismatches;
}
