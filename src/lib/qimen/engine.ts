/**
 * 奇门遁甲统一起局入口。历法、拆补、排盘、格局、主题分析一次完成。
 */
import { analyzeTopic } from "./analyzer";
import { buildQimenBoard } from "./board";
import { resolveQimenCalendar } from "./calendar";
import { resolveChaibu } from "./chaibu";
import { detectPatterns } from "./patterns";
import { validateQuestion } from "./question-validator";
import type { QimenCastResult, QimenInput } from "./types";

export const QIMEN_ALGORITHM_VERSION = "qimen-zhuanpan-chaibu-1.0.0";

export function castQimen(input: QimenInput): QimenCastResult {
  if (!input.topic) return { ok: false, message: "请先选择占问主题。", field: "topic" };
  if (input.topic === "career" && !input.careerSubtype) {
    return { ok: false, message: "请选择事业细分子项。", field: "careerSubtype" };
  }
  const checked = validateQuestion(input.question, input.topic);
  if (!checked.ok) return { ok: false, message: checked.message, field: "question" };

  try {
    const calendar = resolveQimenCalendar(
      {
        year: input.year,
        month: input.month,
        day: input.day,
        hour: input.hour,
        minute: input.minute
      },
      input.timeZone
    );
    const chaibu = resolveChaibu(calendar);
    if (!chaibu.ok) return { ok: false, message: chaibu.message, field: "chaibu" };
    const board = buildQimenBoard(calendar, chaibu);
    const patterns = detectPatterns(board);
    const analysis = analyzeTopic({ ...input, question: checked.question }, calendar, board, patterns);
    return {
      ok: true,
      input: { ...input, question: checked.question },
      calendar,
      chaibu,
      board,
      patterns,
      analysis,
      questionCheck: checked
    };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "起局失败。" };
  }
}
