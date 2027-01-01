/**
 * 大六壬统一起课入口。历法、天地盘、四课、三传、天将、神煞与主题分析一次完成。
 */
import { analyzeTopic } from "./analyzer";
import { resolveDaliurenCalendar } from "./calendar";
import { validateQuestion } from "./question-validator";
import { buildSanChuan } from "./sanchuan";
import { buildShenSha } from "./shensha";
import { buildSiKe } from "./sike";
import { buildTianJiang } from "./tianjiang";
import { buildTianDiPan } from "./tiandipan";
import type { DaliurenCastResult, DaliurenChart, DaliurenInput, ManualKeInput } from "./types";

export const DALIUREN_ALGORITHM_VERSION = "daliuren-daquan-zhizhi-1.0.0";

export function castManualKe(input: ManualKeInput) {
  const pan = buildTianDiPan(input.yueJiang, input.occupyHour);
  const sike = buildSiKe(pan, input.dayStem, input.dayBranch);
  const tianjiang = buildTianJiang(pan, input.dayStem, input.occupyHour, input.dayNight);
  const sanchuan = buildSanChuan(pan, sike, tianjiang, input.dayStem, input.dayBranch, ["戌", "亥"]);
  return { pan, sike, tianjiang, sanchuan };
}

export function castDaliuren(input: DaliurenInput): DaliurenCastResult {
  if (!input.topic) return { ok: false, message: "请先选择占问主题。", field: "topic" };
  const checked = validateQuestion(input.question, input.topic);
  if (!checked.ok) return { ok: false, message: checked.message, field: "question" };

  try {
    const calendar = resolveDaliurenCalendar(
      {
        year: input.year,
        month: input.month,
        day: input.day,
        hour: input.hour,
        minute: input.minute
      },
      input.timeZone
    );
    const tiandipan = buildTianDiPan(calendar.yueJiang.branch, calendar.occupyHour);
    const sike = buildSiKe(tiandipan, calendar.pillars.dayStem, calendar.pillars.dayBranch);
    const tianjiang = buildTianJiang(tiandipan, calendar.pillars.dayStem, calendar.occupyHour, calendar.dayNight);
    const sanchuan = buildSanChuan(
      tiandipan,
      sike,
      tianjiang,
      calendar.pillars.dayStem,
      calendar.pillars.dayBranch,
      calendar.xunKong,
      calendar.dayNight
    );
    const shensha = buildShenSha(calendar, tiandipan, sike, sanchuan);
    const draft = {
      calendar,
      tiandipan,
      sike,
      sanchuan,
      tianjiang,
      shensha
    };
    const analysis = analyzeTopic({ ...input, question: checked.question }, draft);
    const chart: DaliurenChart = {
      ok: true,
      input: { ...input, question: checked.question },
      calendar,
      tiandipan,
      sike,
      sanchuan,
      tianjiang,
      shensha,
      analysis,
      questionCheck: checked
    };
    return chart;
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "起课失败。" };
  }
}
