/**
 * 小六壬起课引擎。
 * 时间起课与数字起课完全独立：前者走农历月日时三宫，后者走三次数数落宫。
 * 公历↔农历换算只复用 src/lib/bazi/lunar.ts。
 */
import {
  formatLunarDate,
  formatSolarDate,
  lunarToSolar,
  solarToLunar,
  validateLunarDate
} from "../bazi/lunar";
import { palaceByIndex } from "./data/palaces";
import { validateQuestion } from "./question-validator";
import { isTopicId, topicLabel } from "./rules/topics";
import type {
  CalendarKind,
  CastInput,
  CivilDateTime,
  LunarCastDate,
  NumberCastDetail,
  NumberCastInput,
  PalaceIndex,
  PalaceStop,
  ShichenId,
  ShichenInfo,
  SolarCastDate,
  TimeCastDetail,
  TimeCastInput,
  TopicId,
  XiaoliurenCalcResult,
  XiaoliurenChart
} from "./types";

export const XIAOLIUREN_ALGORITHM_VERSION = "xiaoliuren-engine-1.0.0";
export const XIAOLIUREN_RULE_VERSION = "folk-six-palace-month-day-hour-v1";

export const PALM_CONVENTION =
  "本页采用民间通行的六宫掌诀：正月起大安，月上起日，日上起时，起点计为第一位。各家传承并不完全一致，此处只固定这一套计数口径。";

export const LEAP_MONTH_NOTE =
  "农历闰月按当月本月份计课。例如闰六月仍按六月起月宫，不改按七月。";

export const ZI_HOUR_NOTE =
  "子时取 23:00–00:59，时辰序号为 1。农历日按该时刻所在的当地民用日换算：23:00–23:59 仍用当日农历，不提前改到次日；00:00–00:59 用当日农历。";

export const NUMBER_CAST_NOTE =
  "数字起课按三次数数连续落宫：从大安起，起点计为第一位，超出六宫则循环。三次结果依次为第一次落宫、第二次落宫、第三次落宫，第三次为主要判断依据。";

export const SHICHEN_LIST: ShichenInfo[] = [
  { id: "zi", name: "子时", number: 1, range: "23:00–00:59" },
  { id: "chou", name: "丑时", number: 2, range: "01:00–02:59" },
  { id: "yin", name: "寅时", number: 3, range: "03:00–04:59" },
  { id: "mao", name: "卯时", number: 4, range: "05:00–06:59" },
  { id: "chen", name: "辰时", number: 5, range: "07:00–08:59" },
  { id: "si", name: "巳时", number: 6, range: "09:00–10:59" },
  { id: "wu", name: "午时", number: 7, range: "11:00–12:59" },
  { id: "wei", name: "未时", number: 8, range: "13:00–14:59" },
  { id: "shen", name: "申时", number: 9, range: "15:00–16:59" },
  { id: "you", name: "酉时", number: 10, range: "17:00–18:59" },
  { id: "xu", name: "戌时", number: 11, range: "19:00–20:59" },
  { id: "hai", name: "亥时", number: 12, range: "21:00–22:59" }
];

const SHICHEN_IDS = new Set(SHICHEN_LIST.map((item) => item.id));

function fail(message: string, field?: string): XiaoliurenCalcResult {
  return { ok: false, message, field };
}

export function mod6(value: number): PalaceIndex {
  return (((value % 6) + 6) % 6) as PalaceIndex;
}

/** 从起点顺数 count 位，起点计为第一位。 */
export function countFromStart(count: number): PalaceIndex {
  if (!Number.isInteger(count) || count < 1) {
    throw new Error("计数必须是正整数。");
  }
  return mod6(count - 1);
}

/** 从已落之宫再顺数 count 位，该宫计为第一位。 */
export function countFromPalace(startIndex: number, count: number): PalaceIndex {
  if (!Number.isInteger(count) || count < 1) {
    throw new Error("计数必须是正整数。");
  }
  return mod6(startIndex + count - 1);
}

export function monthPalaceIndex(lunarMonth: number): PalaceIndex {
  if (!Number.isInteger(lunarMonth) || lunarMonth < 1 || lunarMonth > 12) {
    throw new Error("农历月份须在 1 至 12 之间。");
  }
  return countFromStart(lunarMonth);
}

export function dayPalaceIndex(monthIndex: number, lunarDay: number): PalaceIndex {
  if (!Number.isInteger(lunarDay) || lunarDay < 1 || lunarDay > 30) {
    throw new Error("农历日期须在 1 至 30 之间。");
  }
  return countFromPalace(monthIndex, lunarDay);
}

export function hourPalaceIndex(dayIndex: number, shichenNumber: number): PalaceIndex {
  if (!Number.isInteger(shichenNumber) || shichenNumber < 1 || shichenNumber > 12) {
    throw new Error("时辰序号须在 1 至 12 之间。");
  }
  return countFromPalace(dayIndex, shichenNumber);
}

export function isShichenId(value: string): value is ShichenId {
  return SHICHEN_IDS.has(value as ShichenId);
}

