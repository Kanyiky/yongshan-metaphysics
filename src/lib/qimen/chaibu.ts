/**
 * 拆补法：交节即换节气，以日柱回溯最近甲己为符头，再查三元局数。
 * 无法可靠判定时中止，不猜测局数。
 */
import { DUN_LABEL, YUAN_BY_BRANCH, YUAN_LABEL, juOf } from "./data/ju-table";
import { BRANCHES, STEMS } from "./data/palaces";
import type { ChaibuFailure, ChaibuResult, QimenCalendarSnapshot } from "./types";

function ganzhiIndex(ganZhi: string): number {
  for (let i = 0; i < 60; i += 1) {
    if (`${STEMS[i % 10]}${BRANCHES[i % 12]}` === ganZhi) return i;
  }
  return -1;
}

function ganzhiByIndex(index: number): string {
  const normalized = ((index % 60) + 60) % 60;
  return `${STEMS[normalized % 10]}${BRANCHES[normalized % 12]}`;
}

export function findFuTou(dayGanZhi: string): { fuTouGanZhi: string; steps: number } | null {
  const start = ganzhiIndex(dayGanZhi);
  if (start < 0) return null;
  for (let steps = 0; steps < 5; steps += 1) {
    const ganZhi = ganzhiByIndex(start - steps);
    if (ganZhi[0] === "甲" || ganZhi[0] === "己") {
      return { fuTouGanZhi: ganZhi, steps };
    }
  }
  return null;
}

export function resolveChaibu(calendar: QimenCalendarSnapshot): ChaibuResult | ChaibuFailure {
  if (!calendar.jieqi?.name || !calendar.jieqi.shanghaiText) {
    return { ok: false, message: "当前节气或交节时刻无法可靠确定，已中止排局。" };
  }
  const dayGanZhi = calendar.pillars.day;
  const fuTou = findFuTou(dayGanZhi);
  if (!fuTou) {
    return { ok: false, message: `日柱 ${dayGanZhi} 无法回溯符头，已中止排局。` };
  }
  const fuTouBranch = fuTou.fuTouGanZhi[1];
  const yuan = YUAN_BY_BRANCH[fuTouBranch];
  if (!yuan) {
    return { ok: false, message: `符头 ${fuTou.fuTouGanZhi} 无法判定上中下元，已中止排局。` };
  }

  let juInfo: { dun: "yang" | "yin"; ju: number };
  try {
    juInfo = juOf(calendar.jieqi.name, yuan);
  } catch {
    return { ok: false, message: `节气 ${calendar.jieqi.name} 不在拆补局表中，已中止排局。` };
  }

  if (juInfo.dun !== calendar.dun) {
    return {
      ok: false,
      message: `节气阴阳遁与冬至夏至交节判定不一致（节气${DUN_LABEL[juInfo.dun]}，交节${DUN_LABEL[calendar.dun]}），已中止排局。`
    };
  }
  if (!Number.isInteger(juInfo.ju) || juInfo.ju < 1 || juInfo.ju > 9) {
    return { ok: false, message: "局数超出阳遁或阴遁一至九局，已中止排局。" };
  }

  return {
    ok: true,
    jieqiName: calendar.jieqi.name,
    jieqiShanghaiText: calendar.jieqi.shanghaiText,
    jieqiUtcMs: calendar.jieqi.utcMs,
    dayGanZhi,
    fuTouGanZhi: fuTou.fuTouGanZhi,
    fuTouBranch,
    yuan,
    yuanLabel: YUAN_LABEL[yuan],
    dun: juInfo.dun,
    dunLabel: DUN_LABEL[juInfo.dun],
    ju: juInfo.ju,
    juLabel: `${DUN_LABEL[juInfo.dun]}${juInfo.ju}局`
  };
}
