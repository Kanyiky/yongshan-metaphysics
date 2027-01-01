/**
 * 奇门遁甲第一版类型。固定口径：时家转盘 + 拆补法。
 */

export type PalaceId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type OuterPalaceId = 1 | 2 | 3 | 4 | 6 | 7 | 8 | 9;
export type DunType = "yang" | "yin";
export type YuanType = "upper" | "middle" | "lower";
export type WuXing = "木" | "火" | "土" | "金" | "水";
export type TopicId = "career" | "wealth" | "love" | "cooperation" | "travel" | "study" | "other";
export type CareerSubtype = "job" | "promotion" | "jump" | "startup" | "business";
export type TravelDirection = "东" | "东南" | "南" | "西南" | "西" | "西北" | "北" | "东北";

export type CivilDateTime = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

export type JieqiMoment = {
  name: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  utcMs: number;
  shanghaiText: string;
};

export type FourPillars = {
  year: string;
  month: string;
  day: string;
  hour: string;
  yearStem: string;
  yearBranch: string;
  monthStem: string;
  monthBranch: string;
  dayStem: string;
  dayBranch: string;
  hourStem: string;
  hourBranch: string;
};

export type QimenCalendarSnapshot = {
  input: CivilDateTime;
  timeZone: string;
  shanghai: CivilDateTime & { second: number };
  utcMs: number;
  solarText: string;
  clockText: string;
  lunarText: string;
  pillars: FourPillars;
  jieqi: JieqiMoment;
  nextJieqi: JieqiMoment | null;
  dongzhi: JieqiMoment;
  xiazhi: JieqiMoment;
  dun: DunType;
  xunShou: string;
  xunYi: string;
  xunKong: [string, string];
  yiMa: string;
  yiMaPalace: OuterPalaceId;
  dayChangedByZi: boolean;
  conventions: string[];
};

export type ChaibuResult = {
  ok: true;
  jieqiName: string;
  jieqiShanghaiText: string;
  jieqiUtcMs: number;
  dayGanZhi: string;
  fuTouGanZhi: string;
  fuTouBranch: string;
  yuan: YuanType;
  yuanLabel: string;
  dun: DunType;
  dunLabel: string;
  ju: number;
  juLabel: string;
};

export type ChaibuFailure = {
  ok: false;
  message: string;
};

export type PalaceConfig = {
  id: PalaceId;
  name: string;
  gua: string;
  direction: string;
  element: WuXing;
  star: string;
  door: string | null;
  branches: string[];
};

export type EarthPlate = Record<PalaceId, string>;

export type PalaceBoard = {
  id: PalaceId;
  name: string;
  gua: string;
  direction: string;
  element: WuXing;
  earthStem: string;
  heavenStem: string | null;
  hostedStem: string | null;
  star: string | null;
  hostedStar: string | null;
  door: string | null;
  god: string | null;
  isCenterHost: boolean;
  kongWang: boolean;
  yiMa: boolean;
  patternMarks: string[];
};

export type ZhiFuZhiShi = {
  xunShou: string;
  xunYi: string;
  xunPalace: PalaceId;
  xunPalaceHosted: OuterPalaceId;
  zhiFuStar: string;
  zhiFuPalace: OuterPalaceId;
  zhiShiDoor: string;
  zhiShiPalace: OuterPalaceId;
  hourStemPalace: PalaceId;
  hourStemPalaceHosted: OuterPalaceId;
  zhiShiSteps: number;
};

export type QimenBoard = {
  earth: EarthPlate;
  palaces: Record<PalaceId, PalaceBoard>;
  zhi: ZhiFuZhiShi;
  starFuYin: boolean;
  doorFuYin: boolean;
  starFanYin: boolean;
  doorFanYin: boolean;
};

export type PatternHit = {
  id: string;
  name: string;
  palace: PalaceId | null;
  detail: string;
  polarity: "auspicious" | "inauspicious" | "neutral";
};

export type QuestionAcceptance = {
  topicOnlyMode: boolean;
  question: string;
  reason: "empty" | "topic-only" | "specific";
};

export type QimenInput = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  timeZone: string;
  customTime: boolean;
  topic: TopicId;
  careerSubtype?: CareerSubtype | "";
  travelDirection?: TravelDirection | "";
  question: string;
};

export type PalaceFocus = {
  palace: PalaceId;
  role: string;
  summary: string;
};

export type TopicAnalysis = {
  topic: TopicId;
  topicLabel: string;
  subtypeLabel: string;
  focuses: PalaceFocus[];
  coreJudgement: string;
  obstacleNotes: string[];
  advice: string[];
  imageryNote: string;
};

export type QimenChart = {
  ok: true;
  input: QimenInput;
  calendar: QimenCalendarSnapshot;
  chaibu: ChaibuResult;
  board: QimenBoard;
  patterns: PatternHit[];
  analysis: TopicAnalysis;
  questionCheck: QuestionAcceptance & { ok: true };
};

export type QimenFailure = {
  ok: false;
  message: string;
  field?: string;
};

export type QimenCastResult = QimenChart | QimenFailure;

export type ReportSection = {
  id: "01" | "02" | "03" | "04" | "05" | "06";
  title: string;
  paragraphs: string[];
};

export type QimenReport = {
  headline: string;
  headlineNote: string;
  juLabel: string;
  sections: ReportSection[];
  plainText: string;
};

export type SavedQimenRecord = {
  id: string;
  savedAt: string;
  chart: QimenChart;
  report: QimenReport;
};
