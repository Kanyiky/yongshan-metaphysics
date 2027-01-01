/**
 * 纳音排盘。年柱、月柱、日柱、时柱干支一律调用现有八字历法引擎，不另写干支算法。
 */
import { BRANCH_META, STEM_META, formatShichen } from "../bazi/core";
import { baziEngine } from "../bazi/engine";
import { formatBirthplace, normalizeBirthplace } from "../bazi/location";
import type { BaziPillar, BaziProfile } from "../bazi/types";
import { nayinOf } from "./data/nayin-table";
import { analyzeDayLinks, analyzeDistribution, analyzePairRelations, ordinaryWuXingNote } from "./relations";
import type {
  NayinCalcResult,
  NayinChart,
  NayinElementName,
  NayinInput,
  NayinPillar,
  NayinPillarKey
} from "./types";

export const NAYIN_ALGORITHM_VERSION = "nayin-engine-1.0.0";
export const NAYIN_RULE_VERSION = "jiazi-nayin-sanming-v1";
export const NAYIN_CALENDAR_NOTE =
  "四柱干支直接调用本地八字历法引擎：年柱以立春交节为界，月柱以十二节交节为界，日柱按民用日连续纪日，时柱按十二时辰标准钟表时间。出生地只作记录，不按经度改写时辰。";
export const NAYIN_HOUR_UNKNOWN_NOTICE =
  "出生时辰不详，时柱干支与时柱纳音均未排出。下面只分析年、月、日三柱纳音，不补一个默认时辰。";

const PILLAR_LABEL: Record<NayinPillarKey, string> = {
  year: "年柱",
  month: "月柱",
  day: "日柱",
  hour: "时柱"
};

const WUXING_NAME: Record<string, NayinElementName> = {
  wood: "木",
  fire: "火",
  earth: "土",
  metal: "金",
  water: "水"
};

function fail(message: string, field?: string): NayinCalcResult {
  return { ok: false, message, field };
}

function toBaziProfile(input: NayinInput): BaziProfile {
  return {
    name: input.name || "",
    gender: input.gender,
    calendar: input.calendar,
    year: input.year,
    month: input.month,
    day: input.day,
    leapMonth: Boolean(input.leapMonth),
    shichen: input.shichen,
    hourUnknown: Boolean(input.hourUnknown),
    location: normalizeBirthplace(input.location)
  };
}

function elementNameOfStem(stem: string): NayinElementName {
  const key = STEM_META[stem]?.element;
  const name = key ? WUXING_NAME[key] : "";
  if (!name) throw new Error(`无法识别天干五行：${stem}`);
  return name;
}

function elementNameOfBranch(branch: string): NayinElementName {
  const key = BRANCH_META[branch]?.element;
  const name = key ? WUXING_NAME[key] : "";
  if (!name) throw new Error(`无法识别地支五行：${branch}`);
  return name;
}

function buildNayinPillar(key: NayinPillarKey, pillar: BaziPillar): NayinPillar {
  const entry = nayinOf(pillar.stem, pillar.branch);
  if (!entry) {
    throw new Error(`${PILLAR_LABEL[key]}${pillar.stem}${pillar.branch}不在六十甲子纳音表中。`);
  }
  const stemElement = elementNameOfStem(pillar.stem);
  const branchElement = elementNameOfBranch(pillar.branch);
  return {
    key,
    label: PILLAR_LABEL[key],
    stem: pillar.stem,
    branch: pillar.branch,
    ganzhi: `${pillar.stem}${pillar.branch}`,
    nayinName: entry.nayinName,
    nayinElement: entry.nayinElement,
    nayinElementKey: entry.nayinElementKey,
    stemElement,
    branchElement,
    ordinaryWuXingNote: ordinaryWuXingNote(pillar.stem, stemElement, pillar.branch, branchElement, entry.nayinName, entry.nayinElement)
  };
}

export function createEmptyNayinInput(): NayinInput {
  return {
    name: "",
    gender: "",
    calendar: "solar",
    year: "",
    month: "",
    day: "",
    leapMonth: false,
    shichen: "",
    hourUnknown: false,
    location: null
  };
}

export function calculateNayin(input: NayinInput): NayinCalcResult {
  if (input.gender !== "male" && input.gender !== "female") {
    return fail("请选择性别。", "gender");
  }
  if (input.year === "" || input.month === "" || input.day === "") {
    return fail("请完整选择出生年、月、日。", "date");
  }
  if (!input.hourUnknown && !input.shichen) {
    return fail("请选择十二时辰，或勾选出生时辰不详。", "time");
  }

  const profile = toBaziProfile(input);
  const issues = baziEngine.validate(profile);
  if (issues.length) {
    const field = issues[0].field === "time" ? "time" : issues[0].field === "gender" ? "gender" : "date";
    return fail(issues[0].message, field);
  }

  let chart;
  try {
    chart = baziEngine.assembleChart(profile);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "出生日期无法换算。", "date");
  }

  if (input.hourUnknown && chart.pillars.hour) {
    return fail("时辰不详时不应排出时柱。", "time");
  }
  if (!input.hourUnknown && !chart.pillars.hour) {
    return fail("时柱未能排出。", "time");
  }

  try {
    const yearPillar = buildNayinPillar("year", chart.pillars.year);
    const monthPillar = buildNayinPillar("month", chart.pillars.month);
    const dayPillar = buildNayinPillar("day", chart.pillars.day);
    const hourPillar = input.hourUnknown || !chart.pillars.hour ? null : buildNayinPillar("hour", chart.pillars.hour);
    const yearNayin = nayinOf(yearPillar.stem, yearPillar.branch);
    const monthNayin = nayinOf(monthPillar.stem, monthPillar.branch);
    const dayNayin = nayinOf(dayPillar.stem, dayPillar.branch);
    const hourNayin = hourPillar ? nayinOf(hourPillar.stem, hourPillar.branch) : null;
    if (!yearNayin || !monthNayin || !dayNayin || (hourPillar && !hourNayin)) {
      return fail("纳音表缺少对应干支。", "date");
    }

    const pillars = [yearPillar, monthPillar, dayPillar, hourPillar].filter((item): item is NayinPillar => Boolean(item));
    const result: NayinChart = {
      ok: true,
      algorithmVersion: NAYIN_ALGORITHM_VERSION,
      ruleVersion: NAYIN_RULE_VERSION,
      input: {
        ...input,
        location: profile.location || null
      },
      gender: input.gender,
      genderLabel: input.gender === "male" ? "男" : "女",
      solar: chart.solar,
      lunar: chart.lunar,
      solarText: chart.solarText,
      lunarText: chart.lunarText,
      shichenText: formatShichen(input.shichen, Boolean(input.hourUnknown)),
      locationText: formatBirthplace(profile.location),
      calendarNote: NAYIN_CALENDAR_NOTE,
      hourUnknown: Boolean(input.hourUnknown),
      hourUnknownNotice: input.hourUnknown ? NAYIN_HOUR_UNKNOWN_NOTICE : "",
      yearPillar,
      monthPillar,
      dayPillar,
      hourPillar,
      yearNayin,
      monthNayin,
      dayNayin,
      hourNayin,
      pillars,
      distribution: analyzeDistribution(pillars),
      pairRelations: analyzePairRelations(pillars),
      dayLinks: analyzeDayLinks(pillars)
    };
    return result;
  } catch (error) {
    return fail(error instanceof Error ? error.message : "纳音查表失败。");
  }
}
