/**
 * 紫微斗数排盘。公历农历换算复用 lunar.ts；五行局只查命宫干支纳音。
 * 年界取农历正月初一。闰月按当月本月份计。出生时辰不详时不伪造命盘。
 */
import { Lunar } from "lunar-typescript";
import {
  LUNAR_MONTHS,
  formatLunarDate,
  formatSolarDate,
  lunarToSolar,
  solarToLunar,
  validateLunarDate
} from "../bazi/lunar";
import { formatBirthplace, normalizeBirthplace } from "../bazi/location";
import { nayinOf } from "../nayin/data/nayin-table";
import { attachDaxian } from "./daxian";
import { BRANCHES, PALACE_NAMES, SHICHEN_INDEX, SHICHEN_LABEL, branchOf, mingIndexOf, monthBranchOf, palaceBranchOf, palaceStemOf, sanfangOf, shenIndexOf, wrap12, yearYinYangOf, MING_ZHU_BY_BRANCH, SHEN_ZHU_BY_BRANCH } from "./data/palaces";
import { SIHUA_ORDER, SIHUA_SCHOOL_NOTE, sihuaOfStem } from "./data/sihua";
import {
  JU_BY_ELEMENT,
  dikongIndex,
  dijieIndex,
  huoxingIndex,
  lingxingIndex,
  lucunIndex,
  placeMajorStars,
  qingyangIndex,
  starKindOf,
  tiankuiIndex,
  tianyueIndex,
  tuoluoIndex,
  wenchangIndex,
  wenquIndex,
  youbiIndex,
  zuofuIndex
} from "./data/stars";
import { tianfuIndexOf, ziweiIndexOf } from "./data/ziwei-table";
import { buildLiunianYears } from "./liunian";
import type {
  ZiweiCalcResult,
  ZiweiChart,
  ZiweiHourUnknownResult,
  ZiweiInput,
  ZiweiLunarDate,
  ZiweiPalace,
  ZiweiPalaceName,
  ZiweiSihuaSet,
  ZiweiSolarDate,
  ZiweiStar
} from "./types";

export const ZIWEI_ALGORITHM_VERSION = "ziwei-engine-1.0.0";
export const ZIWEI_RULE_VERSION = "quanshu-zhongzhou-natal-sihua-v1";
export const ZIWEI_HOUR_UNKNOWN_NOTICE = "缺少时辰将影响命宫、身宫及部分星曜位置";
export const ZIWEI_LEAP_NOTE = "农历闰月按当月本月份计。例如闰四月仍按四月起命宫、安左辅右弼，不改作五月。";
export const ZIWEI_YEAR_NOTE = "生年干支以农历正月初一换年，不按立春。立春后若尚未过春节，仍用上一年干支。";
export const ZIWEI_LOCATION_NOTE = "出生地只作记录。本系统按所选十二时辰排盘，不按经度改写时辰。";

function fail(message: string, field?: string): ZiweiCalcResult {
  return { ok: false, message, field };
}

export function createEmptyZiweiInput(): ZiweiInput {
  return {
    name: "",
    gender: "",
    calendar: "solar",
    year: "",
    month: "",
    day: "",
    leapMonth: false,
    shichen: "",
    hourUnknown: false,
    location: null
  };
}

function resolveDates(input: ZiweiInput): { solar: ZiweiSolarDate; lunar: ZiweiLunarDate } | ZiweiCalcResult {
  if (input.year === "" || input.month === "" || input.day === "") {
    return fail("请完整选择出生年、月、日。", "date");
  }
  const year = Number(input.year);
  const month = Number(input.month);
  const day = Number(input.day);
  if (input.calendar === "lunar") {
    const check = validateLunarDate(year, month, day, Boolean(input.leapMonth));
    if (!check.ok) return fail(check.message, "date");
    const solar = lunarToSolar(year, month, day, Boolean(input.leapMonth));
    if (!solar) return fail("农历日期无法换算为公历。", "date");
    return { solar, lunar: { year, month, day, leapMonth: Boolean(input.leapMonth) } };
  }
  if (input.leapMonth) {
    return fail("公历日期不使用闰月标记。请改用农历并核对闰月。", "date");
  }
  const lunar = solarToLunar(year, month, day);
  if (!lunar) return fail("公历日期超出可换算范围（1901–2099），或日期无效。", "date");
  return { solar: { year, month, day }, lunar };
}

function lunarYearGanzhi(lunar: ZiweiLunarDate) {
  const lunarMonth = lunar.leapMonth ? -lunar.month : lunar.month;
  return Lunar.fromYmd(lunar.year, lunarMonth, lunar.day).getYearInGanZhi();
}

function leapNote(lunar: ZiweiLunarDate) {
  if (!lunar.leapMonth) return "本次不是闰月。若遇闰月，仍按当月本月份起盘。";
  return `${ZIWEI_LEAP_NOTE}本次出生在闰${LUNAR_MONTHS[lunar.month - 1]}，仍按${LUNAR_MONTHS[lunar.month - 1]}计算。`;
}

