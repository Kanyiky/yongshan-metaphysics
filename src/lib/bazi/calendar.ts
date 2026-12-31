/**
 * 第一层历法：公农历互换、节气交节、时辰映射。
 * 全部计算在本地完成，依赖 lunar-typescript 的天文节气表。
 */
import { Lunar, LunarYear, Solar } from "lunar-typescript";
import { JIE_NAMES, SHICHEN_CLOCK } from "./rules";
import type { BaziProfile, CalendarType } from "./types";

export type SolarDate = { year: number; month: number; day: number };
export type LunarDate = { year: number; month: number; day: number; leapMonth: boolean };
export type CivilDateTime = SolarDate & { hour: number; minute: number };

export type JieqiMoment = {
  name: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  stamp: number;
  iso: string;
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function toStamp(dt: CivilDateTime) {
  return Date.UTC(dt.year, dt.month - 1, dt.day, dt.hour, dt.minute, 0);
}

export function solarFromStamp(stamp: number): CivilDateTime {
  const date = new Date(stamp);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes()
  };
}

export function formatSolarDateTime(dt: CivilDateTime) {
  return `${dt.year}-${pad(dt.month)}-${pad(dt.day)} ${pad(dt.hour)}:${pad(dt.minute)}`;
}

export function lunarYearLeapMonth(year: number) {
  if (year < 1900 || year > 2100) return 0;
  return LunarYear.fromYear(year).getLeapMonth();
}

export function solarToLunarDate(year: number, month: number, day: number): LunarDate | null {
  try {
    const lunar = Solar.fromYmd(year, month, day).getLunar();
    const lunarMonth = lunar.getMonth();
    return {
      year: lunar.getYear(),
      month: Math.abs(lunarMonth),
      day: lunar.getDay(),
      leapMonth: lunarMonth < 0
    };
  } catch {
    return null;
  }
}

export function lunarToSolarDate(year: number, month: number, day: number, leapMonth: boolean): SolarDate | null {
  try {
    const lunarMonth = leapMonth ? -Math.abs(month) : Math.abs(month);
    const solar = Lunar.fromYmd(year, lunarMonth, day).getSolar();
    return { year: solar.getYear(), month: solar.getMonth(), day: solar.getDay() };
  } catch {
    return null;
  }
}

export function resolveSolarDate(profile: BaziProfile): SolarDate | null {
  if (profile.year === "" || profile.month === "" || profile.day === "") return null;
  const year = Number(profile.year);
  const month = Number(profile.month);
  const day = Number(profile.day);
  if (profile.calendar === "lunar") {
    return lunarToSolarDate(year, month, day, Boolean(profile.leapMonth));
  }
  return { year, month, day };
}

export function resolveClock(profile: BaziProfile): { hour: number; minute: number; estimated: boolean } {
  if (profile.hourUnknown) return { hour: 12, minute: 0, estimated: true };
  const clock = SHICHEN_CLOCK[profile.shichen];
  if (!clock) return { hour: 12, minute: 0, estimated: true };
  return { hour: clock.hour, minute: clock.minute, estimated: false };
}

export function resolveBirthDateTime(profile: BaziProfile): (CivilDateTime & { estimatedHour: boolean }) | null {
  const solar = resolveSolarDate(profile);
  if (!solar) return null;
  const clock = resolveClock(profile);
  return { ...solar, hour: clock.hour, minute: clock.minute, estimatedHour: clock.estimated };
}

function jieqiFromSolar(solar: Solar, name: string): JieqiMoment | null {
  const table = solar.getLunar().getJieQiTable();
  const hit = table[name];
  if (!hit) return null;
  const dt = {
    year: hit.getYear(),
    month: hit.getMonth(),
    day: hit.getDay(),
    hour: hit.getHour(),
    minute: hit.getMinute(),
    second: hit.getSecond()
  };
  return {
    name,
    ...dt,
    stamp: Date.UTC(dt.year, dt.month - 1, dt.day, dt.hour, dt.minute, dt.second),
    iso: `${dt.year}-${pad(dt.month)}-${pad(dt.day)} ${pad(dt.hour)}:${pad(dt.minute)}:${pad(dt.second)}`
  };
}

export function listJieAround(year: number): JieqiMoment[] {
  const years = [year - 1, year, year + 1];
  const items: JieqiMoment[] = [];
  years.forEach((itemYear) => {
    const solar = Solar.fromYmd(itemYear, 6, 1);
    JIE_NAMES.forEach((name) => {
      const moment = jieqiFromSolar(solar, name);
      if (moment) items.push(moment);
    });
  });
  const unique = new Map<string, JieqiMoment>();
  items.forEach((item) => unique.set(`${item.name}-${item.iso}`, item));
  return Array.from(unique.values()).sort((a, b) => a.stamp - b.stamp);
}

export function lichunOfYear(year: number) {
  return jieqiFromSolar(Solar.fromYmd(year, 2, 4), "立春");
}

export function adjacentJie(birth: CivilDateTime) {
  const stamp = toStamp(birth) + (birth.minute ? 0 : 0);
  const birthStamp = Date.UTC(birth.year, birth.month - 1, birth.day, birth.hour, birth.minute, 0);
  const list = listJieAround(birth.year);
  let prev: JieqiMoment | null = null;
  let next: JieqiMoment | null = null;
  for (const item of list) {
    if (item.stamp <= birthStamp) prev = item;
    if (item.stamp > birthStamp) {
      next = item;
      break;
    }
  }
  return { prev, next, birthStamp: stamp };
}

export function eightCharAt(dt: CivilDateTime) {
  const lunar = Solar.fromYmdHms(dt.year, dt.month, dt.day, dt.hour, dt.minute, 0).getLunar();
  const eight = lunar.getEightChar();
  eight.setSect(2);
  return { lunar, eight };
}

export function yearGanzhiByLichun(year: number) {
  const lichun = lichunOfYear(year);
  const after = lichun
    ? Solar.fromYmdHms(lichun.year, lichun.month, lichun.day, lichun.hour, Math.min(lichun.minute + 1, 59), lichun.second)
    : Solar.fromYmdHms(year, 2, 5, 12, 0, 0);
  return after.getLunar().getYearInGanZhiExact();
}

export function shengxiaoByLichun(dt: CivilDateTime) {
  return Solar.fromYmdHms(dt.year, dt.month, dt.day, dt.hour, dt.minute, 0).getLunar().getYearShengXiaoExact();
}

export function convertProfileCalendars(profile: BaziProfile) {
  const solar = resolveSolarDate(profile);
  if (!solar) return null;
  const lunar = solarToLunarDate(solar.year, solar.month, solar.day);
  if (!lunar) return null;
  return { solar, lunar };
}

export function calendarLabel(calendar: CalendarType) {
  return calendar === "lunar" ? "农历" : "公历";
}
