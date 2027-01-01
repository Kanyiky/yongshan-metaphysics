/**
 * 六爻独立类型。六爻数组一律自下而上：索引 0 为初爻，索引 5 为上爻。
 * 阴阳：1 阳、0 阴。铜钱合计：6 老阴、7 少阳、8 少阴、9 老阳。
 */

export type Yao = 0 | 1;
export type YaoSix = [Yao, Yao, Yao, Yao, Yao, Yao];
export type LineValue = 6 | 7 | 8 | 9;
export type CoinFace = 2 | 3;
export type WuXing = "金" | "木" | "水" | "火" | "土";
export type YinYang = "阴" | "阳";
export type RelativeName = "父母" | "兄弟" | "子孙" | "妻财" | "官鬼";
export type SpiritName = "青龙" | "朱雀" | "勾陈" | "螣蛇" | "白虎" | "玄武";
export type WangShuai = "旺" | "相" | "休" | "囚" | "死";
export type TrigramId = "qian" | "dui" | "li" | "zhen" | "xun" | "kan" | "gen" | "kun";
export type PalaceId = TrigramId;
export type PalaceRank = "本宫" | "一世" | "二世" | "三世" | "四世" | "五世" | "游魂" | "归魂";
export type CastMethod = "coins" | "manual";
export type TopicId =
  | "career"
  | "wealth"
  | "love"
  | "marriage"
  | "study"
  | "other"
  | "job"
  | "cooperation"
  | "travel"
  | "health"
  | "find";
export type GenderHint = "male" | "female" | "unspecified";
export type QuestionFocus =
  | "progress"
  | "choice"
  | "cooperation"
  | "timing"
  | "relationship"
  | "outcome"
  | "risk"
  | "preparation"
  | "general";

export type Trigram = {
  id: TrigramId;
  name: string;
  symbol: string;
  element: WuXing;
  direction: string;
  /** 自下而上三爻 */
  lines: [Yao, Yao, Yao];
  binary: string;
};

export type Hexagram = {
  kingWen: number;
  name: string;
  fullName: string;
  symbol: string;
  upper: Trigram;
  lower: Trigram;
  lines: YaoSix;
  judgment: string;
  judgmentSource: "local-zhouyi-judgment";
  lineTexts: null;
  lineTextsStatus: "unverified-missing";
};

export type CastLine = {
  position: 1 | 2 | 3 | 4 | 5 | 6;
  positionName: string;
  coins: [CoinFace, CoinFace, CoinFace] | null;
  value: LineValue;
  yinYang: YinYang;
  original: Yao;
  changed: Yao;
  moving: boolean;
  label: "老阴" | "少阳" | "少阴" | "老阳";
};

export type NajiaLine = {
  position: 1 | 2 | 3 | 4 | 5 | 6;
  stem: string;
  branch: string;
  element: WuXing;
  ganZhi: string;
};

export type ChartLine = {
  position: 1 | 2 | 3 | 4 | 5 | 6;
  positionName: string;
  yinYang: YinYang;
  original: Yao;
  changed: Yao;
  moving: boolean;
  value: LineValue;
  label: CastLine["label"];
  stem: string;
  branch: string;
  ganZhi: string;
  element: WuXing;
  relative: RelativeName;
  spirit: SpiritName;
  shi: boolean;
  ying: boolean;
  changedStem?: string;
  changedBranch?: string;
  changedGanZhi?: string;
  changedElement?: WuXing;
  changedRelative?: RelativeName;
  changedYinYang?: YinYang;
};

export type HiddenSpirit = {
  relative: RelativeName;
  position: 1 | 2 | 3 | 4 | 5 | 6;
  positionName: string;
  stem: string;
  branch: string;
  ganZhi: string;
  element: WuXing;
  flyingRelative: RelativeName;
  flyingBranch: string;
  flyingElement: WuXing;
  flyingGanZhi: string;
  relation: string;
};

export type PalaceInfo = {
  palace: PalaceId;
  palaceName: string;
  palaceElement: WuXing;
  rank: PalaceRank;
  shi: 1 | 2 | 3 | 4 | 5 | 6;
  ying: 1 | 2 | 3 | 4 | 5 | 6;
};