function star(name: string, branchIndex: number, sihua: ZiweiStar["sihua"] = null): ZiweiStar {
  return { name, kind: starKindOf(name), branchIndex, sihua };
}

export function buildNatalSihua(stem: string, stars: ZiweiStar[], palacesByBranch: ZiweiPalace[]): ZiweiSihuaSet {
  const row = sihuaOfStem(stem);
  const items = SIHUA_ORDER.map((kind) => {
    const starName = row[kind];
    const found = stars.find((item) => item.name === starName);
    if (!found) throw new Error(`四化星曜未入盘：${starName}`);
    return {
      kind,
      star: starName,
      branchIndex: found.branchIndex,
      palaceName: palacesByBranch[found.branchIndex].name
    };
  });
  return {
    stem,
    lu: items[0],
    quan: items[1],
    ke: items[2],
    ji: items[3],
    items
  };
}

function applySihua(stars: ZiweiStar[], sihua: ZiweiSihuaSet) {
  const map = new Map(sihua.items.map((item) => [item.star, item.kind]));
  stars.forEach((item) => {
    item.sihua = map.get(item.name) || null;
  });
}

function emptyPalace(
  branchIndex: number,
  name: ZiweiPalaceName,
  yearStem: string,
  mingIndex: number,
  shenIndex: number
): ZiweiPalace {
  const stem = palaceStemOf(yearStem, branchIndex);
  const branch = branchOf(branchIndex);
  return {
    index: PALACE_NAMES.indexOf(name),
    name,
    stem,
    branch,
    ganzhi: `${stem}${branch}`,
    branchIndex,
    isMing: branchIndex === mingIndex,
    isShen: branchIndex === shenIndex,
    majorStars: [],
    luckyStars: [],
    shaStars: [],
    otherStars: [],
    borrowed: false,
    borrowedFrom: null,
    borrowedStars: [],
    sanfang: sanfangOf(branchIndex)
  };
}

