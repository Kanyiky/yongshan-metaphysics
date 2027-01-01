/**
 * 六爻总装引擎。十八步固定顺序：
 * 1 校验问题 2 校验起卦 3 组装六爻 4 识别本卦 5 识别变卦
 * 6 归宫 7 世应 8 纳甲 9 六亲 10 历法 11 六神 12 排盘
 * 13 伏神 14 旺衰 15 动变 16 用神 17 主题规则 18 报告
 * 任一步失败即中止，不生成完整报告。
 */
import { resolveLiuyaoCalendar, validateCivilInput, DEFAULT_TIME_ZONE } from "./calendar";
import { buildCastLines } from "./casting";
import { buildChart, identifyHexagrams } from "./chart";
import { findHiddenSpirits } from "./hidden";
import { palaceOfHexagram } from "./palaces";
import { validateQuestion } from "./question-validator";
import { analyzeReading } from "./analyzer";
import { buildReport, LIUYAO_REPORT_VERSION } from "./report";
import { isTopicId } from "./topics";
import type { EngineResult, LiuyaoInput, LiuyaoReading } from "./types";

export const LIUYAO_ALGORITHM_VERSION = "liuyao-1.0.0";

export function divine(input: LiuyaoInput): EngineResult {
  if (!isTopicId(input.topic)) return { ok: false, message: "占问主题无效。" };

  const questionCheck = validateQuestion(input.question || "", input.topic);
  if (!questionCheck.ok) return { ok: false, message: questionCheck.message };

  const timeZone = input.timeZone || DEFAULT_TIME_ZONE;
  const civilError = validateCivilInput({
    year: input.year,
    month: input.month,
    day: input.day,
    hour: input.hour,
    minute: input.minute,
    timeZone
  });
  if (civilError) return { ok: false, message: civilError };

  const cast = buildCastLines(input.lines, input.coins);
  if (!cast.ok) return cast;

  try {
    const { ben, bian } = identifyHexagrams(cast.lines);
    const palace = palaceOfHexagram(ben);
    const bianPalace = palaceOfHexagram(bian);
    const calendar = resolveLiuyaoCalendar(
      {
        year: input.year,
        month: input.month,
        day: input.day,
        hour: input.hour,
        minute: input.minute
      },
      timeZone
    );
    const chart = buildChart({ ben, bian, castLines: cast.lines, dayStem: calendar.dayStem });
    const hidden = findHiddenSpirits(ben, chart);
    const movingPositions = cast.lines.filter((line) => line.moving).map((line) => line.position);
    const analysis = analyzeReading({
      topic: input.topic,
      question: questionCheck.question,
      questionCheck,
      gender: input.gender,
      ben,
      chart,
      hidden,
      calendar
    });

    const readingWithoutReport: Omit<LiuyaoReading, "report"> = {
      algorithmVersion: LIUYAO_ALGORITHM_VERSION,
      reportVersion: LIUYAO_REPORT_VERSION,
      input: {
        ...input,
        timeZone,
        question: questionCheck.topicOnlyMode ? "" : questionCheck.question
      },
      questionCheck,
      castLines: cast.lines,
      ben,
      bian,
      movingPositions,
      palace,
      bianPalace,
      chart,
      hidden,
      calendar,
      analysis
    };

    return {
      ok: true,
      reading: {
        ...readingWithoutReport,
        report: buildReport(readingWithoutReport)
      }
    };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "排盘失败，已中止报告。" };
  }
}
