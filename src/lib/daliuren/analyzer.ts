/**
 * 分主题事项分析。只取与本次问题直接相关的四课、三传、天将与课体，不把神煞写成流水账。
 */
import { topicLabel } from "./question-validator";
import type {
  ChuanItem,
  DaliurenChart,
  DaliurenInput,
  LiuQin,
  TopicAnalysis,
  TopicId
} from "./types";

function chuanText(item: ChuanItem) {
  const kong = item.xunKong ? "，旬空" : "";
  return `${item.role}${item.branch}${item.liuQin}，乘${item.tianJiang}，临地盘${item.earth}${kong}`;
}

function findQin(chart: DaliurenChart, qin: LiuQin) {
  return chart.sanchuan.items.filter((item) => item.liuQin === qin);
}

function ganZhiLine(chart: DaliurenChart) {
  const { sike, tianjiang } = chart;
  return `日干上神${sike.ganShang}乘${tianjiang.heavenToGeneral[sike.ganShang]}，日支上神${sike.zhiShang}乘${tianjiang.heavenToGeneral[sike.zhiShang]}`;
}

function kongNote(chart: DaliurenChart) {
  const hits = chart.sanchuan.items.filter((item) => item.xunKong);
  if (!hits.length) return "三传未见旬空。";
  return `${hits.map((item) => `${item.role}${item.branch}`).join("、")}逢旬空，所主之事容易推迟或落空。`;
}

function analyzeCareer(chart: DaliurenChart): string[] {
  const guan = findQin(chart, "官鬼");
  const fu = findQin(chart, "父母");
  const factors = [
    ganZhiLine(chart),
    `发传宗门为${chart.sanchuan.zongMen}，课体${chart.sanchuan.keTi}。`,
    guan.length ? `三传见官鬼：${guan.map(chuanText).join("；")}` : "三传未见官鬼，职位与约束不在传上直接出现。",
    fu.length ? `三传见父母：${fu.map(chuanText).join("；")}` : "三传未见父母，文书印信不在传上直接出现。",
    kongNote(chart)
  ];
  return factors;
}

function analyzeWealth(chart: DaliurenChart): string[] {
  const cai = findQin(chart, "妻财");
  return [
    ganZhiLine(chart),
    cai.length ? `三传见妻财：${cai.map(chuanText).join("；")}` : "三传未见妻财，财象要回到日干日支与初传再看。",
    `初传${chuanText(chart.sanchuan.items[0])}。`,
    kongNote(chart)
  ];
}

function analyzeLove(chart: DaliurenChart, input: DaliurenInput): string[] {
  const liuheEarth = Object.entries(chart.tianjiang.heavenToGeneral).find(([, name]) => name === "六合")?.[0];
  const genderText =
    input.gender === "male" ? "问者取男，看妻财与天后、六合。" : input.gender === "female" ? "问者取女，看官鬼与贵人、六合。" : "未填性别，先以六合、日辰与三传合看。";
  const target = input.gender === "female" ? findQin(chart, "官鬼") : findQin(chart, "妻财");
  return [
    genderText,
    ganZhiLine(chart),
    liuheEarth ? `六合乘天盘${liuheEarth}。` : "六合落点已随天将排出。",
    target.length ? `相关六亲入传：${target.map(chuanText).join("；")}` : "相关六亲未入三传，感情之事要看日辰上神与六合是否相生相合。",
    kongNote(chart)
  ];
}

function analyzeCooperation(chart: DaliurenChart): string[] {
  const liuhe = Object.entries(chart.tianjiang.heavenToGeneral).find(([, name]) => name === "六合")?.[0];
  return [
    ganZhiLine(chart),
    liuhe ? `六合乘${liuhe}，合作能否成形先看此将与日辰是否相生。` : "六合已随天将排出。",
    `三传：${chart.sanchuan.items.map(chuanText).join("；")}`,
    kongNote(chart)
  ];
}

function analyzeTravel(chart: DaliurenChart): string[] {
  const ma = chart.shensha.yiMa;
  const maJiang = chart.tianjiang.heavenToGeneral[ma];
  const maInChuan = chart.sanchuan.items.filter((item) => item.branch === ma);
  return [
    `日支驿马在${ma}，乘${maJiang}。`,
    maInChuan.length ? `驿马入传：${maInChuan.map(chuanText).join("；")}` : "驿马未入三传，出行发动不显。",
    ganZhiLine(chart),
    `三传：${chart.sanchuan.items.map(chuanText).join("；")}`,
    kongNote(chart)
  ];
}

