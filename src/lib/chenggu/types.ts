/**
 * 称骨算命独立类型。骨重一律用整数「钱」保存，一两等于十钱。
 */

export type ChengguGender = "male" | "female";
export type ChengguCalendar = "solar" | "lunar";
export type ChengguShichen =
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

export type ChengguInput = {
  name?: string;
  gender: ChengguGender | "";
  calendar: ChengguCalendar;
  year: number | "";
  month: number | "";
  day: number | "";
  leapMonth: boolean;
  shichen: ChengguShichen | "";
  hourUnknown: boolean;
};

export type ChengguWeightEntry = {
  key: string;
  label: string;
  qian: number;
  source: string;
  versionNote: string;
  scope: string;
};

export type ChengguYearWeight = ChengguWeightEntry & {
  ganzhi: string;
  cycleNote: string;
};

export type ChengguPoem = {
  weightQian: number;
  weightLabel: string;
  originalText: string;
  source: string;
  plainExplanation: string;
  traditionalMeaning: string;
  modernReference: string;
  scope: string;
};

export type ChengguSolarDate = { year: number; month: number; day: number };
export type ChengguLunarDate = {
  year: number;
  month: number;
  day: number;
  leapMonth: boolean;
};

export type ChengguWeightPart = {
  key: string;
  label: string;
  qian: number;
  weightLabel: string;
  source: string;
};

export type ChengguHourRangeItem = {
  shichen: ChengguShichen;
  label: string;
  hourQian: number;
  totalQian: number;
  totalLabel: string;
};

export type ChengguChart = {
  ok: true;
  algorithmVersion: string;
  ruleVersion: string;
  input: ChengguInput;
  gender: ChengguGender;
  genderLabel: string;
  solar: ChengguSolarDate;
  lunar: ChengguLunarDate;
  lunarText: string;
  solarText: string;
  yearGanzhi: string;
  yearGanzhiSource: string;
  leapMonthNote: string;
  calendarNote: string;
  yearWeight: ChengguWeightPart;
  monthWeight: ChengguWeightPart;
  dayWeight: ChengguWeightPart;
  hourUnknown: boolean;
  hourWeight: ChengguWeightPart | null;
  baseQian: number;
  baseLabel: string;
  totalQian: number | null;
  totalLabel: string | null;
  hourRange: {
    minQian: number;
    maxQian: number;
    minLabel: string;
    maxLabel: string;
    items: ChengguHourRangeItem[];
  } | null;
  poem: ChengguPoem | null;
  hourUnknownNotice: string;
};

export type ChengguFailure = {
  ok: false;
  message: string;
  field?: string;
};

export type ChengguCalcResult = ChengguChart | ChengguFailure;

export type ChengguReportSection = {
  id: "01" | "02" | "03" | "04" | "05";
  title: string;
  paragraphs: string[];
  facts?: Array<{ label: string; value: string }>;
};

export type ChengguReport = {
  headlineWeight: string;
  headlinePoem: string;
  headlineMeaning: string;
  hourUnknown: boolean;
  sections: ChengguReportSection[];
  plainText: string;
};

export type SavedChengguRecord = {
  id: string;
  savedAt: string;
  input: ChengguInput;
  chart: ChengguChart;
  report: ChengguReport;
};
