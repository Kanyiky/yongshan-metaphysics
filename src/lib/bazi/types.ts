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

export type StrengthLevel = "偏旺" | "中和偏旺" | "中和" | "中和偏弱" | "偏弱";
export type RulePriority = "core" | "high" | "medium" | "low" | "uncertain" | "invalid";
export type RuleDomain =
  | "overview"
  | "strength"
  | "structure"
  | "pattern"
  | "wuxing"
  | "xiyong"
  | "personality"
  | "study"
  | "career"
  | "wealth"
  | "love"
  | "family"
  | "health"
  | "dayun"
  | "liunian"
  | "summary";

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

export type RelationHua = "合化" | "合而不化" | "成局" | "成局未化" | "半合" | "拱合" | "未成会";

export type GanzhiRelation = {
  type: "合" | "冲" | "刑" | "害" | "破" | "会" | "三合" | "半合" | "拱合";
  scope: "天干" | "地支";
  members: string[];
  pillars: string[];
  detail: string;
  comboKind?: "五合" | "六合" | "三合" | "生地半合" | "墓地半合" | "拱合" | "三会" | "自刑" | "三刑" | "相刑";
  hua?: RelationHua;
  huaElement?: WuXing;
};

export type LiunianItem = {
  year: number;
  ganzhi: string;
  age: number;
  stemTenGod: TenGodName | "未知";
  branchTenGod: TenGodName | "未知";
  dayunId: string;
  dayunGanzhi: string;
  branchRelation: string;
  natalRelation: string;
  dayunRelation: string;
};

export type DayunStage = {
  id: string;
  index: number;
  ganzhi: string;
  stem: string;
  branch: string;
  startAge: number;
  startAgeText: string;
  startYear: number;
  endYear: number;
  status: "past" | "current" | "future";
  stemTenGod: TenGodName | "未知";
  branchTenGod: TenGodName | "未知";
  branchRelation: string;
  natalRelation: string;
  weight: "focus" | "normal" | "mild";
  liunian: LiunianItem[];
};

export type StrengthFactor = {
  key: string;
  label: string;
  score: number;
  detail: string;
};

export type StrengthAnalysis = {
  level: StrengthLevel;
  score: number;
  special: string;
  deLing: boolean;
  rooted: boolean;
  factors: StrengthFactor[];
  supportScore: number;
  drainScore: number;
  conclusion: string;
  evidence: string[];
};

export type PatternAnalysis = {
  name: string;
  status: "成格" | "格局未定" | "条件不足";
  established: boolean;
  monthMain: string;
  revealed: string[];
  forming: string[];
  breaking: string[];
  rescue: string[];
  conclusion: string;
  evidence: string[];
};

export type WuXingPower = {
  key: WuXing;
  name: string;
  surfaceCount: number;
  power: number;
  state: string;
  constrained: boolean;
  flowing: boolean;
  missingSurface: boolean;
  note: string;
};

export type KeyRelation = GanzhiRelation & {
  grade: "core" | "high" | "medium" | "low";
  reason: string;
};

export type XiYongMethod = {
  id: "fuyi" | "tiaohou" | "tongguan" | "bingyao";
  title: string;
  direction: WuXing[];
  avoid: WuXing[];
  conclusion: string;
  evidence: string[];
};

export type XiYongAnalysis = {
  yong: string;
  xi: string;
  ji: string;
  tiaohou: string;
  tongguan: string;
  uncertain: boolean;
  conflictNote: string;
  methods: XiYongMethod[];
  conclusion: string;
  evidence: string[];
};

export type StructureAnalysis = {
  summary: string;
  combinations: string[];
  flow: string;
  contradiction: string;
  keyRelations: KeyRelation[];
  evidence: string[];
};

export type BaziAnalysis = {
  strength: StrengthAnalysis;
  structure: StructureAnalysis;
  pattern: PatternAnalysis;
  wuxingPower: WuXingPower[];
  xiyong: XiYongAnalysis;
  climate: string;
};

export type RenderedRule = {
  ruleId: string;
  domain: RuleDomain;
  priority: RulePriority;
  themeKey: string;
  title: string;
  conclusion: string;
  paragraphs?: string[];
  evidence: string[];
  analysis: string[];
  caution: string[];
};

export type ReportBlock = {
  id: string;
  title: string;
  items: RenderedRule[];
};

export type ReportChapter = {
  id: string;
  title: string;
  conclusion: string;
  lead: string;
  paragraphs: string[];
  evidence: string[];
  theory: string[];
  analysis: string[];
  relations: string[];
  blocks?: ReportBlock[];
};

export type LiunianReport = {
  year: number;
  ganzhi: string;
  stemTenGod: string;
  dayunGanzhi: string;
  relations: string[];
  career: string;
  wealth: string;
  loveFamily: string;
  caution: string;
  analysis: string[];
  paragraphs: string[];
  ruleIds: string[];
};

export type DayunReport = {
  id: string;
  ganzhi: string;
  startAgeText: string;
  startYear: number;
  endYear: number;
  stemTenGod: string;
  weight: "focus" | "normal" | "mild";
  conclusion: string;
  evidence: string[];
  analysis: string[];
  paragraphs: string[];
  ruleIds: string[];
};

export type BaziReport = {
  algorithmVersion: string;
  ruleSetVersion: string;
  chapters: ReportChapter[];
  overview: {
    solarText: string;
    lunarText: string;
    shichenText: string;
    placeText: string;
    genderText: string;
    shengxiao: string;
    dayMaster: string;
    dayMasterElement: string;
    dayMasterYinYang: string;
    strengthLevel: string;
    pattern: string;
    structure: string;
    xiyong: string;
    highlight: string;
    brief: string;
  };
  personality: ReportBlock[];
  domains: ReportBlock[];
  dayun: DayunReport[];
  liunian: LiunianReport[];
  summary: string[];
  disclaimer: string;
  limitations: string[];
};

export type BaziChartResult = {
  isDemo: false;
  engineReady: true;
  algorithmVersion: string;
  ruleVersion: string;
  ruleSetVersion: string;
  note: string;
  dayMaster: string;
  dayMasterElement: WuXing;
  dayMasterYinYang: YinYang;
  hourUnknown: boolean;
  hourEstimated: boolean;
  shengxiao: string;
  solar: { year: number; month: number; day: number };
  lunar: { year: number; month: number; day: number; leapMonth: boolean };
  solarText: string;
  lunarText: string;
  birthDateTime: { year: number; month: number; day: number; hour: number; minute: number };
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
  dayunForward: boolean;
  startAgeYears: number;
  startAgeMonths: number;
  startAgeDays: number;
  startSolar: { year: number; month: number; day: number };
  lichunNote: string;
  analysis: BaziAnalysis;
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
  result: BaziChartResult | Record<string, unknown>;
};