export function shichenById(id: ShichenId): ShichenInfo {
  const found = SHICHEN_LIST.find((item) => item.id === id);
  if (!found) throw new Error(`未知时辰：${id}`);
  return found;
}

export function hourToShichen(hour: number): ShichenInfo {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new Error(`小时必须是 0 至 23：${hour}`);
  }
  const index = hour === 23 ? 0 : Math.floor((hour + 1) / 2);
  return SHICHEN_LIST[index];
}

export function parsePositiveInteger(raw: string | number): { ok: true; value: number } | { ok: false; message: string } {
  if (typeof raw === "number") {
    if (!Number.isInteger(raw) || raw <= 0 || !Number.isSafeInteger(raw)) {
      return { ok: false, message: "数字必须是正整数。" };
    }
    return { ok: true, value: raw };
  }
  const text = String(raw ?? "").trim();
  if (!text) return { ok: false, message: "数字不能为空。" };
  if (!/^[0-9]+$/.test(text)) return { ok: false, message: "数字必须是不含符号与小数的正整数。" };
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value <= 0) {
    return { ok: false, message: "数字必须是正整数。" };
  }
  return { ok: true, value };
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

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function clockText(hour: number, minute: number) {
  return `${pad(hour)}:${pad(minute)}`;
}

function resolveShichen(input: TimeCastInput): ShichenInfo | XiaoliurenCalcResult {
  if (input.shichen) {
    if (!isShichenId(input.shichen)) return fail("请选择十二时辰。", "time");
    return shichenById(input.shichen);
  }
  if (input.hour == null) return fail("请提供起课时刻或十二时辰。", "time");
  if (!Number.isInteger(input.hour) || input.hour < 0 || input.hour > 23) {
    return fail("小时必须是 0 至 23 的整数。", "time");
  }
  if (input.minute != null && (!Number.isInteger(input.minute) || input.minute < 0 || input.minute > 59)) {
    return fail("分钟必须是 0 至 59 的整数。", "time");
  }
  return hourToShichen(input.hour);
}

