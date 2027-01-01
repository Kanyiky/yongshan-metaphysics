/**
 * 紫微斗数独立类型。历法日期承接本地农历库，五行局只查六十甲子纳音表。
 */

import type { BaziLocation, CalendarType, Gender } from "../bazi/types";

export type ZiweiGender = Gender;
export type ZiweiCalendar = CalendarType;
export type ZiweiLocation = BaziLocation;
export type ZiweiShichen =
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

export type ZiweiElement = "水" | "木" | "金" | "土" | "火";
export type ZiweiJuName = "水二局" | "木三局" | "金四局" | "土五局" | "火六局";
export type ZiweiJuNumber = 2 | 3 | 4 | 5 | 6;
export type ZiweiSihuaKind = "禄" | "权" | "科" | "忌";
export type ZiweiStarKind = "major" | "lucky" | "sha" | "lu";
export type ZiweiYinYang = "阳" | "阴";
export type ZiweiDirection = "顺行" | "逆行";

export type ZiweiPalaceName =
  | "命宫"
  | "兄弟"
  | "夫妻"
  | "子女"
  | "财帛"
  | "疾厄"
  | "迁移"
  | "交友"
  | "官禄"
  | "田宅"
  | "福德"
  | "父母";

export type ZiweiInput = {
  name?: string;
  gender: ZiweiGender | "";
  calendar: ZiweiCalendar;
  year: number | "";
  month: number | "";
  day: number | "";
  leapMonth: boolean;
  shichen: ZiweiShichen | "";
  hourUnknown: boolean;
  location?: ZiweiLocation | null;
  currentYear?: number;
};

export type ZiweiSolarDate = { year: number; month: number; day: number };
export type ZiweiLunarDate = {
  year: number;
  month: number;
  day: number;
  leapMonth: boolean;
};

export type ZiweiStar = {
  name: string;
  kind: ZiweiStarKind;
  branchIndex: number;
  sihua: ZiweiSihuaKind | null;
};

export type ZiweiPalace = {
  index: number;
  name: ZiweiPalaceName;
  stem: string;
  branch: string;
  ganzhi: string;
  branchIndex: number;
  isMing: boolean;
  isShen: boolean;
  majorStars: ZiweiStar[];
  luckyStars: ZiweiStar[];
  shaStars: ZiweiStar[];
  otherStars: ZiweiStar[];
  borrowed: boolean;
  borrowedFrom: ZiweiPalaceName | null;
  borrowedStars: string[];
  sanfang: {
    self: number;
    opposite: number;
    triadA: number;
    triadB: number;
  };
};

export type ZiweiSihuaItem = {
  kind: ZiweiSihuaKind;
  star: string;
  branchIndex: number;
  palaceName: ZiweiPalaceName;
};

export type ZiweiSihuaSet = {
  stem: string;
  lu: ZiweiSihuaItem;
  quan: ZiweiSihuaItem;
  ke: ZiweiSihuaItem;
  ji: ZiweiSihuaItem;
  items: ZiweiSihuaItem[];
};

export type ZiweiDaxianPeriod = {
  index: number;
  startAge: number;
  endAge: number;
  palaceName: ZiweiPalaceName;
  branchIndex: number;
  branch: string;
  stem: string;
  ganzhi: string;
  direction: ZiweiDirection;
};

export type ZiweiLiunianPalace = {
  name: ZiweiPalaceName;
  natalPalaceName: ZiweiPalaceName;
  branchIndex: number;
  branch: string;
};

export type ZiweiLiunianYear = {
  year: number;
  yearGanzhi: string;
  yearStem: string;
  yearBranch: string;
  yearBranchIndex: number;
  xuAge: number;
  mingBranchIndex: number;
  mingNatalPalace: ZiweiPalaceName;
  palaces: ZiweiLiunianPalace[];
  sihua: ZiweiSihuaSet;
  daxian: ZiweiDaxianPeriod;
  overlayNotes: string[];
  summary: string;
};

export type ZiweiChart = {
  ok: true;
  hourUnknown: false;
  algorithmVersion: string;
  ruleVersion: string;
  input: ZiweiInput;
  name: string;
  gender: ZiweiGender;
  genderLabel: string;
  solar: ZiweiSolarDate;
  lunar: ZiweiLunarDate;
  solarText: string;
  lunarText: string;
  shichen: ZiweiShichen;
  shichenIndex: number;
  shichenText: string;
  locationText: string;
  yearStem: string;
  yearBranch: string;
  yearGanzhi: string;
  yearYinYang: ZiweiYinYang;
  leapMonthNote: string;
  yearBoundaryNote: string;
  sihuaSchoolNote: string;
  monthBranchIndex: number;
  mingIndex: number;
  shenIndex: number;
  mingPalace: ZiweiPalace;
  shenPalace: ZiweiPalace;
  palaces: ZiweiPalace[];
  palacesByBranch: ZiweiPalace[];
  juElement: ZiweiElement;
  juName: ZiweiJuName;
  juNumber: ZiweiJuNumber;
  mingNayinName: string;
  mingNayinGanzhi: string;
  ziweiIndex: number;
  tianfuIndex: number;
  mingZhu: string;
  shenZhu: string;
  stars: ZiweiStar[];
  natalSihua: ZiweiSihuaSet;
  daxianDirection: ZiweiDirection;
  daxian: ZiweiDaxianPeriod[];
  liunian: ZiweiLiunianYear[];
  currentYear: number;
};

export type ZiweiHourUnknownResult = {
  ok: true;
  hourUnknown: true;
  hourUnknownNotice: string;
  algorithmVersion: string;
  ruleVersion: string;
  input: ZiweiInput;
  name: string;
  gender: ZiweiGender;
  genderLabel: string;
  solar: ZiweiSolarDate;
  lunar: ZiweiLunarDate;
  solarText: string;
  lunarText: string;
  shichenText: string;
  locationText: string;
  yearStem: string;
  yearBranch: string;
  yearGanzhi: string;
  leapMonthNote: string;
  yearBoundaryNote: string;
};

export type ZiweiFailure = {
  ok: false;
  message: string;
  field?: string;
};

export type ZiweiCalcResult = ZiweiChart | ZiweiHourUnknownResult | ZiweiFailure;

export type ZiweiReportSection = {
  id: "01" | "02" | "03" | "04" | "05" | "06" | "07";
  title: string;
  paragraphs: string[];
  facts?: Array<{ label: string; value: string }>;
};

export type ZiweiReport = {
  headline: string;
  headlineNote: string;
  hourUnknown: boolean;
  sections: ZiweiReportSection[];
  plainText: string;
};

export type SavedZiweiRecord = {
  id: string;
  savedAt: string;
  input: ZiweiInput;
  chart: ZiweiChart;
  report: ZiweiReport;
};

export type ZiweiStarImagery = {
  name: string;
  kind: ZiweiStarKind;
  traditionalImagery: string;
  plainExplanation: string;
};
