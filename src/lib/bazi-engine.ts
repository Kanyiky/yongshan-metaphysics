export type PendingRule = "pending";

export type BaziEngineConfig = {
  trueSolarTime: PendingRule;
  jieqiMonthRule: PendingRule;
  dayunStartRule: PendingRule;
  timezoneRule: PendingRule;
  lunarConvertRule: PendingRule;
};

export const DEFAULT_BAZI_ENGINE_CONFIG: BaziEngineConfig = {
  trueSolarTime: "pending",
  jieqiMonthRule: "pending",
  dayunStartRule: "pending",
  timezoneRule: "pending",
  lunarConvertRule: "pending"
};

export type CalendarType = "solar" | "lunar";
export type Gender = "male" | "female";

export type BaziProfile = {
  name: string;
  gender: Gender | "";
  calendar: CalendarType;
  year: number | "";
  month: number | "";
  day: number | "";
  leapMonth: boolean;
  hour: number | "";
  minute: number | "";
  hourUnknown: boolean;
  location: string;
};

export type WuXing = "wood" | "fire" | "earth" | "metal" | "water";

export type HiddenStem = {
  stem: string;
  tenGod: string;
};

export type BaziPillar = {
  key: "year" | "month" | "day" | "hour";
  label: string;
  stem: string;
  branch: string;
  stemTenGod: string;
  branchTenGod: string;
  hiddenStems: HiddenStem[];
  nayin: string;
  stemElement: WuXing;
  branchElement: WuXing;
};

export type WuXingCount = {
  key: WuXing;
  name: string;
  count: number;
  color: string;
};

export type DayunStage = {
  id: string;
  ganzhi: string;
  startAge: number;
  startYear: number;
  endYear: number;
  status: "past" | "current" | "future";
  liunian: Array<{
    year: number;
    ganzhi: string;
    age: number;
  }>;
};

export type BaziChartResult = {
  isDemo: true;
  engineReady: false;
  config: BaziEngineConfig;
  note: string;
  dayMaster: string;
  pillars: {
    year: BaziPillar;
    month: BaziPillar;
    day: BaziPillar;
    hour: BaziPillar | null;
  };
  wuxing: WuXingCount[];
  dayun: DayunStage[];
  tenGods: Array<{ pillar: string; stem: string; branch: string }>;
  hiddenStemDetails: Array<{ pillar: string; items: HiddenStem[] }>;
  nayin: Array<{ pillar: string; value: string }>;
  relations: Array<{ title: string; detail: string }>;
};

export const WUXING_META: Record<WuXing, { name: string; color: string }> = {
  wood: { name: "木", color: "#5fa886" },
  fire: { name: "火", color: "#c96a5b" },
  earth: { name: "土", color: "#c6a361" },
  metal: { name: "金", color: "#dcd6c8" },
  water: { name: "水", color: "#5d8ec2" }
};

const DEMO_PILLARS: BaziChartResult["pillars"] = {
  year: {
    key: "year",
    label: "年柱",
    stem: "甲",
    branch: "子",
    stemTenGod: "七杀",
    branchTenGod: "正财",
    hiddenStems: [{ stem: "癸", tenGod: "正财" }],
    nayin: "海中金",
    stemElement: "wood",
    branchElement: "water"
  },
  month: {
    key: "month",
    label: "月柱",
    stem: "丙",
    branch: "寅",
    stemTenGod: "偏印",
    branchTenGod: "七杀",
    hiddenStems: [
      { stem: "甲", tenGod: "七杀" },
      { stem: "丙", tenGod: "偏印" },
      { stem: "戊", tenGod: "比肩" }
    ],
    nayin: "炉中火",
    stemElement: "fire",
    branchElement: "wood"
  },
  day: {
    key: "day",
    label: "日柱",
    stem: "戊",
    branch: "辰",
    stemTenGod: "日主",
    branchTenGod: "比肩",
    hiddenStems: [
      { stem: "戊", tenGod: "比肩" },
      { stem: "乙", tenGod: "正官" },
      { stem: "癸", tenGod: "正财" }
    ],
    nayin: "大林木",
    stemElement: "earth",
    branchElement: "earth"
  },
  hour: {
    key: "hour",
    label: "时柱",
    stem: "庚",
    branch: "申",
    stemTenGod: "食神",
    branchTenGod: "食神",
    hiddenStems: [
      { stem: "庚", tenGod: "食神" },
      { stem: "壬", tenGod: "偏财" },
      { stem: "戊", tenGod: "比肩" }
    ],
    nayin: "石榴木",
    stemElement: "metal",
    branchElement: "metal"
  }
};

