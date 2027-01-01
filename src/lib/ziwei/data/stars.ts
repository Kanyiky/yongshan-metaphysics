/**
 * 十四主星、六吉、六煞与禄存的安星规则及传统象意。
 * 火星铃星按生年支三合起宫，一律顺数生时，不按男女改向。
 */
import { wrap12 } from "./palaces";
import type { ZiweiJuNumber, ZiweiStarImagery, ZiweiStarKind } from "../types";

export const MAJOR_STARS = [
  "紫微",
  "天机",
  "太阳",
  "武曲",
  "天同",
  "廉贞",
  "天府",
  "太阴",
  "贪狼",
  "巨门",
  "天相",
  "天梁",
  "七杀",
  "破军"
] as const;

export const LUCKY_STARS = ["左辅", "右弼", "文昌", "文曲", "天魁", "天钺"] as const;
export const SHA_STARS = ["擎羊", "陀罗", "火星", "铃星", "地空", "地劫"] as const;

export const ZIWEI_SERIES: Array<{ name: string; offset: number }> = [
  { name: "紫微", offset: 0 },
  { name: "天机", offset: -1 },
  { name: "太阳", offset: -3 },
  { name: "武曲", offset: -4 },
  { name: "天同", offset: -5 },
  { name: "廉贞", offset: -8 }
];

export const TIANFU_SERIES: Array<{ name: string; offset: number }> = [
  { name: "天府", offset: 0 },
  { name: "太阴", offset: 1 },
  { name: "贪狼", offset: 2 },
  { name: "巨门", offset: 3 },
  { name: "天相", offset: 4 },
  { name: "天梁", offset: 5 },
  { name: "七杀", offset: 6 },
  { name: "破军", offset: 10 }
];

export const LUCUN_BY_STEM: Record<string, number> = {
  甲: 2,
  乙: 3,
  丙: 5,
  丁: 6,
  戊: 5,
  己: 6,
  庚: 8,
  辛: 9,
  壬: 11,
  癸: 0
};

/** 通行天乙贵人：六辛逢马虎，魁午钺寅；丙丁猪鸡，魁亥钺酉。 */
export const TIANKUI_BY_STEM: Record<string, number> = {
  甲: 1,
  戊: 1,
  庚: 1,
  乙: 0,
  己: 0,
  丙: 11,
  丁: 11,
  辛: 6,
  壬: 3,
  癸: 3
};

export const TIANYUE_BY_STEM: Record<string, number> = {
  甲: 7,
  戊: 7,
  庚: 7,
  乙: 8,
  己: 8,
  丙: 9,
  丁: 9,
  辛: 2,
  壬: 5,
  癸: 5
};

export const HUOLING_START: Record<string, { huo: number; ling: number }> = {
  寅: { huo: 1, ling: 3 },
  午: { huo: 1, ling: 3 },
  戌: { huo: 1, ling: 3 },
  申: { huo: 2, ling: 10 },
  子: { huo: 2, ling: 10 },
  辰: { huo: 2, ling: 10 },
  巳: { huo: 3, ling: 10 },
  酉: { huo: 3, ling: 10 },
  丑: { huo: 3, ling: 10 },
  亥: { huo: 9, ling: 10 },
  卯: { huo: 9, ling: 10 },
  未: { huo: 9, ling: 10 }
};

export const JU_BY_ELEMENT: Record<string, { name: "水二局" | "木三局" | "金四局" | "土五局" | "火六局"; number: ZiweiJuNumber }> = {
  水: { name: "水二局", number: 2 },
  木: { name: "木三局", number: 3 },
  金: { name: "金四局", number: 4 },
  土: { name: "土五局", number: 5 },
  火: { name: "火六局", number: 6 }
};

export function starKindOf(name: string): ZiweiStarKind {
  if ((MAJOR_STARS as readonly string[]).includes(name)) return "major";
  if ((LUCKY_STARS as readonly string[]).includes(name)) return "lucky";
  if ((SHA_STARS as readonly string[]).includes(name)) return "sha";
  return "lu";
}

