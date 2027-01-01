/**
 * 十年大限。起限岁数等于五行局数；阳男阴女顺行，阴男阳女逆行；从命宫起算。
 */
import { branchOf, wrap12 } from "./data/palaces";
import type { ZiweiChart, ZiweiDaxianPeriod, ZiweiDirection, ZiweiGender, ZiweiPalace, ZiweiYinYang } from "./types";

export function daxianDirectionOf(yearYinYang: ZiweiYinYang, gender: ZiweiGender): ZiweiDirection {
  const yangMaleOrYinFemale =
    (yearYinYang === "阳" && gender === "male") || (yearYinYang === "阴" && gender === "female");
  return yangMaleOrYinFemale ? "顺行" : "逆行";
}

export function buildDaxian(
  palacesByBranch: ZiweiPalace[],
  mingIndex: number,
  juNumber: number,
  direction: ZiweiDirection
): ZiweiDaxianPeriod[] {
  return Array.from({ length: 12 }, (_, index) => {
    const branchIndex = direction === "顺行" ? wrap12(mingIndex + index) : wrap12(mingIndex - index);
    const palace = palacesByBranch[branchIndex];
    const startAge = juNumber + index * 10;
    return {
      index,
      startAge,
      endAge: startAge + 9,
      palaceName: palace.name,
      branchIndex,
      branch: branchOf(branchIndex),
      stem: palace.stem,
      ganzhi: palace.ganzhi,
      direction
    };
  });
}

export function daxianAtAge(periods: ZiweiDaxianPeriod[], xuAge: number) {
  const found = periods.find((item) => xuAge >= item.startAge && xuAge <= item.endAge);
  if (found) return found;
  if (xuAge < periods[0].startAge) return periods[0];
  return periods[periods.length - 1];
}

export function attachDaxian(chart: Pick<ZiweiChart, "palacesByBranch" | "mingIndex" | "juNumber" | "yearYinYang" | "gender">) {
  const direction = daxianDirectionOf(chart.yearYinYang, chart.gender);
  return {
    direction,
    periods: buildDaxian(chart.palacesByBranch, chart.mingIndex, chart.juNumber, direction)
  };
}
