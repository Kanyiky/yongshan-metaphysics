/**
 * 奇门独立历法层。只复用 lunar-typescript，不引用八字、六爻或梅花模块。
 *
 * 口径：
 * 1. 输入时刻解释为所选时区民用时，默认 Asia/Shanghai。
 * 2. 节气交节取 lunar-typescript 北京时间，再与起局瞬间比较。
 * 3. 年柱以立春交节换年，月柱以十二节交节换月。
 * 4. 夜子时 23:00 起按次日日柱，时柱与日干保持五鼠遁一致。
 * 5. 阴阳遁以冬至、夏至精确交节时刻切换，不按公历日期估算。
 */
import { Solar } from "lunar-typescript";
import { JIEQI_NAMES } from "./data/ju-table";
import { BRANCHES, STEMS, XUN_KONG, palaceOfBranch, xunOf, yiMaOf, XUN_YI } from "./data/palaces";
import type { CivilDateTime, DunType, JieqiMoment, QimenCalendarSnapshot } from "./types";

export const DEFAULT_TIME_ZONE = "Asia/Shanghai";
export const JIEQI_SOURCE_ZONE = "Asia/Shanghai";

export const QIMEN_CALENDAR_CONVENTIONS = [
  "四柱与二十四节气交节时刻均由本地 lunar-typescript 计算。",
  "年柱以立春交节时刻换年，月柱以十二节交节时刻换月。",
  "夜子时自 23:00 起按次日日柱排局，时柱按五鼠遁与日干对应。",
  "冬至交节后至夏至交节前为阳遁，夏至交节后至冬至交节前为阴遁。",
  "旬首、旬空、驿马均以时柱为准。"
] as const;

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

export function resolveCurrentJieqi(utcMs: number, yearHint: number): { current: JieqiMoment; next: JieqiMoment | null } {
  const list = listJieqiAround(yearHint);
  let current: JieqiMoment | null = null;
  let next: JieqiMoment | null = null;
  for (const item of list) {
    if (item.utcMs <= utcMs) current = item;
    if (item.utcMs > utcMs) {
      next = item;
      break;
    }
  }
  if (!current) throw new Error("无法确定当前节气。");
  return { current, next };
}

export function nearestSolstice(utcMs: number, yearHint: number, name: "冬至" | "夏至"): JieqiMoment {
  const list = listJieqiAround(yearHint).filter((item) => item.name === name);
  let current: JieqiMoment | null = null;
  for (const item of list) {
    if (item.utcMs <= utcMs) current = item;
  }
  if (!current) {
    const fallback = list[0];
    if (!fallback) throw new Error(`无法确定${name}交节时刻。`);
    return fallback;
  }
  return current;
}

export function resolveDun(utcMs: number, yearHint: number): { dun: DunType; dongzhi: JieqiMoment; xiazhi: JieqiMoment } {
  const dongzhi = nearestSolstice(utcMs, yearHint, "冬至");
  const xiazhi = nearestSolstice(utcMs, yearHint, "夏至");
  const dun: DunType = dongzhi.utcMs > xiazhi.utcMs ? "yang" : "yin";
  return { dun, dongzhi, xiazhi };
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
  return { stem: ganZhi[0], branch: ganZhi[1], ganZhi };
}

export function resolveQimenCalendar(civil: CivilDateTime, timeZone = DEFAULT_TIME_ZONE): QimenCalendarSnapshot {
  const invalid = validateCivilInput({ ...civil, timeZone });
  if (invalid) throw new Error(invalid);

  const utcMs = zonedCivilToUtcMs(civil, timeZone);
  const shanghai = utcToZonedCivil(utcMs, JIEQI_SOURCE_ZONE);
  const lunar = Solar.fromYmdHms(shanghai.year, shanghai.month, shanghai.day, shanghai.hour, shanghai.minute, 0).getLunar();
  const eight = lunar.getEightChar();
  eight.setSect(1);

  const year = splitGanZhi(eight.getYear());
  const month = splitGanZhi(eight.getMonth());
  const day = splitGanZhi(eight.getDay());
  const hour = splitGanZhi(eight.getTime());
  if (!STEMS.includes(day.stem as (typeof STEMS)[number]) || !BRANCHES.includes(hour.branch as (typeof BRANCHES)[number])) {
    throw new Error("四柱干支无法识别。");
  }

  const { current, next } = resolveCurrentJieqi(utcMs, shanghai.year);
  const { dun, dongzhi, xiazhi } = resolveDun(utcMs, shanghai.year);
  const xunShou = xunOf(hour.ganZhi);
  const xunYi = XUN_YI[xunShou];
  const xunKong = XUN_KONG[xunShou];
  if (!xunYi || !xunKong) throw new Error(`无法确定时柱旬首：${hour.ganZhi}`);
  const yiMa = yiMaOf(hour.branch);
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
    jieqi: current,
    nextJieqi: next,
    dongzhi,
    xiazhi,
    dun,
    xunShou,
    xunYi,
    xunKong,
    yiMa,
    yiMaPalace: palaceOfBranch(yiMa),
    dayChangedByZi: shanghai.hour === 23,
    conventions: [...QIMEN_CALENDAR_CONVENTIONS]
  };
}
