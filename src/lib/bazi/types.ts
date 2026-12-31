export type PendingRule = "pending";

export type CalendarType = "solar" | "lunar";
export type Gender = "male" | "female";
export type WuXing = "wood" | "fire" | "earth" | "metal" | "water";
export type YinYang = "yang" | "yin";
export type PillarKey = "year" | "month" | "day" | "hour";
export type TenGodName =
  | "比肩"
  | "劫财"
  | "食神"
  | "伤官"
  | "正财"
  | "偏财"
  | "正官"
  | "七杀"
  | "正印"
  | "偏印"
  | "日主";

export type RuleId =
  | "yearPillarBoundary"
  | "monthPillarJieqi"
  | "dayPillarEpoch"
  | "earlyLateZi"
  | "ziHourDayChange"
  | "hourBoundary"
  | "trueSolarTime"
  | "birthTimezone"
  | "dayunDirection"
  | "dayunStartAge"
  | "dayMasterStrength"
  | "patternJudgement"
  | "wuxingStrength";

export type BaziRuleOption = {
  id: string;
  label: string;
  summary: string;
};

export type BaziRuleRecord = {
  id: RuleId;
  name: string;
  status: PendingRule;
  question: string;
  options: BaziRuleOption[];
  note: string;
};

export type BaziEngineConfig = Record<RuleId, PendingRule>;

export type BaziLocation = {
  country?: string;
  countryId?: string;
  province: string;
  provinceId?: string;
  city: string;
  cityEn?: string;
  district?: string;
  lat?: number | null;
  lng?: number | null;
  label: string;
};

export type BaziProfile = {
  name: string;
  gender: Gender | "";
  calendar: CalendarType;
  year: number | "";
  month: number | "";
  day: number | "";
  leapMonth: boolean;
  shichen: string;
  hourUnknown: boolean;
  /** 出生地选填。展示时只取市名；旧记录中的国家、省市区字段读取时保留但不展示。 */
  location?: BaziLocation | null;
  convertedSolar?: { year: number; month: number; day: number } | null;
  convertedLunar?: { year: number; month: number; day: number; leapMonth: boolean } | null;
};

export type HiddenStem = {
  stem: string;
  tenGod: TenGodName | "未知";
  role: "本气" | "中气" | "余气";
};

export type BaziPillar = {
  key: PillarKey;
  label: string;
  stem: string;
  branch: string;
  stemTenGod: TenGodName | "未知";
  branchTenGod: TenGodName | "未知";
  hiddenStems: HiddenStem[];
  nayin: string;
  stemElement: WuXing;
  branchElement: WuXing;
  stemYinYang: YinYang;
  branchYinYang: YinYang;
  unknown: boolean;
};

export type WuXingCount = {
  key: WuXing;
  name: string;
  count: number;
  color: string;
  sources: string[];
  generate: string;
  restrain: string;
  generatedBy: string;
  restrainedBy: string;
};

export type TenGodStat = {
  name: Exclude<TenGodName, "日主">;
  count: number;
  positions: string[];
  combinations: string[];
  relationToDayMaster: string;
};

export type GanzhiRelation = {
  type: "合" | "冲" | "刑" | "害" | "破" | "会" | "三合";
  scope: "天干" | "地支";
  members: string[];
  pillars: string[];
  detail: string;
};

export type LiunianItem = {
  year: number;
  ganzhi: string;
  age: number;
  stemTenGod: TenGodName | "未知";
  branchRelation: string;
  natalRelation: string;
  dayunRelation: string;
};

export type DayunStage = {
  id: string;
  ganzhi: string;
  startAge: number;
  startYear: number;
  endYear: number;
  status: "past" | "current" | "future";
  stemTenGod: TenGodName | "未知";
  branchRelation: string;
  natalRelation: string;
  liunian: LiunianItem[];
};

export type ReportSection = {
  heading: string;
  body: string[];
  collapsible?: boolean;
};

export type ReportChapter = {
  id: string;
  title: string;
  conclusion: string;
  evidence: string[];
  theory: string[];
  analysis: string[];
  relations: string[];
};

export type BaziReport = {
  chapters: ReportChapter[];
  disclaimer: string;
  limitations: string[];
};

export type BaziChartResult = {
  isDemo: true;
  engineReady: false;
  algorithmVersion: string;
  ruleVersion: string;
  config: BaziEngineConfig;
  pendingRules: BaziRuleRecord[];
  note: string;
  dayMaster: string;
  dayMasterElement: WuXing;
  hourUnknown: boolean;
  pillars: {
    year: BaziPillar;
    month: BaziPillar;
    day: BaziPillar;
    hour: BaziPillar | null;
  };
  wuxing: WuXingCount[];
  wuxingStrengthNote: string;
  tenGods: TenGodStat[];
  relations: GanzhiRelation[];
  dayun: DayunStage[];
  dayunNote: string;
  report: BaziReport;
};

export type ValidationIssue = {
  field: "gender" | "date" | "time" | "calendar";
  message: string;
};

export type SavedBaziRecord = {
  id: string;
  savedAt: string;
  algorithmVersion: string;
  ruleVersion: string;
  profile: BaziProfile;
  result: BaziChartResult;
};
