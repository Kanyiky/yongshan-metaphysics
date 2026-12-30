import type { WuXing } from "../lib/bazi-engine";

export const BAZI_STORAGE_KEY = "yongshan-bazi-records";
export const BAZI_DRAFT_KEY = "yongshan-bazi-draft";

export const LUNAR_MONTHS = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "冬月", "腊月"];
export const LUNAR_DAYS = [
  "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
  "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十"
];

export type TermExplain = {
  name: string;
  kind: "stem" | "branch";
  yinyang: string;
  element: WuXing;
  elementName: string;
  direction: string;
  season: string;
  summary: string;
};

export const STEM_TERMS: Record<string, TermExplain> = {
  甲: { name: "甲", kind: "stem", yinyang: "阳", element: "wood", elementName: "木", direction: "东方", season: "春", summary: "甲为阳木，传统上取象于乔木、栋梁，主生发与向上伸展。" },
  乙: { name: "乙", kind: "stem", yinyang: "阴", element: "wood", elementName: "木", direction: "东方", season: "春", summary: "乙为阴木，传统上取象于花草、藤萝，主柔韧与攀附生长。" },
  丙: { name: "丙", kind: "stem", yinyang: "阳", element: "fire", elementName: "火", direction: "南方", season: "夏", summary: "丙为阳火，传统上取象于太阳、光明，主显明与外放。" },
  丁: { name: "丁", kind: "stem", yinyang: "阴", element: "fire", elementName: "火", direction: "南方", season: "夏", summary: "丁为阴火，传统上取象于灯烛、炉火，主温煦与内照。" },
  戊: { name: "戊", kind: "stem", yinyang: "阳", element: "earth", elementName: "土", direction: "中央", season: "四季末", summary: "戊为阳土，传统上取象于城垣、高山，主承载与厚重。" },
  己: { name: "己", kind: "stem", yinyang: "阴", element: "earth", elementName: "土", direction: "中央", season: "四季末", summary: "己为阴土，传统上取象于田园、湿土，主涵养与生化。" },
  庚: { name: "庚", kind: "stem", yinyang: "阳", element: "metal", elementName: "金", direction: "西方", season: "秋", summary: "庚为阳金，传统上取象于刀剑、矿铁，主刚健与裁成。" },
  辛: { name: "辛", kind: "stem", yinyang: "阴", element: "metal", elementName: "金", direction: "西方", season: "秋", summary: "辛为阴金，传统上取象于珠玉、精金，主收敛与精纯。" },
  壬: { name: "壬", kind: "stem", yinyang: "阳", element: "water", elementName: "水", direction: "北方", season: "冬", summary: "壬为阳水，传统上取象于江河、大海，主润下与流通。" },
  癸: { name: "癸", kind: "stem", yinyang: "阴", element: "water", elementName: "水", direction: "北方", season: "冬", summary: "癸为阴水，传统上取象于雨露、泉脉，主渗透与滋养。" }
};

export const BRANCH_TERMS: Record<string, TermExplain> = {
  子: { name: "子", kind: "branch", yinyang: "阳", element: "water", elementName: "水", direction: "北方", season: "仲冬", summary: "子为水，对应夜半，传统上主藏伏与一阳初生。" },
  丑: { name: "丑", kind: "branch", yinyang: "阴", element: "earth", elementName: "土", direction: "东北", season: "季冬", summary: "丑为湿土，对应黎明前，传统上主凝结与蓄藏。" },
  寅: { name: "寅", kind: "branch", yinyang: "阳", element: "wood", elementName: "木", direction: "东北", season: "孟春", summary: "寅为木，对应平旦，传统上主萌动与出发。" },
  卯: { name: "卯", kind: "branch", yinyang: "阴", element: "wood", elementName: "木", direction: "东方", season: "仲春", summary: "卯为木，对应日出，传统上主舒展与条达。" },
  辰: { name: "辰", kind: "branch", yinyang: "阳", element: "earth", elementName: "土", direction: "东南", season: "季春", summary: "辰为湿土，对应食时，传统上主水库与转折。" },
  巳: { name: "巳", kind: "branch", yinyang: "阴", element: "fire", elementName: "火", direction: "东南", season: "孟夏", summary: "巳为火，对应隅中，传统上主炎上与变化。" },
  午: { name: "午", kind: "branch", yinyang: "阳", element: "fire", elementName: "火", direction: "南方", season: "仲夏", summary: "午为火，对应日中，传统上主光明与极盛。" },
  未: { name: "未", kind: "branch", yinyang: "阴", element: "earth", elementName: "土", direction: "西南", season: "季夏", summary: "未为燥土，对应日昳，传统上主木库与收束。" },
  申: { name: "申", kind: "branch", yinyang: "阳", element: "metal", elementName: "金", direction: "西南", season: "孟秋", summary: "申为金，对应晡时，传统上主肃降与传送。" },
  酉: { name: "酉", kind: "branch", yinyang: "阴", element: "metal", elementName: "金", direction: "西方", season: "仲秋", summary: "酉为金，对应日入，传统上主收敛与成实。" },
  戌: { name: "戌", kind: "branch", yinyang: "阳", element: "earth", elementName: "土", direction: "西北", season: "季秋", summary: "戌为燥土，对应黄昏，传统上主火库与守成。" },
  亥: { name: "亥", kind: "branch", yinyang: "阴", element: "water", elementName: "水", direction: "西北", season: "孟冬", summary: "亥为水，对应人定，传统上主归藏与孕育。" }
};

