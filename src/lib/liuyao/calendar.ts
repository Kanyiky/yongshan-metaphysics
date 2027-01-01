/**
 * 六爻独立历法层。只复用 lunar-typescript，不引用八字或梅花历法模块。
 *
 * 口径：
 * 1. 输入日期时刻解释为所选时区民用时。
 * 2. 月建按十二节交接时刻换月；节气时刻取北京时间，再换算到起卦时区比较。
 * 3. 日辰取当地民用日日柱，不以 23:00 换日。
 * 4. 时柱只记录，不进入六爻旺衰。
 * 5. 旬空以日柱所在旬计算；月破为月建所冲之支。
 */
import { Solar } from "lunar-typescript";
import { LIUYAO_CONVENTIONS } from "./conventions";
import { BRANCHES } from "./wuxing";
import type { CalendarSnapshot, CivilDateTime } from "./types";

export const DEFAULT_TIME_ZONE = "Asia/Shanghai";
export const JIEQI_SOURCE_ZONE = "Asia/Shanghai";

export const TWELVE_JIE = [
  { name: "立春", monthBranch: "寅" },
  { name: "惊蛰", monthBranch: "卯" },
  { name: "清明", monthBranch: "辰" },
  { name: "立夏", monthBranch: "巳" },
  { name: "芒种", monthBranch: "午" },
  { name: "小暑", monthBranch: "未" },
  { name: "立秋", monthBranch: "申" },
  { name: "白露", monthBranch: "酉" },
  { name: "寒露", monthBranch: "戌" },
  { name: "立冬", monthBranch: "亥" },
  { name: "大雪", monthBranch: "子" },
  { name: "小寒", monthBranch: "丑" }
] as const;

const LUNAR_MONTHS = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "冬月", "腊月"];
const LUNAR_DAYS = [
  "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
  "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十"
];

const XUN_KONG: Record<string, [string, string]> = {
  甲子: ["戌", "亥"],
  甲戌: ["申", "酉"],
  甲申: ["午", "未"],
  甲午: ["辰", "巳"],
  甲辰: ["寅", "卯"],
  甲寅: ["子", "丑"]
};

const CLASH: Record<string, string> = {
  子: "午",
  丑: "未",
  寅: "申",
  卯: "酉",
  辰: "戌",
  巳: "亥",
  午: "子",
  未: "丑",
  申: "寅",
  酉: "卯",
  戌: "辰",
  亥: "巳"
};

export type JieMoment = {
  name: string;
  monthBranch: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  utcMs: number;
};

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

export function convertZonedCivilTime(source: CivilDateTime, fromZone: string, toZone: string): CivilDateTime {
  return utcToZonedCivil(zonedCivilToUtcMs(source, fromZone), toZone);
}

function shanghaiCivilToUtcMs(civil: CivilDateTime & { second?: number }): number {
  const utcGuess = Date.UTC(civil.year, civil.month - 1, civil.day, civil.hour, civil.minute, civil.second ?? 0);
  const offset = zoneOffsetMinutes(utcGuess, JIEQI_SOURCE_ZONE);
  return utcGuess - offset * 60_000;
}

function jieFromYear(year: number, name: string, monthBranch: string): JieMoment | null {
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
    monthBranch,
    ...civil,
    utcMs: shanghaiCivilToUtcMs(civil)
  };
}

export function listJieAround(year: number): JieMoment[] {
  const items: JieMoment[] = [];
  for (const itemYear of [year - 1, year, year + 1]) {
    for (const jie of TWELVE_JIE) {
      const moment = jieFromYear(itemYear, jie.name, jie.monthBranch);
      if (moment) items.push(moment);
    }
  }
  const unique = new Map<string, JieMoment>();
  items.forEach((item) => unique.set(`${item.name}-${item.utcMs}`, item));
  return Array.from(unique.values()).sort((a, b) => a.utcMs - b.utcMs);
}

