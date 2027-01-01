/**
 * 大六壬固定数据表。口径锁定《六壬大全》《御定六壬直指》通行排课，不混用其他传承。
 */
import type {
  Branch,
  DayNight,
  MengZhongJi,
  Stem,
  TianJiangName,
  WuXing,
  YinYang
} from "../types";

export const STEMS: Stem[] = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
export const BRANCHES: Branch[] = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];

export const STEM_ELEMENT: Record<Stem, WuXing> = {
  甲: "木",
  乙: "木",
  丙: "火",
  丁: "火",
  戊: "土",
  己: "土",
  庚: "金",
  辛: "金",
  壬: "水",
  癸: "水"
};

export const BRANCH_ELEMENT: Record<Branch, WuXing> = {
  子: "水",
  丑: "土",
  寅: "木",
  卯: "木",
  辰: "土",
  巳: "火",
  午: "火",
  未: "土",
  申: "金",
  酉: "金",
  戌: "土",
  亥: "水"
};

export const STEM_YINYANG: Record<Stem, YinYang> = {
  甲: "阳",
  乙: "阴",
  丙: "阳",
  丁: "阴",
  戊: "阳",
  己: "阴",
  庚: "阳",
  辛: "阴",
  壬: "阳",
  癸: "阴"
};

export const BRANCH_YINYANG: Record<Branch, YinYang> = {
  子: "阳",
  丑: "阴",
  寅: "阳",
  卯: "阴",
  辰: "阳",
  巳: "阴",
  午: "阳",
  未: "阴",
  申: "阳",
  酉: "阴",
  戌: "阳",
  亥: "阴"
};

/** 十天干寄宫：甲寅、乙辰、丙巳、丁未、戊巳、己未、庚申、辛戌、壬亥、癸丑 */
export const STEM_LODGING: Record<Stem, Branch> = {
  甲: "寅",
  乙: "辰",
  丙: "巳",
  丁: "未",
  戊: "巳",
  己: "未",
  庚: "申",
  辛: "戌",
  壬: "亥",
  癸: "丑"
};

/** 地盘各宫所寄天干，供涉害归家计克。子午卯酉无寄干。 */
export const BRANCH_HOSTED_STEMS: Record<Branch, Stem[]> = {
  子: [],
  丑: ["癸"],
  寅: ["甲"],
  卯: [],
  辰: ["乙"],
  巳: ["丙", "戊"],
  午: [],
  未: ["丁", "己"],
  申: ["庚"],
  酉: [],
  戌: ["辛"],
  亥: ["壬"]
};

export const YUE_JIANG_NAMES: Record<Branch, string> = {
  子: "神后",
  丑: "大吉",
  寅: "功曹",
  卯: "太冲",
  辰: "天罡",
  巳: "太乙",
  午: "胜光",
  未: "小吉",
  申: "传送",
  酉: "从魁",
  戌: "河魁",
  亥: "登明"
};

/** 十二中气 → 月将。交节时刻切换，绝不拿农历月份当月将。 */
export const ZHONGQI_TO_YUEJIANG: Record<string, Branch> = {
  雨水: "亥",
  春分: "戌",
  谷雨: "酉",
  小满: "申",
  夏至: "未",
  大暑: "午",
  处暑: "巳",
  秋分: "辰",
  霜降: "卯",
  小雪: "寅",
  冬至: "丑",
  大寒: "子"
};

export const ZHONGQI_NAMES = [
  "雨水",
  "春分",
  "谷雨",
  "小满",
  "夏至",
  "大暑",
  "处暑",
  "秋分",
  "霜降",
  "小雪",
  "冬至",
  "大寒"
] as const;

export const JIEQI_NAMES = [
  "立春",
  "雨水",
  "惊蛰",
  "春分",
  "清明",
  "谷雨",
  "立夏",
  "小满",
  "芒种",
  "夏至",
  "小暑",
  "大暑",
  "立秋",
  "处暑",
  "白露",
  "秋分",
  "寒露",
  "霜降",
  "立冬",
  "小雪",
  "大雪",
  "冬至",
  "小寒",
  "大寒"
] as const;

export const TIAN_JIANG_ORDER: TianJiangName[] = [
  "贵人",
  "螣蛇",
  "朱雀",
  "六合",
  "勾陈",
  "青龙",
  "天空",
  "白虎",
  "太常",
  "玄武",
  "太阴",
  "天后"
];

/**
 * 《六壬大全》通行昼夜贵人诀：
 * 甲戊庚牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸蛇兔藏，六辛逢马虎。
 * 前支昼贵，后支夜贵。
 */
export const GUIREN_TABLE: Record<Stem, { day: Branch; night: Branch }> = {
  甲: { day: "丑", night: "未" },
  戊: { day: "丑", night: "未" },
  庚: { day: "丑", night: "未" },
  乙: { day: "子", night: "申" },
  己: { day: "子", night: "申" },
  丙: { day: "亥", night: "酉" },
  丁: { day: "亥", night: "酉" },
  壬: { day: "巳", night: "卯" },
  癸: { day: "巳", night: "卯" },
  辛: { day: "午", night: "寅" }
};

export const DAY_HOURS: Branch[] = ["卯", "辰", "巳", "午", "未", "申"];
export const NIGHT_HOURS: Branch[] = ["酉", "戌", "亥", "子", "丑", "寅"];

