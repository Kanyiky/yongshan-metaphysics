/**
 * 大六壬独立历法层。只复用本地 lunar-typescript，不引用八字、六爻、梅花或奇门模块。
 *
 * 口径：
 * 1. 输入时刻解释为所选时区民用时，默认读取当前本地时区。四柱与占时按该民用时排出。
 * 2. 节气与中气交节取 lunar-typescript 北京时间，再与起课瞬间比较。
 * 3. 年柱以立春交节换年，月柱以十二节交节换月。
 * 4. 夜子时 23:00 起按次日日柱。
 * 5. 月将严格按十二中气精确交节时刻切换，不按农历月份。
 */
import { Solar } from "lunar-typescript";
import {
  BRANCHES,
  JIEQI_NAMES,
  STEMS,
  XUN_KONG,
  YUE_JIANG_NAMES,
  ZHONGQI_NAMES,
  ZHONGQI_TO_YUEJIANG,
  dayNightOfHour,
  hourToBranch,
  isBranch,
  isStem,
  xunOf
} from "./data/constants";
import { DALIUREN_CONVENTIONS } from "./data/conventions";
import type {
  Branch,
  CivilDateTime,
  DaliurenCalendarSnapshot,
  JieqiMoment,
  Stem,
  YueJiangInfo
} from "./types";

export const DEFAULT_TIME_ZONE = "Asia/Shanghai";
export const JIEQI_SOURCE_ZONE = "Asia/Shanghai";

