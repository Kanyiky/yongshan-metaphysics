/**
 * 农历与公历互转。历表与节气同源，采用本地 lunar-typescript。
 * 本文件只负责历法日期换算与展示格式，年柱月柱边界由 calendar.ts 与 engine.ts 处理。
 */
import { Lunar, Solar } from "lunar-typescript";
import { lunarToSolarDate, lunarYearLeapMonth as leapMonthOfYear, solarToLunarDate } from "./calendar";

export const LUNAR_MONTHS = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "冬月", "腊月"];
export const LUNAR_DAYS = [
  "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
  "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十"
];

function solarDays(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

export function lunarYearLeapMonth(year: number) {
  return leapMonthOfYear(year);
}

export function validateLunarDate(year: number, month: number, day: number, leap: boolean) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return { ok: false, message: "农历日期必须为整数。" };
  }
  if (year < 1901 || year > 2099) {
    return { ok: false, message: "农历年份超出本模块可换算范围（1901–2099）。" };
  }
  if (month < 1 || month > 12) {
    return { ok: false, message: "农历月份须在正月至腊月之间。" };
  }
  const leapMonthOfYearValue = lunarYearLeapMonth(year);
  if (leap && leapMonthOfYearValue !== month) {
    return { ok: false, message: `农历 ${year} 年没有闰${LUNAR_MONTHS[month - 1]}。` };
  }
  try {
    const lunarMonth = leap ? -month : month;
    const lunar = Lunar.fromYmd(year, lunarMonth, day);
    if (lunar.getDay() !== day || Math.abs(lunar.getMonth()) !== month) {
      return { ok: false, message: `农历该月没有${LUNAR_DAYS[day - 1] || day}。` };
    }
  } catch {
    return { ok: false, message: `农历该月没有${LUNAR_DAYS[day - 1] || day}。` };
  }
  return { ok: true, message: "" };
}

export function lunarToSolar(year: number, month: number, day: number, leap: boolean) {
  const check = validateLunarDate(year, month, day, leap);
  if (!check.ok) return null;
  return lunarToSolarDate(year, month, day, leap);
}

export function solarToLunar(year: number, month: number, day: number) {
  if (year < 1901 || year > 2099 || month < 1 || month > 12 || day < 1 || day > solarDays(year, month)) {
    return null;
  }
  try {
    Solar.fromYmd(year, month, day);
  } catch {
    return null;
  }
  return solarToLunarDate(year, month, day);
}

export function formatLunarDate(year: number, month: number, day: number, leap: boolean) {
  return `农历${year}年${leap ? "闰" : ""}${LUNAR_MONTHS[month - 1]}${LUNAR_DAYS[day - 1]}`;
}

export function formatSolarDate(year: number, month: number, day: number) {
  return `公历${year}年${month}月${day}日`;
}