export function calculateZiwei(input: ZiweiInput): ZiweiCalcResult {
  if (input.gender !== "male" && input.gender !== "female") {
    return fail("请选择性别。", "gender");
  }
  const dates = resolveDates(input);
  if ("ok" in dates) return dates;
  if (!input.hourUnknown && !input.shichen) {
    return fail("请选择十二时辰，或勾选出生时辰不详。", "time");
  }

  const location = normalizeBirthplace(input.location);
  const yearGanzhi = lunarYearGanzhi(dates.lunar);
  const yearStem = yearGanzhi.slice(0, 1);
  const yearBranch = yearGanzhi.slice(1);
  const genderLabel = input.gender === "male" ? "男" : "女";
  const solarText = formatSolarDate(dates.solar.year, dates.solar.month, dates.solar.day);
  const lunarText = formatLunarDate(dates.lunar.year, dates.lunar.month, dates.lunar.day, dates.lunar.leapMonth);
  const locationText = formatBirthplace(location);
  const normalizedInput: ZiweiInput = { ...input, location };

  if (input.hourUnknown) {
    const unknown: ZiweiHourUnknownResult = {
      ok: true,
      hourUnknown: true,
      hourUnknownNotice: ZIWEI_HOUR_UNKNOWN_NOTICE,
      algorithmVersion: ZIWEI_ALGORITHM_VERSION,
      ruleVersion: ZIWEI_RULE_VERSION,
      input: normalizedInput,
      name: (input.name || "").trim(),
      gender: input.gender,
      genderLabel,
      solar: dates.solar,
      lunar: dates.lunar,
      solarText,
      lunarText,
      shichenText: "出生时辰不详",
      locationText,
      yearStem,
      yearBranch,
      yearGanzhi,
      leapMonthNote: leapNote(dates.lunar),
      yearBoundaryNote: ZIWEI_YEAR_NOTE
    };
    return unknown;
  }

  const shichen = input.shichen;
  if (!shichen) return fail("请选择十二时辰。", "time");
  const shichenIndex = SHICHEN_INDEX[shichen];
  const lunarMonth = dates.lunar.month;
  const lunarDay = dates.lunar.day;
  const monthBranchIndex = monthBranchOf(lunarMonth);
  const mingIndex = mingIndexOf(lunarMonth, shichenIndex);
  const shenIndex = shenIndexOf(lunarMonth, shichenIndex);

  const palacesByBranch: ZiweiPalace[] = Array.from({ length: 12 }, (_, branchIndex) => {
    const order = wrap12(mingIndex - branchIndex);
    return emptyPalace(branchIndex, PALACE_NAMES[order], yearStem, mingIndex, shenIndex);
  });
  const palaces = PALACE_NAMES.map((_, order) => palacesByBranch[palaceBranchOf(mingIndex, order)]);

  const mingPalace = palacesByBranch[mingIndex];
  const nayin = nayinOf(mingPalace.stem, mingPalace.branch);
  if (!nayin) return fail(`命宫干支 ${mingPalace.ganzhi} 不在六十甲子纳音表中。`, "date");
  const ju = JU_BY_ELEMENT[nayin.nayinElement];
  if (!ju) return fail(`命宫纳音五行无法对应五行局：${nayin.nayinElement}`, "date");

  const ziweiIndex = ziweiIndexOf(ju.number, lunarDay);
  const tianfuIndex = tianfuIndexOf(ziweiIndex);
  const stars: ZiweiStar[] = [];

  placeMajorStars(ziweiIndex, tianfuIndex).forEach((item) => {
    stars.push(star(item.name, item.branchIndex));
  });

  const lucky = [
    star("左辅", zuofuIndex(lunarMonth)),
    star("右弼", youbiIndex(lunarMonth)),
    star("文昌", wenchangIndex(shichenIndex)),
    star("文曲", wenquIndex(shichenIndex)),
    star("天魁", tiankuiIndex(yearStem)),
    star("天钺", tianyueIndex(yearStem))
  ];
  const sha = [
    star("擎羊", qingyangIndex(yearStem)),
    star("陀罗", tuoluoIndex(yearStem)),
    star("火星", huoxingIndex(yearBranch, shichenIndex)),
    star("铃星", lingxingIndex(yearBranch, shichenIndex)),
    star("地空", dikongIndex(shichenIndex)),
    star("地劫", dijieIndex(shichenIndex))
  ];
  const lucun = star("禄存", lucunIndex(yearStem));
  stars.push(...lucky, ...sha, lucun);

  const majorNames = stars.filter((item) => item.kind === "major").map((item) => item.name);
  if (new Set(majorNames).size !== 14 || majorNames.length !== 14) {
    return fail("十四主星未能不重不漏地安入命盘。");
  }

  stars.forEach((item) => {
    const palace = palacesByBranch[item.branchIndex];
    if (item.kind === "major") palace.majorStars.push(item);
    else if (item.kind === "lucky") palace.luckyStars.push(item);
    else if (item.kind === "sha") palace.shaStars.push(item);
    else palace.otherStars.push(item);
  });

  palacesByBranch.forEach((palace) => {
    if (palace.majorStars.length === 0) {
      const opposite = palacesByBranch[wrap12(palace.branchIndex + 6)];
      palace.borrowed = true;
      palace.borrowedFrom = opposite.name;
      palace.borrowedStars = opposite.majorStars.map((item) => item.name);
    }
  });

  const natalSihua = buildNatalSihua(yearStem, stars, palacesByBranch);
  applySihua(stars, natalSihua);

  const yearYinYang = yearYinYangOf(yearStem);
  const daxianPack = attachDaxian({
    palacesByBranch,
    mingIndex,
    juNumber: ju.number,
    yearYinYang,
    gender: input.gender
  });

  const currentYear = input.currentYear || new Date().getFullYear();
  const chartBase = {
    palacesByBranch,
    natalSihua,
    daxian: daxianPack.periods,
    lunar: dates.lunar,
    yearBranch
  };

  const chart: ZiweiChart = {
    ok: true,
    hourUnknown: false,
    algorithmVersion: ZIWEI_ALGORITHM_VERSION,
    ruleVersion: ZIWEI_RULE_VERSION,
    input: normalizedInput,
    name: (input.name || "").trim(),
    gender: input.gender,
    genderLabel,
    solar: dates.solar,
    lunar: dates.lunar,
    solarText,
    lunarText,
    shichen,
    shichenIndex,
    shichenText: SHICHEN_LABEL[shichen],
    locationText,
    yearStem,
    yearBranch,
    yearGanzhi,
    yearYinYang,
    leapMonthNote: leapNote(dates.lunar),
    yearBoundaryNote: ZIWEI_YEAR_NOTE,
    sihuaSchoolNote: SIHUA_SCHOOL_NOTE,
    monthBranchIndex,
    mingIndex,
    shenIndex,
    mingPalace,
    shenPalace: palacesByBranch[shenIndex],
    palaces,
    palacesByBranch,
    juElement: nayin.nayinElement as ZiweiChart["juElement"],
    juName: ju.name,
    juNumber: ju.number,
    mingNayinName: nayin.nayinName,
    mingNayinGanzhi: nayin.ganzhi,
    ziweiIndex,
    tianfuIndex,
    mingZhu: MING_ZHU_BY_BRANCH[mingIndex],
    shenZhu: SHEN_ZHU_BY_BRANCH[BRANCHES.indexOf(yearBranch as (typeof BRANCHES)[number])],
    stars,
    natalSihua,
    daxianDirection: daxianPack.direction,
    daxian: daxianPack.periods,
    liunian: [],
    currentYear
  };

  chart.liunian = buildLiunianYears(chartBase, dates.lunar.year, currentYear);
  return chart;
}
