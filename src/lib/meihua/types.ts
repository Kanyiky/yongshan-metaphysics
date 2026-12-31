/**
 * 梅花易数独立类型。阴阳爻一律用 1（阳）/ 0（阴），数组自下而上保存。
 */

export type Yao = 0 | 1;
export type YaoTriple = [Yao, Yao, Yao];
export type YaoSix = [Yao, Yao, Yao, Yao, Yao, Yao];

export type WuXing = "金" | "木" | "水" | "火" | "土";
export type SeasonName = "春" | "夏" | "秋" | "冬" | "四季末";
export type WangShuai = "旺" | "相" | "休" | "囚" | "死";
export type TrigramId = "qian" | "dui" | "li" | "zhen" | "xun" | "kan" | "gen" | "kun";
export type CastMethod = "time" | "number";
export type TopicId =
  | "career"
  | "wealth"
  | "love"
  | "marriage"
  | "study"
  | "cooperation"
  | "travel"
  | "job"
  | "business"
  | "other";

export type TiYongRelation =
  | "用生体"
  | "体生用"
  | "体克用"
  | "用克体"
  | "体用比和";

export type Trigram = {
  id: TrigramId;
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  name: string;
  symbol: string;
  element: WuXing;
  /** 自下而上：初爻、二爻、三爻 */
  lines: YaoTriple;
  image: string;
};

export type Hexagram = {
  kingWen: number;
  name: string;
  fullName: string;
  upper: Trigram;
  lower: Trigram;
  /** 自下而上六爻：初爻到上爻 */
  lines: YaoSix;
  judgment: string;
};

export type TimeCastInput = {
  method: "time";
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  timeZone: string;
  topic: TopicId;
  question: string;
};

export type NumberCastInput = {
  method: "number";
  n1: string;
  n2: string;
  n3: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  timeZone: string;
  topic: TopicId;
  question: string;
};

export type CastInput = TimeCastInput | NumberCastInput;

export type TimeCastDetail = {
  method: "time";
  timeZone: string;
  solar: { year: number; month: number; day: number; hour: number; minute: number };
  ziHourCrossed: boolean;
  lunarYear: number;
  lunarMonth: number;
  lunarDay: number;
  lunarLeap: boolean;
  lunarText: string;
  yearZhi: string;
  yearZhiNumber: number;
  hourZhi: string;
  hourZhiNumber: number;
  upperSum: number;
  lowerSum: number;
  movingSum: number;
  upperNumber: number;
  lowerNumber: number;
  movingLine: number;
};

export type NumberCastDetail = {
  method: "number";
  raw: { n1: string; n2: string; n3: string };
  upperNumber: number;
  lowerNumber: number;
  movingLine: number;
  seasonSolar: { year: number; month: number; day: number; hour: number; minute: number };
  timeZone: string;
  lunarYear: number;
  lunarMonth: number;
  lunarDay: number;
  lunarLeap: boolean;
  lunarText: string;
};

export type CastDetail = TimeCastDetail | NumberCastDetail;

export type TiYongSnapshot = {
  movingLine: number;
  movingLineName: string;
  movingIn: "upper" | "lower";
  ti: Trigram;
  yong: Trigram;
  tiPosition: "upper" | "lower";
  yongPosition: "upper" | "lower";
  relation: TiYongRelation;
  ruleNote: string;
};

export type ElementStrength = {
  element: WuXing;
  season: SeasonName;
  state: WangShuai;
  score: number;
};

export type HexagramChange = {
  huLower: Trigram;
  huUpper: Trigram;
  hu: Hexagram;
  bian: Hexagram;
  bianLines: YaoSix;
};

export type RelationShift = {
  from: string;
  to: string;
  kind: "连续生助" | "由生转克" | "由克转生" | "关系延续" | "关系改向" | "比和延续";
};

export type AnalysisResult = {
  tiYong: TiYongSnapshot;
  tiStrength: ElementStrength;
  yongStrength: ElementStrength;
  huTiSide: Trigram;
  huYongSide: Trigram;
  bianTiSide: Trigram;
  bianYongSide: Trigram;
  huRelationToTi: string;
  huRelationToYong: string;
  bianRelationToTi: string;
  bianRelationToYong: string;
  shifts: RelationShift[];
  trend: "较顺" | "偏顺" | "平稳" | "宜慎" | "阻力偏大";
  trendScore: number;
  uncertainty: string[];
  matchedRuleIds: string[];
};

export type ReportChapter = {
  id: "01" | "02" | "03" | "04" | "05" | "06";
  title: string;
  paragraphs: string[];
};

export type MeihuaReport = {
  chapters: ReportChapter[];
  disclaimer: string;
};

export type MeihuaReading = {
  algorithmVersion: string;
  reportVersion: string;
  input: CastInput;
  cast: CastDetail;
  upper: Trigram;
  lower: Trigram;
  movingLine: number;
  ben: Hexagram;
  hu: Hexagram;
  bian: Hexagram;
  change: HexagramChange;
  analysis: AnalysisResult;
  report: MeihuaReport;
};

export type SavedMeihuaRecord = {
  id: string;
  savedAt: string;
  reading: MeihuaReading;
};

export type EngineError = {
  ok: false;
  message: string;
};

export type EngineSuccess = {
  ok: true;
  reading: MeihuaReading;
};

export type EngineResult = EngineSuccess | EngineError;
