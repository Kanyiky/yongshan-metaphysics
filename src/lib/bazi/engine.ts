import {
  BRANCH_META,
  STEM_META,
  STEMS,
  BRANCHES,
  analyzeRelations,
  collectTenGods,
  countWuXing,
  formatShichen,
  getNayin,
  hiddenStemsOf,
  mainHiddenStem,
  shichenById,
  tenGod,
  validateSolarDate
} from "./core";
import {
  adjacentJie,
  convertProfileCalendars,
  eightCharAt,
  resolveBirthDateTime,
  shengxiaoByLichun,
  yearGanzhiByLichun
} from "./calendar";
import { formatLunarDate, formatSolarDate, lunarToSolar, solarToLunar, validateLunarDate } from "./lunar";
import { formatBirthplace } from "./location";
import { analyzeChart } from "./analyzer";
import { relationsInvolving } from "./relations";
import { generateBaziReport } from "./report-engine";
import {
  BAZI_ALGORITHM_VERSION,
  BAZI_RULE_SET_VERSION,
  BAZI_RULE_VERSION,
  ZIPING_STANDARD_V1,
  dayunForward
} from "./rules";
import type {
  BaziChartResult,
  BaziPillar,
  BaziProfile,
  DayunStage,
  LiunianItem,
  PillarKey,
  ValidationIssue
} from "./types";

const PILLAR_LABEL: Record<PillarKey, string> = {
  year: "年柱",
  month: "月柱",
  day: "日柱",
  hour: "时柱"
};

export function createEmptyProfile(): BaziProfile {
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
    location: null,
    convertedSolar: null,
    convertedLunar: null
  };
}

function jiaziIndex(stem: string, branch: string) {
  for (let i = 0; i < 60; i += 1) {
    if (STEMS[i % 10] === stem && BRANCHES[i % 12] === branch) return i;
  }
  return 0;
}

function ganzhiByIndex(index: number) {
  const normalized = ((index % 60) + 60) % 60;
  return { stem: STEMS[normalized % 10], branch: BRANCHES[normalized % 12], ganzhi: `${STEMS[normalized % 10]}${BRANCHES[normalized % 12]}` };
}

function buildPillar(key: PillarKey, stem: string, branch: string, dayStem: string): BaziPillar {
  const stemMeta = STEM_META[stem];
  const branchMeta = BRANCH_META[branch];
  const hidden = hiddenStemsOf(branch, dayStem);
  return {
    key,
    label: PILLAR_LABEL[key],
    stem,
    branch,
    stemTenGod: key === "day" ? "日主" : tenGod(dayStem, stem),
    branchTenGod: tenGod(dayStem, mainHiddenStem(branch)),
    hiddenStems: hidden,
    nayin: getNayin(stem, branch),
    stemElement: stemMeta.element,
    branchElement: branchMeta.element,
    stemYinYang: stemMeta.yinyang,
    branchYinYang: branchMeta.yinyang,
    unknown: false
  };
}

function addAge(birth: { year: number; month: number; day: number }, years: number, months: number, days: number) {
  const date = new Date(Date.UTC(birth.year, birth.month - 1, birth.day));
  date.setUTCFullYear(date.getUTCFullYear() + years);
  date.setUTCMonth(date.getUTCMonth() + months);
  date.setUTCDate(date.getUTCDate() + days);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

function luckWeight(relations: ReturnType<typeof analyzeRelations>): DayunStage["weight"] {
  const involving = relationsInvolving(relations, ["大运"]);
  const touchesCore = (item: (typeof involving)[number]) => item.pillars.includes("月柱") || item.pillars.includes("日柱");
  if (involving.some((item) => touchesCore(item) && (item.type === "冲" || item.type === "刑" || item.type === "三合" || item.type === "会"))) return "focus";
  if (involving.some((item) => item.type === "冲" || item.type === "合" || item.type === "半合" || item.scope === "天干")) return "normal";
  return "mild";
}

function luckRelationText(natal: Array<{ label: string; stem: string; branch: string }>, extra: { label: string; stem: string; branch: string }, monthBranch: string) {
  const relations = analyzeRelations([...natal, extra]);
  const rank = (item: { type: string }) => ({ 冲: 0, 刑: 1, 三合: 2, 会: 2, 合: 3, 半合: 4, 拱合: 5, 害: 6, 破: 7 }[item.type] ?? 8);
  const hits = relationsInvolving(relations, [extra.label])
    .filter((item) => item.pillars.includes(extra.label))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 4);
  return {
    relations,
    text: hits.map((item) => item.detail.replace(/合而不化，只作合绊，不作化气。/g, "合而不化。")).join("") || `${extra.label}${extra.stem}${extra.branch}与原局未见直接冲合刑会。`,
    monthBranch
  };
}

