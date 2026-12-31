/**
 * 梅花易数总装引擎。起卦、成卦、体用、分析与报告在此串联，具体规则仍留在各模块。
 */
import { analyzeReading } from "./analyzer";
import { castByNumbers, castByTime, trigramsFromCast } from "./casting";
import { buildHexagramChange, hexagramFromTrigrams } from "./hexagrams";
import { validateQuestion } from "./question-validator";
import { buildReport } from "./report";
import type { CastInput, EngineResult, MeihuaReading, NumberCastInput, TimeCastInput } from "./types";

export const MEIHUA_ALGORITHM_VERSION = "meihua-1.1.0";
export const MEIHUA_REPORT_VERSION = "meihua-report-2.0.0";

export function divine(input: CastInput): EngineResult {
  const questionCheck = validateQuestion(input.question || "", input.topic);
  if (!questionCheck.ok) return { ok: false, message: questionCheck.message };

  const cast = input.method === "time" ? castByTime(input as TimeCastInput) : castByNumbers(input as NumberCastInput);
  if (!cast.ok) return cast;

  const { upper, lower } = trigramsFromCast(cast.detail.upperNumber, cast.detail.lowerNumber);
  const movingLine = cast.detail.movingLine;
  const ben = hexagramFromTrigrams(upper.id, lower.id);
  const change = buildHexagramChange(upper.id, lower.id, movingLine);
  const analysis = analyzeReading({
    topic: input.topic,
    question: questionCheck.question,
    questionCheck,
    cast: cast.detail,
    upper,
    lower,
    ben,
    change,
    movingLine
  });

  const readingWithoutReport: Omit<MeihuaReading, "report"> = {
    algorithmVersion: MEIHUA_ALGORITHM_VERSION,
    reportVersion: MEIHUA_REPORT_VERSION,
    input: { ...input, question: questionCheck.topicOnlyMode ? "" : questionCheck.question },
    questionCheck,
    cast: cast.detail,
    upper,
    lower,
    movingLine,
    ben,
    hu: change.hu,
    bian: change.bian,
    change,
    analysis
  };

  return {
    ok: true,
    reading: {
      ...readingWithoutReport,
      report: buildReport(readingWithoutReport)
    }
  };
}
