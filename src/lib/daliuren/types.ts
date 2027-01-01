/**
 * 大六壬第一版类型。固定口径：《六壬大全》《御定六壬直指》通行排课。
 */

export type WuXing = "木" | "火" | "土" | "金" | "水";
export type YinYang = "阳" | "阴";
export type Stem = "甲" | "乙" | "丙" | "丁" | "戊" | "己" | "庚" | "辛" | "壬" | "癸";
export type Branch = "子" | "丑" | "寅" | "卯" | "辰" | "巳" | "午" | "未" | "申" | "酉" | "戌" | "亥";
export type TopicId = "career" | "wealth" | "love" | "cooperation" | "travel" | "study" | "other";
export type Gender = "male" | "female" | "";
export type DayNight = "昼" | "夜";
export type TianJiangName =
  | "贵人"
  | "螣蛇"
  | "朱雀"
  | "六合"
  | "勾陈"
  | "青龙"
  | "天空"
  | "白虎"
  | "太常"
  | "玄武"
  | "太阴"
  | "天后";
export type LiuQin = "父母" | "兄弟" | "子孙" | "妻财" | "官鬼";
export type KeRelation = "下贼上" | "上克下" | "下生上" | "上生下" | "比和";
export type ZongMen =
  | "贼克"
  | "比用"
  | "涉害"
  | "遥克"
  | "昴星"
  | "别责"
  | "八专"
  | "伏吟"
  | "返吟";
export type MengZhongJi = "孟" | "仲" | "季";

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
  yearStem: Stem;
  yearBranch: Branch;
  monthStem: Stem;
  monthBranch: Branch;
  dayStem: Stem;
  dayBranch: Branch;
  hourStem: Stem;
  hourBranch: Branch;
};

export type YueJiangInfo = {
  branch: Branch;
  name: string;
  zhongqi: string;
  zhongqiMoment: JieqiMoment;
  nextZhongqi: JieqiMoment | null;
};

export type DaliurenCalendarSnapshot = {
  input: CivilDateTime;
  timeZone: string;
  shanghai: CivilDateTime & { second: number };
  utcMs: number;
  solarText: string;
  clockText: string;
  lunarText: string;
  pillars: FourPillars;
  occupyHour: Branch;
  dayNight: DayNight;
  yueJiang: YueJiangInfo;
  xunShou: string;
  xunKong: [Branch, Branch];
  dayChangedByZi: boolean;
  conventions: string[];
};

export type TianDiPan = {
  yueJiang: Branch;
  occupyHour: Branch;
  earthToHeaven: Record<Branch, Branch>;
  heavenToEarth: Record<Branch, Branch>;
  fuYin: boolean;
  fanYin: boolean;
};

export type SiKeItem = {
  index: 1 | 2 | 3 | 4;
  label: string;
  upper: Branch;
  lower: string;
  lowerKind: "stem" | "branch";
  earth: Branch;
  upperElement: WuXing;
  lowerElement: WuXing;
  upperYinYang: YinYang;
  lowerYinYang: YinYang;
  relation: KeRelation;
  relationText: string;
};

export type SiKeChart = {
  items: [SiKeItem, SiKeItem, SiKeItem, SiKeItem];
  uniqueCount: number;
  ganShang: Branch;
  zhiShang: Branch;
  ganYin: Branch;
  zhiYin: Branch;
  lodging: Branch;
};

export type SheHaiDetail = {
  upper: Branch;
  earth: Branch;
  depth: number;
  mengZhongJi: MengZhongJi;
  path: Branch[];
};

export type ChuanItem = {
  role: "初传" | "中传" | "末传";
  branch: Branch;
  earth: Branch;
  element: WuXing;
  yinYang: YinYang;
  liuQin: LiuQin;
  tianJiang: TianJiangName;
  xunKong: boolean;
  relations: string[];
};

export type SanChuanChart = {
  zongMen: ZongMen;
  keTi: string;
  reason: string;
  chu: Branch;
  zhong: Branch;
  mo: Branch;
  items: [ChuanItem, ChuanItem, ChuanItem];
  sheHai: SheHaiDetail[];
};

export type TianJiangPlacement = {
  heaven: Branch;
  earth: Branch;
  general: TianJiangName;
};

export type TianJiangChart = {
  dayNight: DayNight;
  guiRenBranch: Branch;
  guiRenEarth: Branch;
  direction: "顺" | "逆";
  placements: TianJiangPlacement[];
  heavenToGeneral: Record<Branch, TianJiangName>;
};

export type ShenShaHit = {
  name: string;
  branch: Branch;
  note: string;
};

export type KeTiHit = {
  name: string;
  note: string;
};

export type ShenShaChart = {
  keTi: KeTiHit[];
  items: ShenShaHit[];
  xunKong: [Branch, Branch];
  yiMa: Branch;
  taoHua: Branch;
};

export type TopicAnalysis = {
  topic: TopicId;
  topicLabel: string;
  coreFactors: string[];
  judgment: string;
  conclusion: string;
};

export type QuestionAcceptance = {
  topicOnlyMode: boolean;
  question: string;
  reason: "empty" | "topic-only" | "specific";
};

export type DaliurenInput = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  timeZone: string;
  customTime: boolean;
  topic: TopicId;
  question: string;
  gender: Gender;
  natalYear: string;
  natalNote: string;
};

export type DaliurenChart = {
  ok: true;
  input: DaliurenInput;
  calendar: DaliurenCalendarSnapshot;
  tiandipan: TianDiPan;
  sike: SiKeChart;
  sanchuan: SanChuanChart;
  tianjiang: TianJiangChart;
  shensha: ShenShaChart;
  analysis: TopicAnalysis;
  questionCheck: QuestionAcceptance;
};

export type DaliurenCastResult =
  | DaliurenChart
  | { ok: false; message: string; field?: string };

export type ReportSection = {
  id: "01" | "02" | "03" | "04" | "05" | "06" | "07";
  title: string;
  paragraphs: string[];
};

export type DaliurenReport = {
  headline: string;
  headlineNote: string;
  sections: ReportSection[];
};

export type SavedDaliurenRecord = {
  id: string;
  savedAt: string;
  chart: DaliurenChart;
  report: DaliurenReport;
};

export type ManualKeInput = {
  dayStem: Stem;
  dayBranch: Branch;
  yueJiang: Branch;
  occupyHour: Branch;
  dayNight?: DayNight;
};
