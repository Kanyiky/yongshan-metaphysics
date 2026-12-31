import type { AnalysisResult, CastDetail, Hexagram, HexagramChange, TiYongSnapshot, TopicId, Trigram } from "../types";

export type RuleDomain =
  | "tiyong"
  | "ben"
  | "hu"
  | "bian"
  | "season"
  | "element"
  | "moving"
  | "change"
  | "topic";

export type RuleContext = {
  topic: TopicId;
  question: string;
  cast: CastDetail;
  upper: Trigram;
  lower: Trigram;
  ben: Hexagram;
  hu: Hexagram;
  bian: Hexagram;
  change: HexagramChange;
  tiYong: TiYongSnapshot;
  analysis: Omit<AnalysisResult, "matchedRuleIds" | "trend" | "trendScore" | "uncertainty"> & {
    trend?: AnalysisResult["trend"];
    trendScore?: number;
  };
};

export type MeihuaRule = {
  id: string;
  domain: RuleDomain;
  match: (ctx: RuleContext) => boolean;
  interpret: (ctx: RuleContext) => string;
};