function buildDayun(
  profile: BaziProfile,
  birth: { year: number; month: number; day: number; hour: number; minute: number },
  monthStem: string,
  monthBranch: string,
  yearStem: string,
  dayStem: string,
  natal: Array<{ label: string; stem: string; branch: string }>
) {
  const gender = profile.gender === "female" ? "female" : "male";
  const forward = dayunForward(yearStem, gender);
  const { prev, next, birthStamp } = adjacentJie(birth);
  const target = forward ? next : prev;
  const deltaMs = target ? Math.abs(target.stamp - birthStamp) : 0;
  const totalDays = deltaMs / 86400000;
  const startAgeYears = Math.floor(totalDays / 3);
  const remainDays = totalDays - startAgeYears * 3;
  const startAgeMonths = Math.floor(remainDays * 4);
  const remainMonths = remainDays * 4 - startAgeMonths;
  const startAgeDays = Math.round(remainMonths * 30);
  const startSolar = addAge(birth, startAgeYears, startAgeMonths, startAgeDays);
  const monthIndex = jiaziIndex(monthStem, monthBranch);
  const currentYear = new Date().getFullYear();
  const stages: DayunStage[] = [];

  for (let i = 1; i <= 10; i += 1) {
    const nextIndex = forward ? monthIndex + i : monthIndex - i;
    const gz = ganzhiByIndex(nextIndex);
    const startYear = startSolar.year + (i - 1) * 10;
    const endYear = startYear + 9;
    const startAge = startAgeYears + (i - 1) * 10;
    const status = currentYear < startYear ? "future" : currentYear > endYear ? "past" : "current";
    const hidden = hiddenStemsOf(gz.branch, dayStem);
    const luck = luckRelationText(natal, { label: "大运", stem: gz.stem, branch: gz.branch }, monthBranch);
    stages.push({
      id: `dy-${i}`,
      index: i,
      ganzhi: gz.ganzhi,
      stem: gz.stem,
      branch: gz.branch,
      startAge,
      startAgeText: i === 1 ? `${startAgeYears}岁${startAgeMonths}个月起运` : `${startAge}岁起`,
      startYear,
      endYear,
      status,
      stemTenGod: tenGod(dayStem, gz.stem),
      branchTenGod: tenGod(dayStem, mainHiddenStem(gz.branch)),
      branchRelation: `${gz.branch}藏${hidden.map((item) => item.stem).join("、")}`,
      natalRelation: luck.text,
      weight: luckWeight(luck.relations),
      liunian: []
    });
  }

  return {
    forward,
    startAgeYears,
    startAgeMonths,
    startAgeDays,
    startSolar,
    targetJie: target,
    stages
  };
}

function lichunYearNumber(year: number, month: number, day: number, hour: number, minute: number) {
  const ganzhi = eightCharAt({ year, month, day, hour, minute }).lunar.getYearInGanZhiExact();
  const civil = yearGanzhiByLichun(year);
  if (ganzhi === civil) return year;
  return year - 1;
}

function buildLiunianWindow(
  birthYearLichun: number,
  dayStem: string,
  stages: DayunStage[],
  fromYear: number,
  natal: Array<{ label: string; stem: string; branch: string }>,
  monthBranch: string
): LiunianItem[] {
  const items: LiunianItem[] = [];
  for (let year = fromYear; year <= fromYear + 10; year += 1) {
    const ganzhi = yearGanzhiByLichun(year);
    const stage = stages.find((item) => year >= item.startYear && year <= item.endYear) || stages[stages.length - 1];
    const extra = [
      ...natal,
      ...(stage ? [{ label: "大运", stem: stage.stem, branch: stage.branch }] : []),
      { label: "流年", stem: ganzhi[0], branch: ganzhi[1] }
    ];
    const yearRelations = relationsInvolving(analyzeRelations(extra), ["流年"]);
    const natalHits = yearRelations.filter((item) => item.pillars.includes("流年") && item.pillars.some((label) => ["年柱", "月柱", "日柱", "时柱"].includes(label)));
    const dayunHits = yearRelations.filter((item) => item.pillars.includes("流年") && item.pillars.includes("大运"));
    items.push({
      year,
      ganzhi,
      age: year - birthYearLichun + 1,
      stemTenGod: tenGod(dayStem, ganzhi[0]),
      branchTenGod: tenGod(dayStem, mainHiddenStem(ganzhi[1])),
      dayunId: stage?.id || "",
      dayunGanzhi: stage?.ganzhi || "",
      branchRelation: `${ganzhi[1]}藏${hiddenStemsOf(ganzhi[1], dayStem).map((item) => item.stem).join("、")}`,
      natalRelation: natalHits.map((item) => item.detail).join("") || `${ganzhi}与原局未见直接冲合刑会。`,
      dayunRelation: stage
        ? (dayunHits.map((item) => item.detail).join("") || `该年处于大运${stage.ganzhi}，流年与大运未见直接冲合。`)
        : "该年大运尚未排定。"
    });
  }
  return items;
}

