/**
 * 纳音论命独立类型。四柱干支只承接八字历法引擎的排盘结果。
 */

import type { BaziLocation, CalendarType, Gender } from "../bazi/types";

export type NayinGender = Gender;
export type NayinCalendar = CalendarType;
export type NayinLocation = BaziLocation;
export type NayinElementName = "金" | "木" | "水" | "火" | "土";
export type NayinElementKey = "metal" | "wood" | "water" | "fire" | "earth";
export type NayinPillarKey = "year" | "month" | "day" | "hour";
export type NayinRelationKind = "相生" | "相克" | "比和";
export type NayinShichen =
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

export type NayinInput = {
  name?: string;
  gender: NayinGender | "";
  calendar: NayinCalendar;
  year: number | "";
  month: number | "";
  day: number | "";
  leapMonth: boolean;
  shichen: NayinShichen | "";
  hourUnknown: boolean;
  location?: NayinLocation | null;
};

export type NayinTableEntry = {
  index: number;
  stem: string;
  branch: string;
  ganzhi: string;
  nayinName: string;
  nayinElement: NayinElementName;
  nayinElementKey: NayinElementKey;
};

export type NayinImageryRule = {
  name: string;
  element: NayinElementName;
  traditionalImagery: string;
  imagerySource: string;
  plainExplanation: string;
};

export type NayinPillar = {
  key: NayinPillarKey;
  label: string;
  stem: string;
  branch: string;
  ganzhi: string;
  nayinName: string;
  nayinElement: NayinElementName;
  nayinElementKey: NayinElementKey;
  stemElement: NayinElementName;
  branchElement: NayinElementName;
  ordinaryWuXingNote: string;
};

export type NayinSolarDate = { year: number; month: number; day: number };
export type NayinLunarDate = {
  year: number;
  month: number;
  day: number;
  leapMonth: boolean;
};

export type NayinPairRelation = {
  id: string;
  leftKey: NayinPillarKey;
  rightKey: NayinPillarKey;
  leftLabel: string;
  rightLabel: string;
  leftNayinName: string;
  rightNayinName: string;
  leftElement: NayinElementName;
  rightElement: NayinElementName;
  kind: NayinRelationKind;
  direction: string;
  summary: string;
};

export type NayinDayLink = {
  otherKey: NayinPillarKey;
  otherLabel: string;
  dayNayinName: string;
  otherNayinName: string;
  dayElement: NayinElementName;
  otherElement: NayinElementName;
  kind: NayinRelationKind;
  direction: string;
  summary: string;
};

export type NayinElementCount = {
  element: NayinElementName;
  elementKey: NayinElementKey;
  count: number;
  pillars: string[];
};

export type NayinDistribution = {
  pillarCount: number;
  counts: NayinElementCount[];
  present: NayinElementName[];
  missing: NayinElementName[];
  feature: string;
};

export type NayinChart = {
  ok: true;
  algorithmVersion: string;
  ruleVersion: string;
  input: NayinInput;
  gender: NayinGender;
  genderLabel: string;
  solar: NayinSolarDate;
  lunar: NayinLunarDate;
  solarText: string;
  lunarText: string;
  shichenText: string;
  locationText: string;
  calendarNote: string;
  hourUnknown: boolean;
  hourUnknownNotice: string;
  yearPillar: NayinPillar;
  monthPillar: NayinPillar;
  dayPillar: NayinPillar;
  hourPillar: NayinPillar | null;
  yearNayin: NayinTableEntry;
  monthNayin: NayinTableEntry;
  dayNayin: NayinTableEntry;
  hourNayin: NayinTableEntry | null;
  pillars: NayinPillar[];
  distribution: NayinDistribution;
  pairRelations: NayinPairRelation[];
  dayLinks: NayinDayLink[];
};

export type NayinFailure = {
  ok: false;
  message: string;
  field?: string;
};

export type NayinCalcResult = NayinChart | NayinFailure;

export type NayinReportSection = {
  id: "01" | "02" | "03" | "04" | "05" | "06";
  title: string;
  paragraphs: string[];
  facts?: Array<{ label: string; value: string }>;
};

export type NayinReport = {
  headlineDayNayin: string;
  headlinePillars: string;
  headlineNote: string;
  hourUnknown: boolean;
  sections: NayinReportSection[];
  plainText: string;
};

export type SavedNayinRecord = {
  id: string;
  savedAt: string;
  input: NayinInput;
  chart: NayinChart;
  report: NayinReport;
};
