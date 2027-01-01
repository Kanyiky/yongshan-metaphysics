/**
 * 旺衰综合月建、日辰、旬空、月破与动静。保留多项条件，不压成单一分数。
 */
import { isClash, isCombine } from "./branches";
import { branchElement, generates, overcomes, wangShuaiOf } from "./wuxing";
import type { CalendarSnapshot, ChartLine, LineStrength, StrengthFactor, WuXing } from "./types";

function monthState(line: ChartLine, calendar: CalendarSnapshot): { state: string; factors: StrengthFactor[] } {
  const factors: StrengthFactor[] = [];
  const monthElement = branchElement(calendar.monthBranch);
  if (line.branch === calendar.monthBranch) {
    factors.push({ source: "月建", effect: "临月建", detail: `${line.branch}临${calendar.monthBranch}月` });
  }
  if (line.branch === calendar.monthBreak) {
    factors.push({ source: "月建", effect: "月破", detail: `${line.branch}为${calendar.monthBranch}月所破` });
  }
  if (generates(monthElement, line.element)) {
    factors.push({ source: "月建", effect: "月生", detail: `${calendar.monthBranch}月生${line.element}` });
  } else if (overcomes(monthElement, line.element)) {
    factors.push({ source: "月建", effect: "月克", detail: `${calendar.monthBranch}月克${line.element}` });
  } else if (generates(line.element, monthElement)) {
    factors.push({ source: "月建", effect: "泄于月", detail: `${line.element}生${calendar.monthBranch}月` });
  } else if (overcomes(line.element, monthElement)) {
    factors.push({ source: "月建", effect: "耗于月", detail: `${line.element}克${calendar.monthBranch}月` });
  } else if (line.element === monthElement && line.branch !== calendar.monthBranch) {
    factors.push({ source: "月建", effect: "月比和", detail: `${line.element}与月建同气` });
  }
  const state = factors.map((item) => item.effect).join("、") || "月令平常";
  return { state, factors };
}

function dayState(line: ChartLine, calendar: CalendarSnapshot): { state: string; factors: StrengthFactor[] } {
  const factors: StrengthFactor[] = [];
  const dayElement = branchElement(calendar.dayBranch);
  if (line.branch === calendar.dayBranch) {
    factors.push({ source: "日辰", effect: "临日辰", detail: `${line.branch}临${calendar.dayBranch}日` });
  }
  if (isClash(line.branch, calendar.dayBranch)) {
    factors.push({ source: "日辰", effect: "日冲", detail: `${calendar.dayBranch}日冲${line.branch}` });
    if (!line.moving) {
      const wang = wangShuaiOf(line.element, branchElement(calendar.monthBranch));
      if (wang === "旺" || wang === "相") {
        factors.push({ source: "日辰", effect: "暗动", detail: `${line.positionName}静而旺相逢日冲，记为暗动` });
      } else {
        factors.push({ source: "日辰", effect: "日破", detail: `${line.positionName}静而休囚逢日冲，力量受伤` });
      }
    }
  }
  if (isCombine(line.branch, calendar.dayBranch)) {
    factors.push({ source: "日辰", effect: "日合", detail: `${calendar.dayBranch}日合${line.branch}` });
  }
  if (generates(dayElement, line.element)) {
    factors.push({ source: "日辰", effect: "日生", detail: `${calendar.dayBranch}日生${line.element}` });
  } else if (overcomes(dayElement, line.element)) {
    factors.push({ source: "日辰", effect: "日克", detail: `${calendar.dayBranch}日克${line.element}` });
  }
  return { state: factors.map((item) => item.effect).join("、") || "日辰平常", factors };
}

export function analyzeLineStrength(chart: ChartLine[], calendar: CalendarSnapshot): LineStrength[] {
  const monthElement = branchElement(calendar.monthBranch);
  return chart.map((line) => {
    const month = monthState(line, calendar);
    const day = dayState(line, calendar);
    const factors = [...month.factors, ...day.factors];
    const isVoid = calendar.voidBranches.includes(line.branch);
    const monthBroken = line.branch === calendar.monthBreak;
    if (isVoid) factors.push({ source: "旬空", effect: "旬空", detail: `${line.branch}值${calendar.xun}旬空` });
    if (line.moving) factors.push({ source: "动静", effect: "发动", detail: `${line.positionName}为动爻` });
    const wangShuai = wangShuaiOf(line.element, monthElement);
    const summaryParts = [
      `${line.positionName}${line.relative}${line.ganZhi}${line.element}，月令${wangShuai}`,
      month.state,
      day.state
    ];
    if (isVoid) summaryParts.push("旬空");
    if (monthBroken) summaryParts.push("月破");
    return {
      position: line.position,
      branch: line.branch,
      element: line.element,
      relative: line.relative,
      wangShuai,
      factors,
      monthState: month.state,
      dayState: day.state,
      void: isVoid,
      monthBroken,
      moving: line.moving,
      summary: summaryParts.join("；")
    };
  });
}

export function strengthOfElement(element: WuXing, calendar: CalendarSnapshot) {
  return wangShuaiOf(element, branchElement(calendar.monthBranch));
}
