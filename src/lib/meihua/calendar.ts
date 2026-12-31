/**
 * 梅花易数独立历法层。只复用 lunar-typescript，不引用八字模块。
 *
 * 口径：
 * 1. 输入的公历日期与时刻，一律解释为所选时区的民用时。
 * 2. 时支按时区当地小时划分：23:00–00:59 为子，其后每两小时一支。
 * 3. 子时跨日：23:00–23:59 的夜子时，农历日按次日计算；00:00–00:59 仍用当日。
 * 4. 年支取农历年地支，以春节换年，不以立春换年。
 * 5. 闰月取该月数字，例如闰六月按六月计，并在记录中标明闰月。
 */
import { Solar } from "lunar-typescript";

export const DEFAULT_TIME_ZONE = "Asia/Shanghai";

export const SUPPORTED_TIME_ZONES = [
  "Asia/Shanghai",
  "Asia/Hong_Kong",
  "Asia/Taipei",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Asia/Singapore",
  "Asia/Bangkok",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Los_Angeles",
  "Australia/Sydney",
  "UTC"
] as const;

export const EARTHLY_BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;

export const LUNAR_MONTHS = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "冬月", "腊月"];
export const LUNAR_DAYS = [
  "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
  "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十"
];

export type CivilDateTime = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

export type LunarSnapshot = {
  lunarYear: number;
  lunarMonth: number;
  lunarDay: number;
  lunarLeap: boolean;
  yearZhi: string;
  lunarText: string;
};

export function isSupportedTimeZone(timeZone: string): boolean {
  if (!timeZone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function branchNumber(zhi: string): number {
  const index = EARTHLY_BRANCHES.indexOf(zhi as (typeof EARTHLY_BRANCHES)[number]);
  if (index < 0) throw new Error(`未知地支：${zhi}`);
  return index + 1;
}

export function hourToBranch(hour: number): { zhi: string; number: number } {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new Error(`小时必须是 0 至 23：${hour}`);
  }
  const index = hour === 23 ? 0 : Math.floor((hour + 1) / 2);
  return { zhi: EARTHLY_BRANCHES[index], number: index + 1 };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function isValidCivilDate(year: number, month: number, day: number): boolean {
  if (![year, month, day].every(Number.isInteger)) return false;
  if (year < 1901 || year > 2099) return false;
  if (month < 1 || month > 12) return false;
  return day >= 1 && day <= daysInMonth(year, month);
}

export function addCivilDays(date: CivilDateTime, days: number): CivilDateTime {
  const utc = Date.UTC(date.year, date.month - 1, date.day + days, date.hour, date.minute, 0);
  const next = new Date(utc);
  return {
    year: next.getUTCFullYear(),
    month: next.getUTCMonth() + 1,
    day: next.getUTCDate(),
    hour: next.getUTCHours(),
    minute: next.getUTCMinutes()
  };
}

export function formatLunarText(year: number, month: number, day: number, leap: boolean): string {
  return `农历${year}年${leap ? "闰" : ""}${LUNAR_MONTHS[month - 1]}${LUNAR_DAYS[day - 1]}`;
}

export function solarToLunarSnapshot(year: number, month: number, day: number): LunarSnapshot {
  if (!isValidCivilDate(year, month, day)) {
    throw new Error("公历日期超出可换算范围或并不存在。");
  }
  const lunar = Solar.fromYmd(year, month, day).getLunar();
  const rawMonth = lunar.getMonth();
  const lunarMonth = Math.abs(rawMonth);
  const lunarDay = lunar.getDay();
  const lunarYear = lunar.getYear();
  const lunarLeap = rawMonth < 0;
  return {
    lunarYear,
    lunarMonth,
    lunarDay,
    lunarLeap,
    yearZhi: lunar.getYearZhi(),
    lunarText: formatLunarText(lunarYear, lunarMonth, lunarDay, lunarLeap)
  };
}

/**
 * 将某一时区的民用时刻，换算为该瞬间在目标时区的民用时刻。
 * 用于测试时区转换，页面录入则直接把用户填写的日期时间视为所选时区当地时间。
 */
export function convertZonedCivilTime(source: CivilDateTime, fromZone: string, toZone: string): CivilDateTime {
  if (!isSupportedTimeZone(fromZone) || !isSupportedTimeZone(toZone)) {
    throw new Error("时区无法识别。");
  }
  const utcGuess = Date.UTC(source.year, source.month - 1, source.day, source.hour, source.minute, 0);
  const fromOffset = zoneOffsetMinutes(utcGuess, fromZone);
  const utc = utcGuess - fromOffset * 60_000;
  return utcToZonedCivil(utc, toZone);
}

export function utcToZonedCivil(utcMs: number, timeZone: string): CivilDateTime {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date(utcMs));
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour"),
    minute: read("minute")
  };
}

function zoneOffsetMinutes(utcMs: number, timeZone: string): number {
  const zoned = utcToZonedCivil(utcMs, timeZone);
  const asUtc = Date.UTC(zoned.year, zoned.month - 1, zoned.day, zoned.hour, zoned.minute, 0);
  return Math.round((asUtc - utcMs) / 60_000);
}

export function resolveCastingLunar(civil: CivilDateTime): {
  ziHourCrossed: boolean;
  lunarDate: CivilDateTime;
  lunar: LunarSnapshot;
  hourZhi: string;
  hourZhiNumber: number;
} {
  const hour = hourToBranch(civil.hour);
  const ziHourCrossed = civil.hour === 23;
  const lunarDate = ziHourCrossed ? addCivilDays({ ...civil, hour: 0, minute: 0 }, 1) : civil;
  return {
    ziHourCrossed,
    lunarDate,
    lunar: solarToLunarSnapshot(lunarDate.year, lunarDate.month, lunarDate.day),
    hourZhi: hour.zhi,
    hourZhiNumber: hour.number
  };
}