export function placeMajorStars(ziweiIndex: number, tianfuIndex: number) {
  const placed: Array<{ name: string; branchIndex: number }> = [];
  ZIWEI_SERIES.forEach((item) => {
    placed.push({ name: item.name, branchIndex: wrap12(ziweiIndex + item.offset) });
  });
  TIANFU_SERIES.forEach((item) => {
    placed.push({ name: item.name, branchIndex: wrap12(tianfuIndex + item.offset) });
  });
  return placed;
}

export function zuofuIndex(lunarMonth: number) {
  return wrap12(4 + lunarMonth - 1);
}

export function youbiIndex(lunarMonth: number) {
  return wrap12(10 - (lunarMonth - 1));
}

export function wenchangIndex(shichenIndex: number) {
  return wrap12(10 - shichenIndex);
}

export function wenquIndex(shichenIndex: number) {
  return wrap12(4 + shichenIndex);
}

export function dikongIndex(shichenIndex: number) {
  return wrap12(11 - shichenIndex);
}

export function dijieIndex(shichenIndex: number) {
  return wrap12(11 + shichenIndex);
}

export function lucunIndex(yearStem: string) {
  const index = LUCUN_BY_STEM[yearStem];
  if (index === undefined) throw new Error(`禄存表缺少年干：${yearStem}`);
  return index;
}

export function qingyangIndex(yearStem: string) {
  return wrap12(lucunIndex(yearStem) + 1);
}

export function tuoluoIndex(yearStem: string) {
  return wrap12(lucunIndex(yearStem) - 1);
}

export function tiankuiIndex(yearStem: string) {
  const index = TIANKUI_BY_STEM[yearStem];
  if (index === undefined) throw new Error(`天魁表缺少年干：${yearStem}`);
  return index;
}

export function tianyueIndex(yearStem: string) {
  const index = TIANYUE_BY_STEM[yearStem];
  if (index === undefined) throw new Error(`天钺表缺少年干：${yearStem}`);
  return index;
}

export function huoxingIndex(yearBranch: string, shichenIndex: number) {
  const start = HUOLING_START[yearBranch];
  if (!start) throw new Error(`火星起宫缺少年支：${yearBranch}`);
  return wrap12(start.huo + shichenIndex);
}

export function lingxingIndex(yearBranch: string, shichenIndex: number) {
  const start = HUOLING_START[yearBranch];
  if (!start) throw new Error(`铃星起宫缺少年支：${yearBranch}`);
  return wrap12(start.ling + shichenIndex);
}

