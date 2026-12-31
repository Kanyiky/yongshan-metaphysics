/**
 * 子平标准体系 ziping-standard-v1。
 * 本文件只声明本系统实际采用的排盘与判断口径，不混用其他流派。
 */

export const BAZI_ALGORITHM_VERSION = "bazi-engine-4.0.0";
export const BAZI_RULE_VERSION = "ziping-standard-v1";
export const BAZI_RULE_SET_VERSION = "ziping-standard-v1";

export const ZIPING_STANDARD_V1 = {
  id: "ziping-standard-v1",
  name: "子平标准体系",
  calendar: "公历与农历双向换算，农历闰月按 lunar-typescript 历表处理。",
  yearPillar: "年柱以立春精确交节时刻换年，不以农历正月初一换年。",
  monthPillar: "月柱以十二节精确交节时刻为界：立春寅月、惊蛰卯月、清明辰月、立夏巳月、芒种午月、小暑未月、立秋申月、白露酉月、寒露戌月、立冬亥月、大雪子月、小寒丑月。",
  dayPillar: "日柱按标准干支纪日连续推演。",
  ziHour: "用户只选十二时辰。子时取所选公历日的 00:30，丑时 02:00，寅时 04:00，卯时 06:00，辰时 08:00，巳时 10:00，午时 12:00，未时 14:00，申时 16:00，酉时 18:00，戌时 20:00，亥时 22:00。日柱以该民用日为准，不以 23:00 提前换日。",
  trueSolarTime: "本系统以十二时辰标准钟表时间排盘，不做分钟级真太阳时偏移，也不按出生地经度改写时辰。",
  timezone: "出生时刻按东八区民用钟表时理解。页面记录出生地市名，但不改写时辰。",
  hourUnknown: "出生时辰不详时只排年、月、日三柱，时柱为 null，展示为未提供。凡依赖时柱的统计与断语一律排除时柱。起运按当日 12:00 估算，并在结果中标明。",
  shengxiao: "生肖以立春后的年柱地支为准。",
  dayunDirection: "阳年男命、阴年女命顺排；阴年男命、阳年女命逆排。年干阴阳以立春后的年柱天干为准。",
  dayunStart: "顺排从出生时刻数到下一个节，逆排数到上一个节。三天折合一岁，一天折合四个月，一时辰折合十天。排出十步大运。",
  liunian: "流年干支按立春年柱推算。默认展示当前公历年对应的立春年，并可切换查看未来十年。每年独立结合原局与该年所属大运分析。",
  strength: "日主旺衰以月令为纲，再参通根、透干、印比生扶与财官食伤克泄耗。五行个数不等于实际力量。",
  pattern: "正格按月令藏干透出取用。藏干不透、多透混杂或成格条件不足时，不强行定格。",
  xiyong: "喜用神分别从扶抑、调候、通关、病药推演。方法分歧时保留不确定性，不强行给出唯一答案。",
  wuxingMissing: "某五行表层个数为零，不等于必须补充该五行。是否取用仍看喜忌。",
  stemHeChong: "天干只取五合：甲己、乙庚、丙辛、丁壬、戊癸。天干相冲只取甲庚、乙辛、丙壬、丁癸。戊己土不参与天干相冲。五合与相冲不得混称。",
  branchHeHua: "地支六合先记合绊。合化须同时满足：月令为化神当令或得生、化神透干、合支未被六冲拆开。否则只称六合、合而不化。午未合化从土。",
  sanheBanhe: "三支齐全称三合局。生地半合为长生+帝旺，墓地半合为帝旺+墓库，拱合为长生+墓库而缺帝旺。拱合不成局，不得写成三合。三合成局后，再按月令与透干判断是否合化。",
  xing: "刑取子卯相刑；寅巳申、丑戌未可两见成刑，三见成三刑；自刑仅辰辰、午午、酉酉、亥亥，同支多见只记一次。",
  jianluYueren: "建禄取日干临官之月，月刃取阳干帝旺之月。不以月令本气是否比劫直接定禄刃。阴干帝旺之月不称月刃。"
} as const;

export const SHICHEN_CLOCK: Record<string, { hour: number; minute: number; branch: string; label: string }> = {
  zi: { hour: 0, minute: 30, branch: "子", label: "子时" },
  chou: { hour: 2, minute: 0, branch: "丑", label: "丑时" },
  yin: { hour: 4, minute: 0, branch: "寅", label: "寅时" },
  mao: { hour: 6, minute: 0, branch: "卯", label: "卯时" },
  chen: { hour: 8, minute: 0, branch: "辰", label: "辰时" },
  si: { hour: 10, minute: 0, branch: "巳", label: "巳时" },
  wu: { hour: 12, minute: 0, branch: "午", label: "午时" },
  wei: { hour: 14, minute: 0, branch: "未", label: "未时" },
  shen: { hour: 16, minute: 0, branch: "申", label: "申时" },
  you: { hour: 18, minute: 0, branch: "酉", label: "酉时" },
  xu: { hour: 20, minute: 0, branch: "戌", label: "戌时" },
  hai: { hour: 22, minute: 0, branch: "亥", label: "亥时" }
};

export const TWELVE_JIE = [
  { name: "立春", monthBranch: "寅" },
  { name: "惊蛰", monthBranch: "卯" },
  { name: "清明", monthBranch: "辰" },
  { name: "立夏", monthBranch: "巳" },
  { name: "芒种", monthBranch: "午" },
  { name: "小暑", monthBranch: "未" },
  { name: "立秋", monthBranch: "申" },
  { name: "白露", monthBranch: "酉" },
  { name: "寒露", monthBranch: "戌" },
  { name: "立冬", monthBranch: "亥" },
  { name: "大雪", monthBranch: "子" },
  { name: "小寒", monthBranch: "丑" }
] as const;

export const JIE_NAMES = TWELVE_JIE.map((item) => item.name);

export function isYangStem(stem: string) {
  return ["甲", "丙", "戊", "庚", "壬"].includes(stem);
}

export function dayunForward(yearStem: string, gender: "male" | "female") {
  const yang = isYangStem(yearStem);
  return (yang && gender === "male") || (!yang && gender === "female");
}