export type CivilDateTime = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

export type CalendarSnapshot = {
  solar: CivilDateTime;
  timeZone: string;
  lunarText: string;
  lunarYear: number;
  lunarMonth: number;
  lunarDay: number;
  lunarLeap: boolean;
  yearGanZhi: string;
  monthJie: string;
  monthBranch: string;
  monthGanZhi: string;
  dayGanZhi: string;
  dayStem: string;
  dayBranch: string;
  hourGanZhi: string;
  hourBranch: string;
  xun: string;
  voidBranches: [string, string];
  monthBreak: string;
  jieBoundaryNote: string;
  conventions: string[];
};

export type BranchRelation = {
  kind: "六冲" | "六合" | "三合" | "半合" | "三刑" | "自刑" | "六害";
  branches: string[];
  complete: boolean;
  note: string;
};

export type StrengthFactor = {
  source: string;
  effect: string;
  detail: string;
};

export type LineStrength = {
  position: 1 | 2 | 3 | 4 | 5 | 6;
  branch: string;
  element: WuXing;
  relative: RelativeName;
  wangShuai: WangShuai;
  factors: StrengthFactor[];
  monthState: string;
  dayState: string;
  void: boolean;
  monthBroken: boolean;
  moving: boolean;
  summary: string;
};

export type MovingAnalysis = {
  position: 1 | 2 | 3 | 4 | 5 | 6;
  positionName: string;
  originalBranch: string;
  changedBranch: string;
  originalRelative: RelativeName;
  changedRelative: RelativeName;
  tags: string[];
  notes: string[];
};

export type UsefulCandidate = {
  relative: RelativeName;
  positions: number[];
  hidden: boolean;
  reason: string;
  role: "主用神" | "兼看" | "候选";
};

export type UsefulSpiritResult = {
  topic: TopicId;
  primary: UsefulCandidate | null;
  candidates: UsefulCandidate[];
  assistants: UsefulCandidate[];
  unresolved: boolean;
  notes: string[];
};

export type RuleHit = {
  id: string;
  priority: "high" | "medium" | "assist";
  polarity: "favorable" | "unfavorable" | "mixed" | "neutral";
  text: string;
  evidence: string[];
};

export type QuestionAcceptance = {
  topicOnlyMode: boolean;
  question: string;
  focuses: QuestionFocus[];
  reason: "empty" | "topic-only" | "specific";
};

export type AnalysisResult = {
  shiYing: { shi: ChartLine; ying: ChartLine; relation: string };
  strengths: LineStrength[];
  moving: MovingAnalysis[];
  useful: UsefulSpiritResult;
  hidden: HiddenSpirit[];
  branchRelations: BranchRelation[];
  ruleHits: RuleHit[];
  conflicts: string[];
  trend: "较顺" | "偏顺" | "平稳" | "宜慎" | "偏滞";
  conventions: string[];
  limitations: string[];
};

export type ReportChapter = {
  id: "01" | "02" | "03" | "04" | "05";
  title: string;
  paragraphs: string[];
};

export type LiuyaoReport = {
  version: string;
  chapters: ReportChapter[];
  disclaimer: string;
  glossaryUsed: string[];
};

export type LiuyaoInput = {
  method: CastMethod;
  lines: LineValue[];
  coins?: Array<[CoinFace, CoinFace, CoinFace] | null>;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  timeZone: string;
  topic: TopicId;
  question: string;
  gender?: GenderHint;
};

export type LiuyaoReading = {
  algorithmVersion: string;
  reportVersion: string;
  input: LiuyaoInput;
  questionCheck: QuestionAcceptance;
  castLines: CastLine[];
  ben: Hexagram;
  bian: Hexagram;
  movingPositions: number[];
  palace: PalaceInfo;
  bianPalace: PalaceInfo;
  chart: ChartLine[];
  hidden: HiddenSpirit[];
  calendar: CalendarSnapshot;
  analysis: AnalysisResult;
  report: LiuyaoReport;
};

export type EngineResult =
  | { ok: true; reading: LiuyaoReading }
  | { ok: false; message: string };

export type SavedLiuyaoRecord = {
  id: string;
  savedAt: string;
  reading: LiuyaoReading;
};