export const STEM_HE: Record<Stem, Stem> = {
  甲: "己",
  己: "甲",
  乙: "庚",
  庚: "乙",
  丙: "辛",
  辛: "丙",
  丁: "壬",
  壬: "丁",
  戊: "癸",
  癸: "戊"
};

/** 日支三合前一位，供别责阴日取用。 */
export const SANHE_NEXT: Record<Branch, Branch> = {
  子: "辰",
  辰: "申",
  申: "子",
  丑: "巳",
  巳: "酉",
  酉: "丑",
  寅: "午",
  午: "戌",
  戌: "寅",
  卯: "未",
  未: "亥",
  亥: "卯"
};

export const XING: Record<Branch, Branch> = {
  寅: "巳",
  巳: "申",
  申: "寅",
  丑: "戌",
  戌: "未",
  未: "丑",
  子: "卯",
  卯: "子",
  辰: "辰",
  午: "午",
  酉: "酉",
  亥: "亥"
};

export const CHONG: Record<Branch, Branch> = {
  子: "午",
  丑: "未",
  寅: "申",
  卯: "酉",
  辰: "戌",
  巳: "亥",
  午: "子",
  未: "丑",
  申: "寅",
  酉: "卯",
  戌: "辰",
  亥: "巳"
};

export const SELF_XING: Branch[] = ["辰", "午", "酉", "亥"];
export const HU_XING: Branch[] = ["子", "卯"];

export const YI_MA: Record<Branch, Branch> = {
  申: "寅",
  子: "寅",
  辰: "寅",
  寅: "申",
  午: "申",
  戌: "申",
  巳: "亥",
  酉: "亥",
  丑: "亥",
  亥: "巳",
  卯: "巳",
  未: "巳"
};

export const TAO_HUA: Record<Branch, Branch> = {
  申: "酉",
  子: "酉",
  辰: "酉",
  寅: "卯",
  午: "卯",
  戌: "卯",
  巳: "午",
  酉: "午",
  丑: "午",
  亥: "子",
  卯: "子",
  未: "子"
};

export const XUN_KONG: Record<string, [Branch, Branch]> = {
  甲子: ["戌", "亥"],
  甲戌: ["申", "酉"],
  甲申: ["午", "未"],
  甲午: ["辰", "巳"],
  甲辰: ["寅", "卯"],
  甲寅: ["子", "丑"]
};

export const BA_ZHUAN_DAYS = ["甲寅", "庚申", "丁未", "己未", "癸丑"] as const;

export const MENG: Branch[] = ["寅", "申", "巳", "亥"];
export const ZHONG: Branch[] = ["子", "午", "卯", "酉"];
export const JI: Branch[] = ["辰", "戌", "丑", "未"];

export const SHENG: Record<WuXing, WuXing> = {
  木: "火",
  火: "土",
  土: "金",
  金: "水",
  水: "木"
};

export const KE: Record<WuXing, WuXing> = {
  木: "土",
  土: "水",
  水: "火",
  火: "金",
  金: "木"
};

export function isStem(value: string): value is Stem {
  return (STEMS as string[]).includes(value);
}

export function isBranch(value: string): value is Branch {
  return (BRANCHES as string[]).includes(value);
}

export function branchIndex(branch: Branch): number {
  return BRANCHES.indexOf(branch);
}

export function shiftBranch(branch: Branch, delta: number): Branch {
  const index = (branchIndex(branch) + delta + 120) % 12;
  return BRANCHES[index];
}

export function nextBranch(branch: Branch): Branch {
  return shiftBranch(branch, 1);
}

export function prevBranch(branch: Branch): Branch {
  return shiftBranch(branch, -1);
}

export function mengZhongJi(branch: Branch): MengZhongJi {
  if (MENG.includes(branch)) return "孟";
  if (ZHONG.includes(branch)) return "仲";
  return "季";
}

export function dayNightOfHour(hour: Branch): DayNight {
  return DAY_HOURS.includes(hour) ? "昼" : "夜";
}

export function elementOf(token: string): WuXing {
  if (isStem(token)) return STEM_ELEMENT[token];
  if (isBranch(token)) return BRANCH_ELEMENT[token];
  throw new Error(`无法识别五行：${token}`);
}

export function yinYangOf(token: string): YinYang {
  if (isStem(token)) return STEM_YINYANG[token];
  if (isBranch(token)) return BRANCH_YINYANG[token];
  throw new Error(`无法识别阴阳：${token}`);
}

export function overcomes(from: WuXing, to: WuXing): boolean {
  return KE[from] === to;
}

export function generates(from: WuXing, to: WuXing): boolean {
  return SHENG[from] === to;
}

export function xunOf(ganZhi: string): string {
  const stem = ganZhi[0];
  const branch = ganZhi[1];
  if (!isStem(stem) || !isBranch(branch)) throw new Error(`干支无法定旬：${ganZhi}`);
  const stemIndex = STEMS.indexOf(stem);
  const branchIdx = BRANCHES.indexOf(branch);
  const start = (branchIdx - stemIndex + 12) % 12;
  return `甲${BRANCHES[start]}`;
}

export function hourToBranch(hour: number): Branch {
  if (hour === 23 || hour === 0) return "子";
  return BRANCHES[Math.floor((hour + 1) / 2)];
}