export function resolveMonthJie(utcMs: number, yearHint: number): { current: JieMoment; next: JieMoment | null } {
  const list = listJieAround(yearHint);
  let current: JieMoment | null = null;
  let next: JieMoment | null = null;
  for (const item of list) {
    if (item.utcMs <= utcMs) current = item;
    if (item.utcMs > utcMs) {
      next = item;
      break;
    }
  }
  if (!current) throw new Error("无法确定当前节气月建。");
  return { current, next };
}

export function xunOfDay(dayGanZhi: string): string {
  const stems = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  const branches = [...BRANCHES];
  const gan = dayGanZhi[0];
  const zhi = dayGanZhi[1];
  const ganIndex = stems.indexOf(gan);
  const zhiIndex = branches.indexOf(zhi as (typeof BRANCHES)[number]);
  if (ganIndex < 0 || zhiIndex < 0) throw new Error(`日柱无法识别：${dayGanZhi}`);
  const startZhi = branches[(zhiIndex - ganIndex + 12) % 12];
  return `甲${startZhi}`;
}

export function voidBranchesOfDay(dayGanZhi: string): [string, string] {
  const xun = xunOfDay(dayGanZhi);
  const found = XUN_KONG[xun];
  if (!found) throw new Error(`无法确定旬空：${dayGanZhi}`);
  return found;
}

export function monthBreakOf(monthBranch: string): string {
  const clash = CLASH[monthBranch];
  if (!clash) throw new Error(`月建无法取月破：${monthBranch}`);
  return clash;
}

export function formatLunarText(year: number, month: number, day: number, leap: boolean): string {
  return `农历${year}年${leap ? "闰" : ""}${LUNAR_MONTHS[month - 1]}${LUNAR_DAYS[day - 1]}`;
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

export function resolveLiuyaoCalendar(civil: CivilDateTime, timeZone: string): CalendarSnapshot {
  const invalid = validateCivilInput({ ...civil, timeZone });
  if (invalid) throw new Error(invalid);

  const utcMs = zonedCivilToUtcMs(civil, timeZone);
  const lunarSolar = Solar.fromYmd(civil.year, civil.month, civil.day).getLunar();
  const timed = Solar.fromYmdHms(civil.year, civil.month, civil.day, civil.hour, civil.minute, 0).getLunar();
  const rawMonth = lunarSolar.getMonth();
  const { current, next } = resolveMonthJie(utcMs, civil.year);
  const dayGanZhi = lunarSolar.getDayInGanZhi();
  const monthBranch = current.monthBranch;
  const yearGanZhi = lunarSolar.getYearInGanZhi();
  const hourGanZhi = timed.getTimeInGanZhi();
  const voidBranches = voidBranchesOfDay(dayGanZhi);
  const localJie = utcToZonedCivil(current.utcMs, timeZone);

  return {
    solar: civil,
    timeZone,
    lunarText: formatLunarText(lunarSolar.getYear(), Math.abs(rawMonth), lunarSolar.getDay(), rawMonth < 0),
    lunarYear: lunarSolar.getYear(),
    lunarMonth: Math.abs(rawMonth),
    lunarDay: lunarSolar.getDay(),
    lunarLeap: rawMonth < 0,
    yearGanZhi,
    monthJie: current.name,
    monthBranch,
    monthGanZhi: `${monthBranch}月`,
    dayGanZhi,
    dayStem: dayGanZhi[0],
    dayBranch: dayGanZhi[1],
    hourGanZhi,
    hourBranch: hourGanZhi[1],
    xun: xunOfDay(dayGanZhi),
    voidBranches,
    monthBreak: monthBreakOf(monthBranch),
    jieBoundaryNote: `${current.name}交接按起卦时区约为 ${localJie.year}-${pad(localJie.month)}-${pad(localJie.day)} ${pad(localJie.hour)}:${pad(localJie.minute)}${next ? `，下一节为${next.name}` : ""}`,
    conventions: [...LIUYAO_CONVENTIONS]
  };
}

export function ganzhiIndex(ganZhi: string): number {
  const stems = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  const branches = [...BRANCHES];
  for (let i = 0; i < 60; i += 1) {
    if (`${stems[i % 10]}${branches[i % 12]}` === ganZhi) return i;
  }
  throw new Error(`未知干支：${ganZhi}`);
}