const LUNAR_MONTHS = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "冬月", "腊月"];
const LUNAR_DAYS = [
  "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
  "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十"
];

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function isSupportedTimeZone(timeZone: string): boolean {
  if (!timeZone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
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

export function zonedCivilToUtcMs(civil: CivilDateTime, timeZone: string): number {
  if (!isSupportedTimeZone(timeZone)) throw new Error("时区无法识别。");
  const utcGuess = Date.UTC(civil.year, civil.month - 1, civil.day, civil.hour, civil.minute, 0);
  const offset = zoneOffsetMinutes(utcGuess, timeZone);
  return utcGuess - offset * 60_000;
}

function shanghaiCivilToUtcMs(civil: CivilDateTime & { second?: number }): number {
  const utcGuess = Date.UTC(civil.year, civil.month - 1, civil.day, civil.hour, civil.minute, civil.second ?? 0);
  const offset = zoneOffsetMinutes(utcGuess, JIEQI_SOURCE_ZONE);
  return utcGuess - offset * 60_000;
}

function jieqiFromYear(year: number, name: string): JieqiMoment | null {
  const table = Solar.fromYmd(year, 6, 1).getLunar().getJieQiTable();
  const hit = table[name];
  if (!hit) return null;
  const civil = {
    year: hit.getYear(),
    month: hit.getMonth(),
    day: hit.getDay(),
    hour: hit.getHour(),
    minute: hit.getMinute(),
    second: hit.getSecond()
  };
  return {
    name,
    ...civil,
    utcMs: shanghaiCivilToUtcMs(civil),
    shanghaiText: `${civil.year}-${pad(civil.month)}-${pad(civil.day)} ${pad(civil.hour)}:${pad(civil.minute)}:${pad(civil.second)}`
  };
}

export function listJieqiAround(year: number): JieqiMoment[] {
  const items: JieqiMoment[] = [];
  for (const itemYear of [year - 1, year, year + 1]) {
    for (const name of JIEQI_NAMES) {
      const moment = jieqiFromYear(itemYear, name);
      if (moment) items.push(moment);
    }
  }
  const unique = new Map<string, JieqiMoment>();
  items.forEach((item) => unique.set(`${item.name}-${item.utcMs}`, item));
  return Array.from(unique.values()).sort((a, b) => a.utcMs - b.utcMs);
}

export function listZhongqiAround(year: number): JieqiMoment[] {
  return listJieqiAround(year).filter((item) => (ZHONGQI_NAMES as readonly string[]).includes(item.name));
}

export function resolveCurrentZhongqi(utcMs: number, yearHint: number): { current: JieqiMoment; next: JieqiMoment | null } {
  const list = listZhongqiAround(yearHint);
  let current: JieqiMoment | null = null;
  let next: JieqiMoment | null = null;
  for (const item of list) {
    if (item.utcMs <= utcMs) current = item;
    if (item.utcMs > utcMs) {
      next = item;
      break;
    }
  }
  if (!current) throw new Error("无法确定当前中气。");
  return { current, next };
}

export function resolveYueJiang(utcMs: number, yearHint: number): YueJiangInfo {
  const { current, next } = resolveCurrentZhongqi(utcMs, yearHint);
  const branch = ZHONGQI_TO_YUEJIANG[current.name];
  if (!branch) throw new Error(`中气无法对应月将：${current.name}`);
  return {
    branch,
    name: YUE_JIANG_NAMES[branch],
    zhongqi: current.name,
    zhongqiMoment: current,
    nextZhongqi: next
  };
}

export function validateCivilInput(input: CivilDateTime & { timeZone: string }): string {
  if (!isSupportedTimeZone(input.timeZone || DEFAULT_TIME_ZONE)) return "时区无法识别。";
  if (!isValidCivilDate(input.year, input.month, input.day)) {
    return "公历日期无效，或超出 1901–2099 的换算范围。";
  }
  if (!Number.isInteger(input.hour) || input.hour < 0 || input.hour > 23) return "小时必须是 0 至 23 的整数。";
  if (!Number.isInteger(input.minute) || input.minute < 0 || input.minute > 59) return "分钟必须是 0 至 59 的整数。";
  return "";
}

function formatLunarText(year: number, month: number, day: number, leap: boolean) {
  return `农历${year}年${leap ? "闰" : ""}${LUNAR_MONTHS[month - 1]}${LUNAR_DAYS[day - 1]}`;
}

function splitGanZhi(ganZhi: string) {
  if (ganZhi.length < 2) throw new Error(`干支无法拆分：${ganZhi}`);
  const stem = ganZhi[0];
  const branch = ganZhi[1];
  if (!isStem(stem) || !isBranch(branch)) throw new Error(`干支无法识别：${ganZhi}`);
  return { stem, branch, ganZhi };
}

export function resolveDaliurenCalendar(civil: CivilDateTime, timeZone = DEFAULT_TIME_ZONE): DaliurenCalendarSnapshot {
  const invalid = validateCivilInput({ ...civil, timeZone });
  if (invalid) throw new Error(invalid);

  const utcMs = zonedCivilToUtcMs(civil, timeZone);
  const shanghai = utcToZonedCivil(utcMs, JIEQI_SOURCE_ZONE);
  const lunar = Solar.fromYmdHms(civil.year, civil.month, civil.day, civil.hour, civil.minute, 0).getLunar();
  const eight = lunar.getEightChar();
  eight.setSect(1);

  const year = splitGanZhi(eight.getYear());
  const month = splitGanZhi(eight.getMonth());
  const day = splitGanZhi(eight.getDay());
  const hour = splitGanZhi(eight.getTime());
  if (!STEMS.includes(day.stem as Stem) || !BRANCHES.includes(hour.branch as Branch)) {
    throw new Error("四柱干支无法识别。");
  }

  const occupyHour = hourToBranch(civil.hour);
  if (occupyHour !== hour.branch) {
    throw new Error(`占时地支与时柱不一致：${occupyHour}/${hour.branch}`);
  }

  const yueJiang = resolveYueJiang(utcMs, shanghai.year);
  const xunShou = xunOf(day.ganZhi);
  const xunKong = XUN_KONG[xunShou];
  if (!xunKong) throw new Error(`无法确定日柱旬空：${day.ganZhi}`);
  const rawMonth = lunar.getMonth();

  return {
    input: civil,
    timeZone,
    shanghai: { ...shanghai, second: 0 },
    utcMs,
    solarText: `${civil.year}年${civil.month}月${civil.day}日`,
    clockText: `${pad(civil.hour)}:${pad(civil.minute)}`,
    lunarText: formatLunarText(lunar.getYear(), Math.abs(rawMonth), lunar.getDay(), rawMonth < 0),
    pillars: {
      year: year.ganZhi,
      month: month.ganZhi,
      day: day.ganZhi,
      hour: hour.ganZhi,
      yearStem: year.stem,
      yearBranch: year.branch,
      monthStem: month.stem,
      monthBranch: month.branch,
      dayStem: day.stem,
      dayBranch: day.branch,
      hourStem: hour.stem,
      hourBranch: hour.branch
    },
    occupyHour,
    dayNight: dayNightOfHour(occupyHour),
    yueJiang,
    xunShou,
    xunKong,
    dayChangedByZi: civil.hour === 23,
    conventions: [...DALIUREN_CONVENTIONS]
  };
}