export const WUXING_EXPLAIN: Record<WuXing, { name: string; nature: string; generate: string; restrain: string; season: string; direction: string }> = {
  wood: { name: "木", nature: "木主生发、条达。传统五行中，木对应春季与东方。", generate: "木生火", restrain: "木克土", season: "春", direction: "东" },
  fire: { name: "火", nature: "火主炎上、显明。传统五行中，火对应夏季与南方。", generate: "火生土", restrain: "火克金", season: "夏", direction: "南" },
  earth: { name: "土", nature: "土主承载、生化。传统五行中，土对应中央与四季之末。", generate: "土生金", restrain: "土克水", season: "四季末", direction: "中" },
  metal: { name: "金", nature: "金主收敛、裁成。传统五行中，金对应秋季与西方。", generate: "金生水", restrain: "金克木", season: "秋", direction: "西" },
  water: { name: "水", nature: "水主润下、藏伏。传统五行中，水对应冬季与北方。", generate: "水生木", restrain: "水克火", season: "冬", direction: "北" }
};

export const REPORT_CHAPTERS = [
  {
    id: "01",
    title: "命局总览",
    body: [
      "本章在真实排盘引擎接入后，将根据四柱干支、月令与日主，概述命局的基本结构，包括四柱配置、日主所在以及需要优先观察的提纲。",
      "当前页面展示的四柱来自固定演示结构，并非根据本次填写的出生资料推算。因此这里只说明后续解读会覆盖哪些维度，不给出格局名称或吉凶判断。",
      "待节气换月、日柱推算与时柱规则确认后，总览将改为引用真实计算结果，并标明每一项结论所依据的干支。"
    ]
  },
  {
    id: "02",
    title: "日主分析",
    body: [
      "日主即日柱天干，是传统八字观察命局的中心。真实接入后，本章会说明日主的阴阳五行、与月令的关系，以及比劫、印星等扶助或克泄因素如何出现在四柱之中。",
      "演示命盘以戊土作为界面示例日主，仅用于展示日柱突出与十神对照的排版，不代表求测人的真实日主。",
      "日主强弱需要结合月令、通根、透干与生克综合判断。相关计算规则尚未配置，本章暂不给出强弱结论。"
    ]
  },
  {
    id: "03",
    title: "五行分析",
    body: [
      "五行分析将统计天干、地支及藏干中木、火、土、金、水的出现情况，并说明生克流向。旺衰信息只有在排盘模块能够提供时才会显示。",
      "当前五行计数与分布图均为演示数据，用于核对颜色体系、点击展开和阅读层次，不能当作本次出生资料的五行结果。",
      "后续若接入藏干权重或月令旺衰，将在同一区域替换计数来源，并继续保持“有计算依据才展示”的原则。"
    ]
  },
  {
    id: "04",
    title: "十神解析",
    body: [
      "十神以日主为参照，观察其余干支与日主的生克、阴阳关系。真实接入后，本章会逐柱说明十神配置，并解释其传统含义，例如印星、食伤、财星、官杀与比劫。",
      "演示命盘中的十神标签只服务于表格结构展示。它们不会随姓名、性别或出生时间变化，也不能用于推断性格或际遇。",
      "十神解释将避免套话，并明确区分“术语含义”与“对具体命局的观察”，不把传统象征写成确定的现实预测。"
    ]
  },
  {
    id: "05",
    title: "大运走势",
    body: [
      "大运按十年一段排列，流年再分列于所选大运之下。真实接入后，本章会依据起运规则、顺逆排法与节气交接，说明各阶段干支与原局的关系。",
      "当前时间轴中的起运年龄、对应年份和流年干支均为演示数据，用于验证横向滑动、阶段切换与当前状态标记。",
      "起运岁数、顺逆方向与是否使用真太阳时，都需在排盘规则确认后统一配置。在此之前，本章不讨论具体年份的得失。"
    ]
  },
  {
    id: "06",
    title: "综合解读",
    body: [
      "综合解读将把日主、五行、十神与大运放回同一命局中对照，说明各部分如何互相参照，而不是把单柱信息孤立成断语。",
      "由于真实四柱尚未生成，本章目前只保留阅读结构与说明文字。任何看起来像结论的句子，都不应被理解为对求测人的判断。",
      "引擎接入后，综合解读仍会保持克制：先陈述已经算出的命盘事实，再给出传统命理框架下的分析路径，并提醒其文化解释属性。"
    ]
  }
];

export function daysInSolarMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

export function isLeapYear(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function formatSavedAt(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}年${pad(date.getMonth() + 1)}月${pad(date.getDate())}日 ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