function analyzeStudy(chart: DaliurenChart): string[] {
  const fu = findQin(chart, "父母");
  return [
    ganZhiLine(chart),
    fu.length ? `父母主文书学业：${fu.map(chuanText).join("；")}` : "三传未见父母，学业要看日干上神与朱雀所乘。",
    `朱雀乘${Object.entries(chart.tianjiang.heavenToGeneral).find(([, name]) => name === "朱雀")?.[0] || "—"}。`,
    kongNote(chart)
  ];
}

function analyzeOther(chart: DaliurenChart): string[] {
  return [
    ganZhiLine(chart),
    `发用${chuanText(chart.sanchuan.items[0])}。`,
    `三传：${chart.sanchuan.items.map(chuanText).join("；")}`,
    `课体${chart.sanchuan.keTi}。`,
    kongNote(chart)
  ];
}

function judgmentOf(topic: TopicId, chart: DaliurenChart, factors: string[]): string {
  const chu = chart.sanchuan.items[0];
  const topicName = topicLabel(topic);
  if (chu.xunKong) {
    return `所问${topicName}，初传${chu.branch}发动而逢空，眼前一步尚未落实，宜先核对自己能掌握的条件。`;
  }
  if (chart.sanchuan.zongMen === "伏吟") {
    return `所问${topicName}，课得伏吟，事情原地反复，宜守不宜急进。${factors[0]}`;
  }
  if (chart.sanchuan.zongMen === "返吟") {
    return `所问${topicName}，课得返吟，往来不定，计划容易中途改辙。${factors[0]}`;
  }
  if (chu.liuQin === "官鬼" && topic === "career") {
    return `所问事业，初传官鬼${chu.branch}乘${chu.tianJiang}，职位与约束直接发动，成败看日干能否承当。`;
  }
  if (chu.liuQin === "妻财" && (topic === "wealth" || topic === "love")) {
    return `所问${topicName}，初传妻财${chu.branch}乘${chu.tianJiang}，所求之象已经入传。`;
  }
  return `所问${topicName}，初传${chu.branch}${chu.liuQin}乘${chu.tianJiang}，事情从这一传发动。${ganZhiLine(chart)}。`;
}

function conclusionOf(topic: TopicId, chart: DaliurenChart, judgment: string): string {
  const chu = chart.sanchuan.items[0];
  const mo = chart.sanchuan.items[2];
  const asked = topicLabel(topic);
  const end = mo.xunKong
    ? `末传${mo.branch}逢空，收束阶段仍有变数。`
    : `末传${mo.branch}${mo.liuQin}乘${mo.tianJiang}，事情收到此处。`;
  return `${judgment}中传${chart.sanchuan.zhong}承初传之后，${end}本课以${chart.sanchuan.zongMen}发传，问${asked}时只取与题目直接相关的日辰、三传与天将，神煞不作单独断语。`;
}

export function analyzeTopic(input: DaliurenInput, chart: Omit<DaliurenChart, "analysis" | "ok" | "input" | "questionCheck"> & { questionCheck?: DaliurenChart["questionCheck"] }): TopicAnalysis {
  const full = { ...chart, input, ok: true as const, questionCheck: chart.questionCheck || { topicOnlyMode: true, question: "", reason: "empty" as const } };
  const topic = input.topic;
  let factors: string[] = [];
  if (topic === "career") factors = analyzeCareer(full);
  else if (topic === "wealth") factors = analyzeWealth(full);
  else if (topic === "love") factors = analyzeLove(full, input);
  else if (topic === "cooperation") factors = analyzeCooperation(full);
  else if (topic === "travel") factors = analyzeTravel(full);
  else if (topic === "study") factors = analyzeStudy(full);
  else factors = analyzeOther(full);
  const judgment = judgmentOf(topic, full, factors);
  return {
    topic,
    topicLabel: topicLabel(topic),
    coreFactors: factors,
    judgment,
    conclusion: conclusionOf(topic, full, judgment)
  };
}