export const STAR_IMAGERY: Record<string, ZiweiStarImagery> = {
  紫微: { name: "紫微", kind: "major", traditionalImagery: "帝座、统摄、要位与责任", plainExplanation: "事情往往落到需要拍板、承担名分的位置上。" },
  天机: { name: "天机", kind: "major", traditionalImagery: "谋划、变动、心思细密", plainExplanation: "擅长拆解步骤，也容易因想得太多而改主意。" },
  太阳: { name: "太阳", kind: "major", traditionalImagery: "光明、付出、公开场合", plainExplanation: "愿意把事情摊开做，也在意外界是否看见自己的付出。" },
  武曲: { name: "武曲", kind: "major", traditionalImagery: "财星、执行、刚毅", plainExplanation: "做事讲结果与账目，态度偏硬，适合把计划落地。" },
  天同: { name: "天同", kind: "major", traditionalImagery: "福星、和缓、享受过程", plainExplanation: "倾向先求安稳与人情顺遂，节奏不一定快。" },
  廉贞: { name: "廉贞", kind: "major", traditionalImagery: "次桃花、囚星、规则与欲望拉扯", plainExplanation: "对规矩和场面敏感，感情与职场里都容易碰到分寸问题。" },
  天府: { name: "天府", kind: "major", traditionalImagery: "库星、保守、积蓄", plainExplanation: "重视存量与秩序，花钱和做决定都偏稳。" },
  太阴: { name: "太阴", kind: "major", traditionalImagery: "田宅、内敛、夜间与家庭", plainExplanation: "心思放在内部安排、居住与私下关系上。" },
  贪狼: { name: "贪狼", kind: "major", traditionalImagery: "欲望、才艺、交际", plainExplanation: "兴趣面宽，社交与享乐并进，也容易同时追好几件事。" },
  巨门: { name: "巨门", kind: "major", traditionalImagery: "口舌、暗曜、辨析", plainExplanation: "说话直接、爱追问真相，也容易因言辞惹出是非。" },
  天相: { name: "天相", kind: "major", traditionalImagery: "印星、辅佐、体面", plainExplanation: "适合协调与执行成规，重视名分是否站得住。" },
  天梁: { name: "天梁", kind: "major", traditionalImagery: "荫星、清贵、调解", plainExplanation: "常扮演说和、把关或照顾他人的角色。" },
  七杀: { name: "七杀", kind: "major", traditionalImagery: "将星、开创、压力", plainExplanation: "遇事倾向硬扛或另起炉灶，节奏紧、不喜拖延。" },
  破军: { name: "破军", kind: "major", traditionalImagery: "耗星、破旧立新", plainExplanation: "旧结构容易被拆掉重来，变动本身就是这颗星的常态。" },
  左辅: { name: "左辅", kind: "lucky", traditionalImagery: "辅佐、助力、贵人在侧", plainExplanation: "身边较容易出现能分担事务的人。" },
  右弼: { name: "右弼", kind: "lucky", traditionalImagery: "辅弼、暗中相助", plainExplanation: "助力不一定张扬，却能在关键处补位。" },
  文昌: { name: "文昌", kind: "lucky", traditionalImagery: "科甲、文书、条理", plainExplanation: "利于考试、写作、证件与需要文字的场合。" },
  文曲: { name: "文曲", kind: "lucky", traditionalImagery: "才艺、口才、巧思", plainExplanation: "表达与技艺较活，也适合需要巧思的工作。" },
  天魁: { name: "天魁", kind: "lucky", traditionalImagery: "阳贵、提携", plainExplanation: "公开场合较容易遇到愿意出面帮忙的人。" },
  天钺: { name: "天钺", kind: "lucky", traditionalImagery: "阴贵、暗中成全", plainExplanation: "助力常来得不显眼，却能把事情往前推一把。" },
  擎羊: { name: "擎羊", kind: "sha", traditionalImagery: "刑星、锋利、冲突", plainExplanation: "行事急、容易硬碰硬，也带来切割与决断。" },
  陀罗: { name: "陀罗", kind: "sha", traditionalImagery: "拖延、纠缠、反复", plainExplanation: "事情容易拖、绕、卡在半途，需要额外耐心。" },
  火星: { name: "火星", kind: "sha", traditionalImagery: "暴烈、突发", plainExplanation: "节奏突然加快，情绪或事态来得猛。" },
  铃星: { name: "铃星", kind: "sha", traditionalImagery: "暗火、焦躁、声响", plainExplanation: "心里不易放松，小事也可能反复惦记。" },
  地空: { name: "地空", kind: "sha", traditionalImagery: "空亡、想法跳脱", plainExplanation: "计划容易落空或转向，也带来不按常理的思路。" },
  地劫: { name: "地劫", kind: "sha", traditionalImagery: "劫耗、波折", plainExplanation: "资源或进度容易中途被打断，需要预留余地。" },
  禄存: { name: "禄存", kind: "lu", traditionalImagery: "禄位、守成、衣食", plainExplanation: "有一份可守的资源或位置，但也偏向保守。" }
};

export function imageryOf(name: string) {
  return STAR_IMAGERY[name] || null;
}