function demoDayun(): DayunStage[] {
  const stages: Array<Omit<DayunStage, "liunian" | "status"> & { stems: string[] }> = [
    { id: "dy-1", ganzhi: "丁卯", startAge: 4, startYear: 1994, endYear: 2003, stems: ["丁卯", "戊辰", "己巳", "庚午", "辛未", "壬申", "癸酉", "甲戌", "乙亥", "丙子"] },
    { id: "dy-2", ganzhi: "戊辰", startAge: 14, startYear: 2004, endYear: 2013, stems: ["甲申", "乙酉", "丙戌", "丁亥", "戊子", "己丑", "庚寅", "辛卯", "壬辰", "癸巳"] },
    { id: "dy-3", ganzhi: "己巳", startAge: 24, startYear: 2014, endYear: 2023, stems: ["甲午", "乙未", "丙申", "丁酉", "戊戌", "己亥", "庚子", "辛丑", "壬寅", "癸卯"] },
    { id: "dy-4", ganzhi: "庚午", startAge: 34, startYear: 2024, endYear: 2033, stems: ["甲辰", "乙巳", "丙午", "丁未", "戊申", "己酉", "庚戌", "辛亥", "壬子", "癸丑"] },
    { id: "dy-5", ganzhi: "辛未", startAge: 44, startYear: 2034, endYear: 2043, stems: ["甲寅", "乙卯", "丙辰", "丁巳", "戊午", "己未", "庚申", "辛酉", "壬戌", "癸亥"] },
    { id: "dy-6", ganzhi: "壬申", startAge: 54, startYear: 2044, endYear: 2053, stems: ["甲子", "乙丑", "丙寅", "丁卯", "戊辰", "己巳", "庚午", "辛未", "壬申", "癸酉"] },
    { id: "dy-7", ganzhi: "癸酉", startAge: 64, startYear: 2054, endYear: 2063, stems: ["甲戌", "乙亥", "丙子", "丁丑", "戊寅", "己卯", "庚辰", "辛巳", "壬午", "癸未"] },
    { id: "dy-8", ganzhi: "甲戌", startAge: 74, startYear: 2064, endYear: 2073, stems: ["甲申", "乙酉", "丙戌", "丁亥", "戊子", "己丑", "庚寅", "辛卯", "壬辰", "癸巳"] }
  ];

  return stages.map((stage) => ({
    id: stage.id,
    ganzhi: stage.ganzhi,
    startAge: stage.startAge,
    endYear: stage.endYear,
    startYear: stage.startYear,
    status: stage.id === "dy-4" ? "current" : stage.startYear < 2024 ? "past" : "future",
    liunian: stage.stems.map((ganzhi, index) => ({
      year: stage.startYear + index,
      ganzhi,
      age: stage.startAge + index
    }))
  }));
}

export function createEmptyProfile(): BaziProfile {
  return {
    name: "",
    gender: "",
    calendar: "solar",
    year: "",
    month: "",
    day: "",
    leapMonth: false,
    hour: "",
    minute: "",
    hourUnknown: false,
    location: ""
  };
}

/**
 * 演示排盘入口。真实八字算法尚未接入，返回值固定为界面演示结构，
 * 不会根据出生资料推算四柱、五行、十神、大运或流年。
 */
export function getBaziPreviewResult(profile: BaziProfile, config: BaziEngineConfig = DEFAULT_BAZI_ENGINE_CONFIG): BaziChartResult {
  const hourUnknown = Boolean(profile.hourUnknown);
  const pillars = {
    year: DEMO_PILLARS.year,
    month: DEMO_PILLARS.month,
    day: DEMO_PILLARS.day,
    hour: hourUnknown ? null : DEMO_PILLARS.hour
  };

  const visiblePillars = [pillars.year, pillars.month, pillars.day, pillars.hour].filter(Boolean) as BaziPillar[];

  return {
    isDemo: true,
    engineReady: false,
    config,
    note: "演示数据，非真实排盘。真实八字排盘算法尚未接入。",
    dayMaster: "戊土",
    pillars,
    wuxing: [
      { key: "wood", name: "木", count: hourUnknown ? 2 : 2, color: WUXING_META.wood.color },
      { key: "fire", name: "火", count: 1, color: WUXING_META.fire.color },
      { key: "earth", name: "土", count: 2, color: WUXING_META.earth.color },
      { key: "metal", name: "金", count: hourUnknown ? 1 : 3, color: WUXING_META.metal.color },
      { key: "water", name: "水", count: 1, color: WUXING_META.water.color }
    ],
    dayun: demoDayun(),
    tenGods: visiblePillars.map((pillar) => ({
      pillar: pillar.label,
      stem: `${pillar.stem} · ${pillar.stemTenGod}`,
      branch: `${pillar.branch} · ${pillar.branchTenGod}`
    })),
    hiddenStemDetails: visiblePillars.map((pillar) => ({
      pillar: pillar.label,
      items: pillar.hiddenStems
    })),
    nayin: visiblePillars.map((pillar) => ({
      pillar: pillar.label,
      value: pillar.nayin
    })),
    relations: [
      { title: "木生火", detail: "演示结构中可见木与火相邻出现，仅用于展示生克条目的排版位置。" },
      { title: "火生土", detail: "演示结构中可见火与土相邻出现，真实旺衰需待排盘引擎接入后计算。" },
      { title: "土生金", detail: "演示结构中可见土与金相邻出现，此处不判断用神或忌神。" },
      { title: "金生水", detail: "演示结构中可见金与水相邻出现，生克说明将在真实数据接入后重写。" },
      { title: "水生木", detail: "演示结构中可见水与木相邻出现，当前条目不构成命局结论。" }
    ]
  };
}