function resolveDates(input: TimeCastInput):
  | { solar: SolarCastDate; lunar: LunarCastDate }
  | XiaoliurenCalcResult {
  const year = Number(input.year);
  const month = Number(input.month);
  const day = Number(input.day);
  if (![year, month, day].every(Number.isInteger)) {
    return fail("起课日期必须为整数。", "date");
  }
  if (input.calendar === "lunar") {
    const leap = Boolean(input.leapMonth);
    const check = validateLunarDate(year, month, day, leap);
    if (!check.ok) return fail(check.message, "date");
    const solar = lunarToSolar(year, month, day, leap);
    if (!solar) return fail("农历日期无法换算为公历。", "date");
    return {
      solar,
      lunar: { year, month, day, leapMonth: leap }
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

function buildTimeSteps(lunarMonth: number, lunarDay: number, shichenNumber: number): [PalaceStop, PalaceStop, PalaceStop] {
  const monthIndex = monthPalaceIndex(lunarMonth);
  const dayIndex = dayPalaceIndex(monthIndex, lunarDay);
  const hourIndex = hourPalaceIndex(dayIndex, shichenNumber);
  return [
    { step: 1, role: "月宫（背景）", countValue: lunarMonth, index: monthIndex, name: palaceByIndex(monthIndex).name, palace: palaceByIndex(monthIndex) },
    { step: 2, role: "日宫（过程）", countValue: lunarDay, index: dayIndex, name: palaceByIndex(dayIndex).name, palace: palaceByIndex(dayIndex) },
    { step: 3, role: "时宫（最终落点）", countValue: shichenNumber, index: hourIndex, name: palaceByIndex(hourIndex).name, palace: palaceByIndex(hourIndex) }
  ];
}

function buildNumberSteps(n1: number, n2: number, n3: number): [PalaceStop, PalaceStop, PalaceStop] {
  const first = countFromStart(n1);
  const second = countFromPalace(first, n2);
  const third = countFromPalace(second, n3);
  return [
    { step: 1, role: "第一次落宫", countValue: n1, index: first, name: palaceByIndex(first).name, palace: palaceByIndex(first) },
    { step: 2, role: "第二次落宫", countValue: n2, index: second, name: palaceByIndex(second).name, palace: palaceByIndex(second) },
    { step: 3, role: "第三次落宫（最终落点）", countValue: n3, index: third, name: palaceByIndex(third).name, palace: palaceByIndex(third) }
  ];
}

function processSummary(method: "time" | "number", steps: [PalaceStop, PalaceStop, PalaceStop]) {
  if (method === "time") {
    return `月宫${steps[0].name} → 日宫${steps[1].name} → 时宫${steps[2].name}`;
  }
  return `第一次${steps[0].name} → 第二次${steps[1].name} → 第三次${steps[2].name}`;
}

function acceptTopicAndQuestion(topic: TopicId, question: string) {
  if (!isTopicId(topic)) return fail("请先选择占问主题。", "topic");
  const checked = validateQuestion(question, topic);
  if (!checked.ok) return fail(checked.message, "question");
  return checked;
}

export function castByTime(input: TimeCastInput): XiaoliurenCalcResult {
  const accepted = acceptTopicAndQuestion(input.topic, input.question);
  if ("ok" in accepted && accepted.ok === false) return accepted;
  const questionCheck = accepted as Exclude<typeof accepted, XiaoliurenCalcResult>;

  const dates = resolveDates(input);
  if ("ok" in dates && dates.ok === false) return dates;
  const resolved = dates as { solar: SolarCastDate; lunar: LunarCastDate };

  const shichen = resolveShichen(input);
  if ("ok" in shichen && shichen.ok === false) return shichen;
  const hourInfo = shichen as ShichenInfo;

  const hour = input.hour ?? (hourInfo.id === "zi" ? 0 : (hourInfo.number - 1) * 2 - 1);
  const minute = input.minute ?? 0;
  const steps = buildTimeSteps(resolved.lunar.month, resolved.lunar.day, hourInfo.number);
  const notes = [PALM_CONVENTION, ZI_HOUR_NOTE, LEAP_MONTH_NOTE];
  if (resolved.lunar.leapMonth) {
    notes.push(`本次农历为闰${resolved.lunar.month}月，月宫仍按${resolved.lunar.month}月计数。`);
  }

  const cast: TimeCastDetail = {
    method: "time",
    calendar: input.calendar,
    solar: resolved.solar,
    lunar: resolved.lunar,
    solarText: formatSolarDate(resolved.solar.year, resolved.solar.month, resolved.solar.day),
    lunarText: formatLunarDate(resolved.lunar.year, resolved.lunar.month, resolved.lunar.day, resolved.lunar.leapMonth),
    clockText: input.hour == null ? hourInfo.range : clockText(hour, minute),
    shichen: hourInfo,
    ziHour: hourInfo.id === "zi",
    leapMonthUsed: resolved.lunar.leapMonth,
    timeZone: input.timeZone || "",
    conventionNotes: notes
  };

  const chart: XiaoliurenChart = {
    ok: true,
    algorithmVersion: XIAOLIUREN_ALGORITHM_VERSION,
    ruleVersion: XIAOLIUREN_RULE_VERSION,
    method: "time",
    topic: input.topic,
    topicLabel: topicLabel(input.topic),
    questionCheck,
    cast,
    steps,
    finalPalace: steps[2].palace,
    processSummary: processSummary("time", steps)
  };
  return chart;
}

export function castByNumbers(input: NumberCastInput): XiaoliurenCalcResult {
  const accepted = acceptTopicAndQuestion(input.topic, input.question);
  if ("ok" in accepted && accepted.ok === false) return accepted;
  const questionCheck = accepted as Exclude<typeof accepted, XiaoliurenCalcResult>;

  const parsed = [input.n1, input.n2, input.n3].map((item, index) => {
    const result = parsePositiveInteger(item);
    return { index, result };
  });
  const invalid = parsed.find((item) => !item.result.ok);
  if (invalid && !invalid.result.ok) {
    return fail(`第${invalid.index + 1}个数字无效：${invalid.result.message}`, `n${invalid.index + 1}`);
  }
  const numbers = parsed.map((item) => (item.result.ok ? item.result.value : 0)) as [number, number, number];
  const steps = buildNumberSteps(numbers[0], numbers[1], numbers[2]);
  const cast: NumberCastDetail = {
    method: "number",
    numbers,
    conventionNotes: [PALM_CONVENTION, NUMBER_CAST_NOTE]
  };
  const chart: XiaoliurenChart = {
    ok: true,
    algorithmVersion: XIAOLIUREN_ALGORITHM_VERSION,
    ruleVersion: XIAOLIUREN_RULE_VERSION,
    method: "number",
    topic: input.topic,
    topicLabel: topicLabel(input.topic),
    questionCheck,
    cast,
    steps,
    finalPalace: steps[2].palace,
    processSummary: processSummary("number", steps)
  };
  return chart;
}

export function divine(input: CastInput): XiaoliurenCalcResult {
  if (input.method === "number") return castByNumbers(input);
  if (input.method === "time") return castByTime(input);
  return fail("未知起课方式。", "method");
}

export function previewLunarFromSolar(year: number, month: number, day: number) {
  const lunar = solarToLunar(year, month, day);
  if (!lunar) return null;
  return {
    lunar,
    lunarText: formatLunarDate(lunar.year, lunar.month, lunar.day, lunar.leapMonth),
    solarText: formatSolarDate(year, month, day)
  };
}

export function previewSolarFromLunar(year: number, month: number, day: number, leapMonth: boolean) {
  const check = validateLunarDate(year, month, day, leapMonth);
  if (!check.ok) return { ok: false as const, message: check.message };
  const solar = lunarToSolar(year, month, day, leapMonth);
  if (!solar) return { ok: false as const, message: "农历日期无法换算为公历。" };
  return {
    ok: true as const,
    solar,
    solarText: formatSolarDate(solar.year, solar.month, solar.day),
    lunarText: formatLunarDate(year, month, day, leapMonth)
  };
}

export function calendarKind(value: string): CalendarKind {
  return value === "lunar" ? "lunar" : "solar";
}
