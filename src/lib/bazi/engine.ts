import {
  BRANCH_META,
  STEM_META,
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
import { formatLunarDate, formatSolarDate, lunarToSolar, solarToLunar, validateLunarDate } from "./lunar";
import { generateBaziReport } from "./report-engine";
import {
  BAZI_ALGORITHM_VERSION,
  BAZI_RULE_VERSION,
  DEFAULT_BAZI_ENGINE_CONFIG,
  PENDING_RULES,
  allRulesPending
} from "./rules";
import { formatBirthplace } from "./location";
import type {
  BaziChartResult,
  BaziEngineConfig,
  BaziPillar,
  BaziProfile,
  DayunStage,
  PillarKey,
  ValidationIssue
} from "./types";

const DEMO_NOTE = "演示数据，非真实排盘（13 项核心排盘规则待确认）";

const DEMO_GANZHI: Record<PillarKey, { stem: string; branch: string; label: string }> = {
  year: { stem: "甲", branch: "子", label: "年柱" },
  month: { stem: "丙", branch: "寅", label: "月柱" },
  day: { stem: "戊", branch: "辰", label: "日柱" },
  hour: { stem: "庚", branch: "申", label: "时柱" }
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

function buildPillar(key: PillarKey, dayStem: string): BaziPillar {
  const source = DEMO_GANZHI[key];
  const stemMeta = STEM_META[source.stem];
  const branchMeta = BRANCH_META[source.branch];
  const hidden = hiddenStemsOf(source.branch, dayStem);
  const branchGodStem = mainHiddenStem(source.branch);
  return {
    key,
    label: source.label,
    stem: source.stem,
    branch: source.branch,
    stemTenGod: key === "day" ? "日主" : tenGod(dayStem, source.stem),
    branchTenGod: tenGod(dayStem, branchGodStem),
    hiddenStems: hidden,
    nayin: getNayin(source.stem, source.branch),
    stemElement: stemMeta.element,
    branchElement: branchMeta.element,
    stemYinYang: stemMeta.yinyang,
    branchYinYang: branchMeta.yinyang,
    unknown: false
  };
}

function demoDayun(dayStem: string, birthYear: number): DayunStage[] {
  const stages = [
    { id: "dy-1", ganzhi: "丁卯", startAge: 4, startYear: birthYear + 4 },
    { id: "dy-2", ganzhi: "戊辰", startAge: 14, startYear: birthYear + 14 },
    { id: "dy-3", ganzhi: "己巳", startAge: 24, startYear: birthYear + 24 },
    { id: "dy-4", ganzhi: "庚午", startAge: 34, startYear: birthYear + 34 },
    { id: "dy-5", ganzhi: "辛未", startAge: 44, startYear: birthYear + 44 },
    { id: "dy-6", ganzhi: "壬申", startAge: 54, startYear: birthYear + 54 },
    { id: "dy-7", ganzhi: "癸酉", startAge: 64, startYear: birthYear + 64 },
    { id: "dy-8", ganzhi: "甲戌", startAge: 74, startYear: birthYear + 74 }
  ];
  const currentYear = new Date().getFullYear();
  const liunianSeed = ["甲子", "乙丑", "丙寅", "丁卯", "戊辰", "己巳", "庚午", "辛未", "壬申", "癸酉"];

  return stages.map((stage) => {
    const endYear = stage.startYear + 9;
    const status = currentYear < stage.startYear ? "future" : currentYear > endYear ? "past" : "current";
    const stem = stage.ganzhi[0];
    const branch = stage.ganzhi[1];
    return {
      id: stage.id,
      ganzhi: stage.ganzhi,
      startAge: stage.startAge,
      startYear: stage.startYear,
      endYear,
      status,
      stemTenGod: tenGod(dayStem, stem),
      branchRelation: `${branch}与原局地支的合冲刑害，需在真实排盘后逐条核对。当前仅作演示。`,
      natalRelation: `演示大运${stage.ganzhi}与原局的关系说明，不代表真实岁运。`,
      liunian: liunianSeed.map((ganzhi, index) => {
        const year = stage.startYear + index;
        return {
          year,
          ganzhi,
          age: stage.startAge + index,
          stemTenGod: tenGod(dayStem, ganzhi[0]),
          branchRelation: `${ganzhi[1]}与大运地支${branch}的关系待真实排盘后计算。`,
          natalRelation: `${year}年流年${ganzhi}与原局关系为演示说明。`,
          dayunRelation: `该年处于演示大运${stage.ganzhi}阶段。`
        };
      })
    };
  });
}

export class BaziEngine {
  readonly config: BaziEngineConfig;

  constructor(config: BaziEngineConfig = DEFAULT_BAZI_ENGINE_CONFIG) {
    this.config = config;
  }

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

  assembleDemoChart(profile: BaziProfile): BaziChartResult {
    if (!allRulesPending(this.config)) {
      throw new Error("当前引擎仅允许在规则待确认状态下输出演示命盘。");
    }

    const dayStem = DEMO_GANZHI.day.stem;
    const year = buildPillar("year", dayStem);
    const month = buildPillar("month", dayStem);
    const day = buildPillar("day", dayStem);
    const hour = profile.hourUnknown ? null : buildPillar("hour", dayStem);
    const visible = [year, month, day, hour];
    const wuxing = countWuXing(visible);
    const tenGods = collectTenGods(dayStem, visible);
    const relations = analyzeRelations(visible);
    const birthYear = typeof profile.year === "number" ? profile.year : 1990;
    const dayun = demoDayun(dayStem, birthYear);
    const dayMeta = STEM_META[dayStem];

    const partial = {
      isDemo: true as const,
      engineReady: false as const,
      algorithmVersion: BAZI_ALGORITHM_VERSION,
      ruleVersion: BAZI_RULE_VERSION,
      config: this.config,
      pendingRules: PENDING_RULES,
      note: DEMO_NOTE,
      dayMaster: `${dayStem}${dayMeta.elementName}`,
      dayMasterElement: dayMeta.element,
      hourUnknown: Boolean(profile.hourUnknown),
      pillars: { year, month, day, hour },
      wuxing,
      wuxingStrengthNote: "五行数量按可见天干与地支统计。旺衰判断规则待确认，数量最多不等于最旺。",
      tenGods,
      relations,
      dayun,
      dayunNote: "大运顺逆与起运计算方式待确认，以下阶段、年龄与流年干支均为演示数据。"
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
          ? "四柱将在确认排盘后展示。当前规则待确认，结果页会标明演示数据。"
          : "出生资料尚未填写完整。正式排盘前不展示任何四柱干支。"
      ]
    };
  }
}

export const baziEngine = new BaziEngine();
