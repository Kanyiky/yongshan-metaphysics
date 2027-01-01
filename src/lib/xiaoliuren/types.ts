/**
 * 小六壬独立类型。六宫固定顺序：大安、留连、速喜、赤口、小吉、空亡。
 */

export type PalaceIndex = 0 | 1 | 2 | 3 | 4 | 5;
export type PalaceName = "大安" | "留连" | "速喜" | "赤口" | "小吉" | "空亡";
export type WuXing = "金" | "木" | "水" | "火" | "土";
export type FolkSpirit = "青龙" | "腾蛇" | "朱雀" | "白虎" | "六合" | "玄武";
export type CastMethod = "time" | "number";
export type CalendarKind = "solar" | "lunar";
export type TopicId =
  | "career"
  | "wealth"
  | "love"
  | "marriage"
  | "study"
  | "cooperation"
  | "travel"
  | "find"
  | "other";

export type ShichenId =
  | "zi"
  | "chou"
  | "yin"
  | "mao"
  | "chen"
  | "si"
  | "wu"
  | "wei"
  | "shen"
  | "you"
  | "xu"
  | "hai";

export type PalaceRule = {
  index: PalaceIndex;
  order: 1 | 2 | 3 | 4 | 5 | 6;
  name: PalaceName;
  element: WuXing;
  elementNote: string;
  spirit: FolkSpirit;
  spiritNote: string;
  imagery: string;
  favorable: string;
  unfavorable: string;
  suitableFocus: string;
  unsuitableConclusion: string;
};

export type TopicPalaceRule = {
  topic: TopicId;
  palaceIndex: PalaceIndex;
  interpretation: string;
  advice: string;
};

export type ShichenInfo = {
  id: ShichenId;
  name: string;
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
  range: string;
};

export type CivilDateTime = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

export type LunarCastDate = {
  year: number;
  month: number;
  day: number;
  leapMonth: boolean;
};

export type SolarCastDate = {
  year: number;
  month: number;
  day: number;
};

export type TimeCastInput = {
  method: "time";
  calendar: CalendarKind;
  year: number;
  month: number;
  day: number;
  leapMonth?: boolean;
  hour?: number;
  minute?: number;
  shichen?: ShichenId | "";
  timeZone?: string;
  topic: TopicId;
  question: string;
};

export type NumberCastInput = {
  method: "number";
  n1: string | number;
  n2: string | number;
  n3: string | number;
  topic: TopicId;
  question: string;
};

export type CastInput = TimeCastInput | NumberCastInput;

export type PalaceStop = {
  step: 1 | 2 | 3;
  role: string;
  countValue: number;
  index: PalaceIndex;
  name: PalaceName;
  palace: PalaceRule;
};

export type TimeCastDetail = {
  method: "time";
  calendar: CalendarKind;
  solar: SolarCastDate;
  lunar: LunarCastDate;
  solarText: string;
  lunarText: string;
  clockText: string;
  shichen: ShichenInfo;
  ziHour: boolean;
  leapMonthUsed: boolean;
  timeZone: string;
  conventionNotes: string[];
};

export type NumberCastDetail = {
  method: "number";
  numbers: [number, number, number];
  conventionNotes: string[];
};

export type CastDetail = TimeCastDetail | NumberCastDetail;

export type QuestionAcceptance = {
  topicOnlyMode: boolean;
  question: string;
  reason: "empty" | "topic-only" | "specific";
};

export type XiaoliurenChart = {
  ok: true;
  algorithmVersion: string;
  ruleVersion: string;
  method: CastMethod;
  topic: TopicId;
  topicLabel: string;
  questionCheck: QuestionAcceptance;
  cast: CastDetail;
  steps: [PalaceStop, PalaceStop, PalaceStop];
  finalPalace: PalaceRule;
  processSummary: string;
};

export type XiaoliurenFailure = {
  ok: false;
  message: string;
  field?: string;
};

export type XiaoliurenCalcResult = XiaoliurenChart | XiaoliurenFailure;

export type ReportSection = {
  id: "01" | "02" | "03" | "04" | "05";
  title: string;
  paragraphs: string[];
};

export type XiaoliurenReport = {
  headline: string;
  headlineNote: string;
  method: CastMethod;
  finalPalaceName: PalaceName;
  sections: ReportSection[];
  plainText: string;
};

export type SavedXiaoliurenRecord = {
  id: string;
  savedAt: string;
  chart: XiaoliurenChart;
  report: XiaoliurenReport;
};
