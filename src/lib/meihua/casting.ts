/**
 * 起卦模块。时间起卦与数字起卦各自取数，互不混用。
 */
import {
  DEFAULT_TIME_ZONE,
  branchNumber,
  isSupportedTimeZone,
  isValidCivilDate,
  resolveCastingLunar,
  solarToLunarSnapshot
} from "./calendar";
import { remainderEight, remainderSix, trigramByNumber } from "./trigrams";
import type { NumberCastDetail, NumberCastInput, TimeCastDetail, TimeCastInput, TopicId } from "./types";

export const TOPICS: { id: TopicId; label: string }[] = [
  { id: "career", label: "事业" },
  { id: "wealth", label: "财运" },
  { id: "love", label: "感情" },
  { id: "marriage", label: "婚姻" },
  { id: "study", label: "学业" },
  { id: "cooperation", label: "合作" },
  { id: "travel", label: "出行" },
  { id: "job", label: "求职" },
  { id: "business", label: "经营" },
  { id: "other", label: "其他" }
];

const TOPIC_IDS = new Set(TOPICS.map((item) => item.id));

export function isTopicId(value: string): value is TopicId {
  return TOPIC_IDS.has(value as TopicId);
}

export function topicLabel(id: TopicId): string {
  return TOPICS.find((item) => item.id === id)?.label || "其他";
}

export function parsePositiveInteger(raw: string): { ok: true; value: bigint } | { ok: false; message: string } {
  const text = String(raw ?? "").trim();
  if (!text) return { ok: false, message: "数字不能为空。" };
  if (!/^[0-9]+$/.test(text)) return { ok: false, message: "数字必须是不含符号与小数的整数。" };
  const value = BigInt(text);
  if (value <= 0n) return { ok: false, message: "数字必须是正整数。" };
  return { ok: true, value };
}

function validateCivil(input: { year: number; month: number; day: number; hour: number; minute: number; timeZone: string }) {
  if (!isSupportedTimeZone(input.timeZone || DEFAULT_TIME_ZONE)) {
    return "时区无法识别。";
  }
  if (!isValidCivilDate(input.year, input.month, input.day)) {
    return "公历日期无效，或超出 1901–2099 的换算范围。";
  }
  if (!Number.isInteger(input.hour) || input.hour < 0 || input.hour > 23) {
    return "小时必须是 0 至 23 的整数。";
  }
  if (!Number.isInteger(input.minute) || input.minute < 0 || input.minute > 59) {
    return "分钟必须是 0 至 59 的整数。";
  }
  return "";
}

export function castByTime(input: TimeCastInput): { ok: true; detail: TimeCastDetail } | { ok: false; message: string } {
  const timeZone = input.timeZone || DEFAULT_TIME_ZONE;
  const invalid = validateCivil({ ...input, timeZone });
  if (invalid) return { ok: false, message: invalid };
  if (!isTopicId(input.topic)) return { ok: false, message: "占问主题无效。" };

  const resolved = resolveCastingLunar({
    year: input.year,
    month: input.month,
    day: input.day,
    hour: input.hour,
    minute: input.minute
  });
  const yearZhiNumber = branchNumber(resolved.lunar.yearZhi);
  const upperSum = yearZhiNumber + resolved.lunar.lunarMonth + resolved.lunar.lunarDay;
  const lowerSum = upperSum + resolved.hourZhiNumber;
  const movingSum = lowerSum;
  const upperNumber = remainderEight(BigInt(upperSum));
  const lowerNumber = remainderEight(BigInt(lowerSum));
  const movingLine = remainderSix(BigInt(movingSum));

  return {
    ok: true,
    detail: {
      method: "time",
      timeZone,
      solar: {
        year: input.year,
        month: input.month,
        day: input.day,
        hour: input.hour,
        minute: input.minute
      },
      ziHourCrossed: resolved.ziHourCrossed,
      lunarYear: resolved.lunar.lunarYear,
      lunarMonth: resolved.lunar.lunarMonth,
      lunarDay: resolved.lunar.lunarDay,
      lunarLeap: resolved.lunar.lunarLeap,
      lunarText: resolved.lunar.lunarText,
      yearZhi: resolved.lunar.yearZhi,
      yearZhiNumber,
      hourZhi: resolved.hourZhi,
      hourZhiNumber: resolved.hourZhiNumber,
      upperSum,
      lowerSum,
      movingSum,
      upperNumber,
      lowerNumber,
      movingLine
    }
  };
}

export function castByNumbers(input: NumberCastInput): { ok: true; detail: NumberCastDetail } | { ok: false; message: string } {
  const timeZone = input.timeZone || DEFAULT_TIME_ZONE;
  const invalid = validateCivil({ ...input, timeZone });
  if (invalid) return { ok: false, message: `数字起卦仍需有效的占问时刻以判断旺衰：${invalid}` };
  if (!isTopicId(input.topic)) return { ok: false, message: "占问主题无效。" };

  const first = parsePositiveInteger(input.n1);
  const second = parsePositiveInteger(input.n2);
  const third = parsePositiveInteger(input.n3);
  if (!first.ok) return { ok: false, message: `第一个数字无效：${first.message}` };
  if (!second.ok) return { ok: false, message: `第二个数字无效：${second.message}` };
  if (!third.ok) return { ok: false, message: `第三个数字无效：${third.message}` };

  const lunar = solarToLunarSnapshot(input.year, input.month, input.day);
  return {
    ok: true,
    detail: {
      method: "number",
      raw: { n1: String(input.n1).trim(), n2: String(input.n2).trim(), n3: String(input.n3).trim() },
      upperNumber: remainderEight(first.value),
      lowerNumber: remainderEight(second.value),
      movingLine: remainderSix(third.value),
      seasonSolar: {
        year: input.year,
        month: input.month,
        day: input.day,
        hour: input.hour,
        minute: input.minute
      },
      timeZone,
      lunarYear: lunar.lunarYear,
      lunarMonth: lunar.lunarMonth,
      lunarDay: lunar.lunarDay,
      lunarLeap: lunar.lunarLeap,
      lunarText: lunar.lunarText
    }
  };
}

export function trigramsFromCast(upperNumber: number, lowerNumber: number) {
  return {
    upper: trigramByNumber(upperNumber),
    lower: trigramByNumber(lowerNumber)
  };
}
