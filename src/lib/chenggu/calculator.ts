/**
 * 称骨计算引擎。
 * 公历先换成农历，再按农历干支年、月、日、时查表。全部用整数钱相加。
 */
import { Lunar } from "lunar-typescript";
import {
  formatLunarDate,
  formatSolarDate,
  lunarToSolar,
  solarToLunar,
  validateLunarDate
} from "../bazi/lunar";
import { dayWeightOf } from "./data/day-weights";
import { hourWeightOf, HOUR_WEIGHTS } from "./data/hour-weights";
import { monthWeightOf } from "./data/month-weights";
import { poemOf } from "./data/poems";
import { yearWeightOf } from "./data/year-weights";
import { formatQian, genderLabel } from "./format";
import type {
  ChengguCalcResult,
  ChengguChart,
  ChengguGender,
  ChengguHourRangeItem,
  ChengguInput,
  ChengguLunarDate,
  ChengguSolarDate,
  ChengguWeightPart
} from "./types";
import {
  CHENGGU_ALGORITHM_VERSION,
  CHENGGU_HOUR_UNKNOWN_NOTICE,
  CHENGGU_LEAP_NOTE,
  CHENGGU_RULE_VERSION,
  CHENGGU_SOURCE_DETAIL,
  CHENGGU_YEAR_NOTE
} from "./version";

function fail(message: string, field?: string): ChengguCalcResult {
  return { ok: false, message, field };
}

function toPart(entry: { key: string; label: string; qian: number; source: string }): ChengguWeightPart {
  return {
    key: entry.key,
    label: entry.label,
    qian: entry.qian,
    weightLabel: formatQian(entry.qian),
    source: entry.source
  };
}

function resolveDates(input: ChengguInput): { solar: ChengguSolarDate; lunar: ChengguLunarDate } | ChengguCalcResult {
  if (input.year === "" || input.month === "" || input.day === "") {
    return fail("请填写完整出生日期。", "date");
  }
  const year = Number(input.year);
  const month = Number(input.month);
  const day = Number(input.day);
  if (input.calendar === "lunar") {
    const check = validateLunarDate(year, month, day, Boolean(input.leapMonth));
    if (!check.ok) return fail(check.message, "date");
    const solar = lunarToSolar(year, month, day, Boolean(input.leapMonth));
    if (!solar) return fail("农历日期无法换算为公历。", "date");
    return {
      solar,
      lunar: { year, month, day, leapMonth: Boolean(input.leapMonth) }
    };
  }
  if (input.leapMonth) {
    return fail("公历日期不使用闰月标记。请改用农历并核对闰月。", "date");
  }
  const lunar = solarToLunar(year, month, day);
  if (!lunar) return fail("公历日期超出可换算范围（1901–2099），或日期无效。", "date");
  return {
    solar: { year, month, day },
    lunar
  };
}

function lunarGanzhi(lunar: ChengguLunarDate) {
  const lunarMonth = lunar.leapMonth ? -lunar.month : lunar.month;
  return Lunar.fromYmd(lunar.year, lunarMonth, lunar.day).getYearInGanZhi();
}

function buildHourRange(baseQian: number): ChengguChart["hourRange"] {
  const items: ChengguHourRangeItem[] = HOUR_WEIGHTS.map((item) => {
    const totalQian = baseQian + item.qian;
    return {
      shichen: item.shichen,
      label: item.label,
      hourQian: item.qian,
      totalQian,
      totalLabel: formatQian(totalQian)
    };
  });
  const totals = items.map((item) => item.totalQian);
  const minQian = Math.min(...totals);
  const maxQian = Math.max(...totals);
  return {
    minQian,
    maxQian,
    minLabel: formatQian(minQian),
    maxLabel: formatQian(maxQian),
    items
  };
}

export function calculateChenggu(input: ChengguInput): ChengguCalcResult {
  if (input.gender !== "male" && input.gender !== "female") {
    return fail("请选择性别。", "gender");
  }
  const dates = resolveDates(input);
  if ("ok" in dates) return dates;

  const yearGanzhi = lunarGanzhi(dates.lunar);
  const yearEntry = yearWeightOf(yearGanzhi);
  const monthEntry = monthWeightOf(dates.lunar.month);
  const dayEntry = dayWeightOf(dates.lunar.day);
  if (!yearEntry || !monthEntry || !dayEntry) {
    return fail("骨重表缺少对应条目，已停止计算。", "date");
  }

  const yearWeight = toPart(yearEntry);
  const monthWeight = toPart({ ...monthEntry, label: dates.lunar.leapMonth ? `闰${monthEntry.label}` : monthEntry.label });
  const dayWeight = toPart(dayEntry);
  const baseQian = yearWeight.qian + monthWeight.qian + dayWeight.qian;
  const leapMonthNote = dates.lunar.leapMonth
    ? `${CHENGGU_LEAP_NOTE}本次出生在闰${monthEntry.label}，仍按${monthEntry.label}计重。`
    : "本次不是闰月。若遇闰月，仍按当月本月份计重。";

  const gender = input.gender as ChengguGender;
  const common = {
    ok: true as const,
    algorithmVersion: CHENGGU_ALGORITHM_VERSION,
    ruleVersion: CHENGGU_RULE_VERSION,
    input,
    gender,
    genderLabel: genderLabel(gender),
    solar: dates.solar,
    lunar: dates.lunar,
    lunarText: formatLunarDate(dates.lunar.year, dates.lunar.month, dates.lunar.day, dates.lunar.leapMonth),
    solarText: formatSolarDate(dates.solar.year, dates.solar.month, dates.solar.day),
    yearGanzhi,
    yearGanzhiSource: CHENGGU_YEAR_NOTE,
    leapMonthNote,
    calendarNote: CHENGGU_SOURCE_DETAIL,
    yearWeight,
    monthWeight,
    dayWeight,
    baseQian,
    baseLabel: formatQian(baseQian)
  };

  if (input.hourUnknown) {
    return {
      ...common,
      hourUnknown: true,
      hourWeight: null,
      totalQian: null,
      totalLabel: null,
      hourRange: buildHourRange(baseQian),
      poem: null,
      hourUnknownNotice: CHENGGU_HOUR_UNKNOWN_NOTICE
    };
  }

  if (!input.shichen) {
    return fail("请选择出生时辰，或勾选出生时辰不详。", "time");
  }
  const hourEntry = hourWeightOf(input.shichen);
  if (!hourEntry) return fail("出生时辰无效。", "time");
  const hourWeight = toPart(hourEntry);
  const totalQian = baseQian + hourWeight.qian;
  const poem = poemOf(totalQian);
  if (!poem) {
    return fail(`总骨重 ${formatQian(totalQian)} 缺少对应歌诀，已停止输出。`, "poem");
  }

  return {
    ...common,
    hourUnknown: false,
    hourWeight,
    totalQian,
    totalLabel: formatQian(totalQian),
    hourRange: null,
    poem,
    hourUnknownNotice: ""
  };
}

export function createEmptyChengguInput(): ChengguInput {
  return {
    name: "",
    gender: "",
    calendar: "solar",
    year: "",
    month: "",
    day: "",
    leapMonth: false,
    shichen: "",
    hourUnknown: false
  };
}
