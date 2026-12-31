import type { BaziEngineConfig, BaziRuleRecord, RuleId } from "./types";

export const BAZI_ALGORITHM_VERSION = "bazi-core-1.0.0";
export const BAZI_RULE_VERSION = "bazi-rules-pending-1.0.0";

export const PENDING_RULES: BaziRuleRecord[] = [
  {
    id: "yearPillarBoundary",
    name: "年柱换年规则",
    status: "pending",
    question: "年柱以立春交接换年，还是以农历正月初一换年？",
    options: [
      { id: "lichun", label: "立春换年", summary: "多数子平法以立春时刻作为年柱交接。" },
      { id: "lunar-new-year", label: "正月初一换年", summary: "部分民俗与择日传统以农历新年换年柱。" }
    ],
    note: "本模块尚未选定换年边界，因此不会根据出生年份推算真实年柱。"
  },
  {
    id: "monthPillarJieqi",
    name: "月柱节气边界",
    status: "pending",
    question: "月柱是否一律以十二节交接为界，交节时刻如何取用？",
    options: [
      { id: "twelve-jie", label: "十二节交接", summary: "寅月起立春，卯月起惊蛰，依此类推。" },
      { id: "clock-vs-true", label: "交节时刻基准", summary: "交节时刻可用钟表时、地方平时或真太阳时，流派尚未统一。" }
    ],
    note: "月柱边界未确认前，演示月柱不代表求测人真实月令。"
  },
  {
    id: "dayPillarEpoch",
    name: "日柱计算基准",
    status: "pending",
    question: "日柱六十甲子以哪一日为基准，跨日时刻如何切分？",
    options: [
      { id: "jiazi-epoch", label: "公认甲子日基准", summary: "以连续六十甲子推日柱，但具体公元对照表需与换日规则一并确认。" },
      { id: "civil-midnight", label: "民用午夜换日", summary: "以 0 时作为日柱切换点。" },
      { id: "zi-start", label: "子初换日", summary: "以 23 时作为日柱切换点。" }
    ],
    note: "日柱基准与换日规则绑定，确认前不输出真实日柱。"
  },
  {
    id: "earlyLateZi",
    name: "早晚子时",
    status: "pending",
    question: "23:00–23:59 与 00:00–00:59 是否分属晚子、早子，日柱与时柱如何配合？",
    options: [
      { id: "split-zi", label: "区分早晚子", summary: "晚子属当日夜半前，早子属次日夜半后，日柱处理不同。" },
      { id: "unified-zi", label: "子时统属", summary: "子时整体按同一套换日规则处理，不再细分早晚。" }
    ],
    note: "早晚子时未确认。用户只选时辰，不选分钟；具体切分由后续统一算法处理。"
  },
  {
    id: "ziHourDayChange",
    name: "子时换日",
    status: "pending",
    question: "夜半子时是否提前更换日柱？",
    options: [
      { id: "change-at-23", label: "23 时换日", summary: "进入子时即改用次日日柱。" },
      { id: "change-at-0", label: "0 时换日", summary: "民用日期过 0 时才更换日柱。" }
    ],
    note: "子时换日规则待确认，结果页会明确标注该限制。"
  },
  {
    id: "hourBoundary",
    name: "时辰边界",
    status: "pending",
    question: "十二时辰按整点两小时划分，还是按真太阳时或地方平时校正后再入时辰？",
    options: [
      { id: "clock-shichen", label: "钟表时辰", summary: "子时 23:00–00:59，丑时 01:00–02:59，依此类推。" },
      { id: "true-solar-shichen", label: "真太阳时时辰", summary: "先校正真太阳时，再落入十二时辰。" }
    ],
    note: "本页只收录十二时辰，不收录分钟。时辰边界算法仍待确认。"
  },
  {
    id: "trueSolarTime",
    name: "真太阳时",
    status: "pending",
    question: "是否启用真太阳时，以及均时差、经度差如何取值？",
    options: [
      { id: "disabled", label: "暂不启用", summary: "仅按所选时辰记录，不做经度校正。" },
      { id: "longitude-only", label: "仅经度差", summary: "按当地经度相对东经 120 度校正。" },
      { id: "longitude-equation", label: "经度差加均时差", summary: "同时计入地球公转引起的均时差。" }
    ],
    note: "页面可记录出生地名称；若数据源提供真实经纬度也会一并保存。真太阳时换算待规则确认前不会启用。"
  },
  {
    id: "birthTimezone",
    name: "出生时区",
    status: "pending",
    question: "历史时区、夏令时与港澳台地区时间如何统一？",
    options: [
      { id: "beijing-civil", label: "统一北京时间", summary: "中国大陆常用做法，以东八区民用时记录。" },
      { id: "local-civil", label: "当地民用时", summary: "按当地当时法定时区记录，再决定是否换算。" }
    ],
    note: "时区规则待确认。当前排盘记录出生地，但不按当地时区改写时辰。"
  },
  {
    id: "dayunDirection",
    name: "大运顺逆",
    status: "pending",
    question: "大运顺逆如何由性别与年干阴阳共同决定？",
    options: [
      { id: "yang-male-yin-female", label: "阳男阴女顺行", summary: "通行子平：阳年男、阴年女顺排，阴年男、阳年女逆排。" },
      { id: "other-schools", label: "其他流派口径", summary: "个别师承对阴阳年划分或性别取用另有说明，需另行确认。" }
    ],
    note: "顺逆未确认前，大运轴上的干支只作界面演示，不作为真实排运。"
  },
  {
    id: "dayunStartAge",
    name: "起运计算方式",
    status: "pending",
    question: "起运岁数按三天折一年，还是另有时辰折算细则？",
    options: [
      { id: "three-days-year", label: "三天折一年", summary: "顺行数至下一节，逆行数至上一节，三日折一岁。" },
      { id: "hour-detail", label: "细推时辰", summary: "部分师承把余数继续折成月、日、时。" }
    ],
    note: "起运规则待确认，演示起运年龄不得当作真实岁数。"
  },
  {
    id: "dayMasterStrength",
    name: "日主强弱判断体系",
    status: "pending",
    question: "日主强弱以月令、通根、透干、生扶克泄中的哪一套权重为准？",
    options: [
      { id: "yueling-first", label: "月令为纲", summary: "先看日主是否得令，再参通根与透干。" },
      { id: "score-system", label: "量化计分", summary: "部分今法对干支藏干赋分后比较强弱。" }
    ],
    note: "强弱体系未确认。五行数量只作出现次数统计，绝不把数量最多直接写成最旺。"
  },
  {
    id: "patternJudgement",
    name: "格局判断规则",
    status: "pending",
    question: "格局以月令透干取格，还是兼取专旺、从格等变格条件？",
    options: [
      { id: "month-pattern", label: "月令取格", summary: "以月令所藏透出天干确定正格。" },
      { id: "special-pattern", label: "兼论变格", summary: "在正格之外讨论从格、化气、专旺等条件。" }
    ],
    note: "格局规则待确认，报告不会给出格局名称或成破结论。"
  },
  {
    id: "wuxingStrength",
    name: "五行旺衰判断规则",
    status: "pending",
    question: "五行旺衰按四季旺相休囚死，还是另加月令司令与藏干权重？",
    options: [
      { id: "seasonal-wangxiang", label: "四季旺相休囚死", summary: "以月令所属季节判断五行当令与否。" },
      { id: "hidden-weight", label: "藏干加权", summary: "对本气、中气、余气赋予不同权重后再比较。" }
    ],
    note: "旺衰规则待确认。页面严格区分五行数量与五行旺衰。"
  }
];

export const DEFAULT_BAZI_ENGINE_CONFIG: BaziEngineConfig = PENDING_RULES.reduce(
  (config, rule) => {
    config[rule.id] = "pending";
    return config;
  },
  {} as BaziEngineConfig
);

export function getPendingRule(id: RuleId) {
  return PENDING_RULES.find((rule) => rule.id === id) || null;
}

export function allRulesPending(config: BaziEngineConfig = DEFAULT_BAZI_ENGINE_CONFIG) {
  return PENDING_RULES.every((rule) => config[rule.id] === "pending");
}