export class BaziEngine {
  validate(profile: BaziProfile): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    if (!profile.gender) {
      issues.push({ field: "gender", message: "请选择性别。" });
    }
    if (profile.year === "" || profile.month === "" || profile.day === "") {
      issues.push({ field: "date", message: "请完整选择出生年、月、日。" });
    } else if (profile.calendar === "solar") {
      const check = validateSolarDate(Number(profile.year), Number(profile.month), Number(profile.day));
      if (!check.ok) issues.push({ field: "date", message: check.message });
    } else {
      const check = validateLunarDate(Number(profile.year), Number(profile.month), Number(profile.day), profile.leapMonth);
      if (!check.ok) issues.push({ field: "date", message: check.message });
    }
    if (!profile.hourUnknown && !shichenById(profile.shichen)) {
      issues.push({ field: "time", message: "请选择十二时辰，或勾选出生时辰不详。" });
    }
    return issues;
  }

  convertCalendar(profile: BaziProfile) {
    if (profile.year === "" || profile.month === "" || profile.day === "") return null;
    if (profile.calendar === "solar") {
      const lunar = solarToLunar(Number(profile.year), Number(profile.month), Number(profile.day));
      if (!lunar) return null;
      return {
        from: formatSolarDate(Number(profile.year), Number(profile.month), Number(profile.day)),
        to: formatLunarDate(lunar.year, lunar.month, lunar.day, lunar.leapMonth),
        lunar,
        solar: { year: Number(profile.year), month: Number(profile.month), day: Number(profile.day) }
      };
    }
    const solar = lunarToSolar(Number(profile.year), Number(profile.month), Number(profile.day), profile.leapMonth);
    if (!solar) return null;
    return {
      from: formatLunarDate(Number(profile.year), Number(profile.month), Number(profile.day), profile.leapMonth),
      to: formatSolarDate(solar.year, solar.month, solar.day),
      lunar: { year: Number(profile.year), month: Number(profile.month), day: Number(profile.day), leapMonth: profile.leapMonth },
      solar
    };
  }

  assembleChart(profile: BaziProfile): BaziChartResult {
    const issues = this.validate(profile);
    if (issues.length) {
      throw new Error(issues[0].message);
    }
    const converted = convertProfileCalendars(profile);
    const birth = resolveBirthDateTime(profile);
    if (!converted || !birth) {
      throw new Error("出生日期无法换算。");
    }

    const { eight, lunar } = eightCharAt(birth);
    const yearStem = eight.getYearGan();
    const yearBranch = eight.getYearZhi();
    const monthStem = eight.getMonthGan();
    const monthBranch = eight.getMonthZhi();
    const dayStem = eight.getDayGan();
    const dayBranch = eight.getDayZhi();
    const year = buildPillar("year", yearStem, yearBranch, dayStem);
    const month = buildPillar("month", monthStem, monthBranch, dayStem);
    const day = buildPillar("day", dayStem, dayBranch, dayStem);
    const hour = profile.hourUnknown ? null : buildPillar("hour", eight.getTimeGan(), eight.getTimeZhi(), dayStem);
    const visible = [year, month, day, hour];
    const wuxing = countWuXing(visible);
    const tenGods = collectTenGods(dayStem, visible);
    const relations = analyzeRelations(visible);
    const natal = visible.filter(Boolean).map((item) => ({ label: item!.label, stem: item!.stem, branch: item!.branch }));
    const dayunPack = buildDayun(profile, birth, monthStem, monthBranch, yearStem, dayStem, natal);
    const lichunYear = lichunYearNumber(birth.year, birth.month, birth.day, birth.hour, birth.minute);
    const currentYear = new Date().getFullYear();
    const window = buildLiunianWindow(lichunYear, dayStem, dayunPack.stages, currentYear, natal, monthBranch);
    dayunPack.stages.forEach((stage) => {
      stage.liunian = window.filter((item) => item.dayunId === stage.id);
    });

    const dayMeta = STEM_META[dayStem];
    const analysis = analyzeChart({
      profile,
      dayStem,
      pillars: { year, month, day, hour },
      hourUnknown: Boolean(profile.hourUnknown),
      wuxing,
      tenGods,
      relations
    });

    const startNote = profile.hourUnknown
      ? `时辰不详，起运按当日 12:00 估算。${dayunPack.forward ? "顺排" : "逆排"}，距${dayunPack.targetJie?.name || "相邻节"}折算为 ${dayunPack.startAgeYears} 岁 ${dayunPack.startAgeMonths} 个月。`
      : `${dayunPack.forward ? "顺排" : "逆排"}大运，出生时刻距${dayunPack.targetJie?.name || "相邻节"}按三天折一岁，起运 ${dayunPack.startAgeYears} 岁 ${dayunPack.startAgeMonths} 个月。`;

    const partial = {
      isDemo: false as const,
      engineReady: true as const,
      algorithmVersion: BAZI_ALGORITHM_VERSION,
      ruleVersion: BAZI_RULE_VERSION,
      ruleSetVersion: BAZI_RULE_SET_VERSION,
      note: `按${ZIPING_STANDARD_V1.name}真实排盘。年柱以立春交节为界，月柱以十二节交节为界。`,
      dayMaster: `${dayStem}${dayMeta.elementName}`,
      dayMasterElement: dayMeta.element,
      dayMasterYinYang: dayMeta.yinyang,
      hourUnknown: Boolean(profile.hourUnknown),
      hourEstimated: birth.estimatedHour,
      shengxiao: shengxiaoByLichun(birth),
      solar: converted.solar,
      lunar: converted.lunar,
      solarText: formatSolarDate(converted.solar.year, converted.solar.month, converted.solar.day),
      lunarText: formatLunarDate(converted.lunar.year, converted.lunar.month, converted.lunar.day, converted.lunar.leapMonth),
      birthDateTime: { year: birth.year, month: birth.month, day: birth.day, hour: birth.hour, minute: birth.minute },
      pillars: { year, month, day, hour },
      wuxing,
      wuxingStrengthNote: "表层个数只统计可见天干地支。实际力量另按月令、藏干与生克加权，个数不等于旺衰。",
      tenGods,
      relations,
      dayun: dayunPack.stages,
      dayunNote: startNote,
      dayunForward: dayunPack.forward,
      startAgeYears: dayunPack.startAgeYears,
      startAgeMonths: dayunPack.startAgeMonths,
      startAgeDays: dayunPack.startAgeDays,
      startSolar: dayunPack.startSolar,
      lichunNote: `农历${lunar.getYearInChinese()}年，生肖${shengxiaoByLichun(birth)}以立春为准。`,
      analysis
    };

    return {
      ...partial,
      report: generateBaziReport(profile, partial)
    };
  }

  previewSummary(profile: BaziProfile) {
    const dateReady = profile.year !== "" && profile.month !== "" && profile.day !== "";
    const timeReady = profile.hourUnknown || Boolean(shichenById(profile.shichen));
    const ready = Boolean(profile.gender && dateReady && timeReady);
    const dateText = dateReady
      ? (profile.calendar === "lunar"
        ? formatLunarDate(Number(profile.year), Number(profile.month), Number(profile.day), profile.leapMonth)
        : formatSolarDate(Number(profile.year), Number(profile.month), Number(profile.day)))
      : "未填写";
    const timeText = profile.hourUnknown
      ? "时辰不详，时柱未提供"
      : formatShichen(profile.shichen, profile.hourUnknown);
    return {
      ready,
      title: ready ? "已填资料摘要" : "四柱待定",
      lines: [
        `称呼：${profile.name || "未填写"}`,
        `性别：${profile.gender === "male" ? "男" : profile.gender === "female" ? "女" : "未选择"}`,
        `历法与日期：${profile.calendar === "lunar" ? "农历" : "公历"} · ${dateText}`,
        `出生时辰：${timeText}`,
        `出生地：${formatBirthplace(profile.location)}`,
        ready
          ? "四柱将在确认排盘后按子平标准体系排出。"
          : "出生资料尚未填写完整。正式排盘前不展示任何四柱干支。"
      ]
    };
  }
}

export const baziEngine = new BaziEngine();
