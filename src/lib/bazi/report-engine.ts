/**
 * 报告生成：六章阅读型分析。先给判断，再融合命盘依据，最后说明实际含义。
 * 不再套用「核心结论 / 命盘依据 / 具体分析 / 需要关注」四段模板。
 */
import { BRANCH_META, STEM_META, analyzeRelations, formatShichen, mainHiddenStem, tenGod } from "./core";
import { yearGanzhiByLichun } from "./calendar";
import { filterParagraphs, uniqueSentences, type ContentCandidate } from "./filter-engine";
import { formatBirthplace } from "./location";
import { relationsInvolving } from "./relations";
import { BAZI_ALGORITHM_VERSION, BAZI_RULE_SET_VERSION } from "./rules";
import type {
  BaziChartResult,
  BaziPillar,
  BaziProfile,
  BaziReport,
  DayunReport,
  DayunStage,
  GanzhiRelation,
  LiunianReport,
  ReportChapter,
  TenGodName,
  WuXing
} from "./types";

export const REPORT_DISCLAIMER =
  "以上内容依据传统子平八字规则整理，仅供传统文化研究参考，不构成对现实事件的确定性预测，亦不提供医疗、法律或投资建议。";

const ELEMENT_NAME: Record<WuXing, string> = { wood: "木", fire: "火", earth: "土", metal: "金", water: "水" };

function genderText(gender: BaziProfile["gender"]) {
  if (gender === "male") return "男";
  if (gender === "female") return "女";
  return "未选择";
}

function visible(chart: Omit<BaziChartResult, "report">) {
  return [chart.pillars.year, chart.pillars.month, chart.pillars.day, chart.pillars.hour].filter((item): item is BaziPillar => Boolean(item));
}

function godCount(chart: Omit<BaziChartResult, "report">, names: string[]) {
  return names.reduce((sum, name) => sum + (chart.tenGods.find((item) => item.name === name)?.count || 0), 0);
}

function revealed(chart: Omit<BaziChartResult, "report">, names: string[]) {
  return [chart.pillars.year, chart.pillars.month, chart.pillars.hour]
    .filter(Boolean)
    .some((pillar) => names.includes(String(pillar!.stemTenGod)));
}

function chapter(id: string, title: string, lead: string, paragraphs: string[], ruleIds: string[]): ReportChapter {
  const body = uniqueSentences(paragraphs);
  return {
    id,
    title,
    conclusion: lead,
    lead,
    paragraphs: body,
    evidence: [],
    theory: [`规则集 ${BAZI_RULE_SET_VERSION}`],
    analysis: body,
    relations: ruleIds
  };
}

function briefOverview(chart: Omit<BaziChartResult, "report">) {
  const pattern = chart.analysis.pattern.established ? chart.analysis.pattern.name : chart.analysis.pattern.status;
  const yong = chart.analysis.xiyong.uncertain
    ? `喜用存在扶抑与调候分歧，暂不并成唯一用神`
    : `喜用取向在${chart.analysis.xiyong.yong}`;
  return `日主${chart.dayMaster}，生于${chart.pillars.month.branch}月，旺衰为${chart.analysis.strength.level}，格局${pattern}，${yong}。后文再分别展开命局结构、性格、人事领域与岁运。`;
}

function strengthParagraph(chart: Omit<BaziChartResult, "report">) {
  const strength = chart.analysis.strength;
  const month = chart.pillars.month.branch;
  const root = strength.factors.find((item) => item.key === "root")?.detail || "";
  const reveal = strength.factors.find((item) => item.key === "reveal")?.detail || "";
  const deLingText = strength.deLing ? "月令对日主有承接" : "月令未能直接扶起日主";
  const rootText = strength.rooted ? `通根见于${root}` : "地支通根不足";
  return `日主${chart.dayMaster}综合判断为${strength.level}。${deLingText}，月支为${month}。${rootText}。天干一层：${reveal}印比生扶与财官食伤克泄耗一并计入后，日主处于${strength.level}，后文喜忌都按这一判断展开。${strength.special}`;
}

function wuxingParagraph(chart: Omit<BaziChartResult, "report">) {
  const sorted = [...chart.analysis.wuxingPower].sort((a, b) => b.power - a.power);
  const missing = chart.analysis.wuxingPower.filter((item) => item.missingSurface);
  const useful = `${chart.analysis.xiyong.yong}${chart.analysis.xiyong.xi}`;
  const missingNote = missing.length
    ? `${missing.map((item) => item.name).join("、")}未在天干地支本气出现，这只说明表层未见，是否取用仍看喜忌，不按缺失直接补足。`
    : "五种五行都在表层出现，仍比较实际力量，不以个数多少定轻重。";
  const usefulMissing = missing.filter((item) => useful.includes(item.name));
  const extra = usefulMissing.length
    ? `其中${usefulMissing.map((item) => item.name).join("、")}虽表层未见，却与当前喜用方向相关，岁运引出时再观察。`
    : "";
  return `五行力量以月令、藏干与生克加权后，最显为${sorted[0].name}，相对受限为${sorted[sorted.length - 1].name}。${missingNote}${extra}`;
}

function relationParagraph(chart: Omit<BaziChartResult, "report">) {
  const keys = chart.analysis.structure.keyRelations;
  if (!keys.length) {
    return "月令与日支未见足以改写结构的冲刑合会，命局骨架仍回到月令与日主力量本身。害、破一类次要关系不单独展开。";
  }
  const lines = keys.slice(0, 4).map((item) => item.detail.replace(/。$/, ""));
  return `真正牵动命局的干支关系，主要是${lines.join("；")}。只保留对月令、日支或成局成会有作用的条目，其余远隔害破不逐条铺陈。`;
}

function patternParagraph(chart: Omit<BaziChartResult, "report">) {
  const pattern = chart.analysis.pattern;
  if (pattern.established) {
    const extra = pattern.breaking.length ? pattern.breaking.join("") : "目前未见必须改写取格的破格因素。";
    return `格局取${pattern.name}。${pattern.conclusion}${extra}`;
  }
  return `格局目前为${pattern.status}。${pattern.conclusion}条件不足时保持未定，不把月令藏干的局部透出直接写成成格。`;
}

function xiyongParagraph(chart: Omit<BaziChartResult, "report">) {
  const xiyong = chart.analysis.xiyong;
  if (xiyong.uncertain) {
    return `喜用神判断出现方法分歧。${xiyong.conflictNote}实务上先分清扶抑要解决的旺衰问题，以及调候要解决的寒暖问题，不把两个方向硬并成一个用神。`;
  }
  return `喜用神以扶抑为主。日主${chart.analysis.strength.level}，用神取向为${xiyong.yong}，喜神为${xiyong.xi}，忌神倾向为${xiyong.ji}。${xiyong.tiaohou}`;
}

function personalityParagraphs(chart: Omit<BaziChartResult, "report">, usedThemes: Set<string>, usedTexts: Set<string>) {
  const yin = godCount(chart, ["正印", "偏印"]);
  const shi = godCount(chart, ["食神", "伤官"]);
  const peer = godCount(chart, ["比肩", "劫财"]);
  const guan = godCount(chart, ["正官", "七杀"]);
  const strong = chart.analysis.strength.level.includes("旺");
  const weak = chart.analysis.strength.level.includes("弱");
  const candidates: ContentCandidate[] = [
    {
      themeKey: "ps-core",
      evidence: [`日主${chart.dayMaster}`, `旺衰${chart.analysis.strength.level}`],
      coreImpact: true,
      text: strong
        ? `核心性格上，日主${chart.analysis.strength.level}，自主推进的意愿较强，遇事更倾向先按自己的节奏决定取舍。这来自月令、通根与印比生扶合计后的力量，而不是某一个十神名称。`
        : weak
          ? `核心性格上，日主${chart.analysis.strength.level}，对环境与他人反应更敏感，行动前往往先衡量支持是否足够。判断依据是月令与通根未能充分扶起日主。`
          : `核心性格上，日主接近中和，进退相对均衡，既能坚持己见，也能根据条件调整。`
    },
    {
      themeKey: "ps-think",
      evidence: [`印星${yin}`, `食伤${shi}`],
      text: yin + shi >= 2
        ? (yin >= shi
          ? `思维方式偏吸收与归纳。印星力量不少于食伤，理解往往先于表达，适合把材料消化后再给出判断。`
          : `思维方式偏输出与联想。食伤不少于印星，想法形成后较愿意说出来或做成具体步骤。`)
        : `印星与食伤都不突出，思维方式更多跟随日主旺衰：有力则自行决断，力弱则更多参考外部框架。`
    },
    {
      themeKey: "ps-act",
      evidence: [`比劫${peer}`, `官杀${guan}`],
      text: revealed(chart, ["正官", "七杀"]) && weak
        ? `行为特点上，官杀透出而日主偏弱，面对规范或压力时会反复权衡后果，出手偏谨慎。`
        : strong
          ? `行为特点上，日主有力，处事较主动，合作时也希望保有主导，需要留意节奏是否过急。`
          : `行为特点上，先观察局势再决定是否出手，不轻易被场面推动。`
    },
    {
      themeKey: "ps-advantage",
      evidence: [chart.analysis.strength.rooted ? "日主通根" : "日主根气有限", `食伤${shi}`],
      text: chart.analysis.strength.rooted && shi > 0 && strong
        ? `主要优势在于日主通根又能泄秀，想法较容易落成具体成果。`
        : chart.analysis.strength.rooted
          ? `主要优势在于日主通根，遇压时较能稳住，不容易被一时得失打乱。`
          : `主要优势更多来自印星或官星的承接：能按规则完成事务，学习吸收也相对稳定。`
    },
    {
      themeKey: "ps-short",
      evidence: [`旺衰${chart.analysis.strength.level}`],
      text: strong
        ? `潜在不足是气势偏旺时容易坚持己见，忽略缓冲。这是力量结构带来的倾向，不是不可改变的人格结论。`
        : weak
          ? `潜在不足是日主偏弱时，压力下容易犹豫，或过度依赖外部支持。`
          : `潜在不足并不集中在单一方向，更多取决于具体事务中财官食伤哪一条线被引动。`
    }
  ];
  return filterParagraphs(candidates, usedThemes, usedTexts);
}

function domainParagraphs(profile: BaziProfile, chart: Omit<BaziChartResult, "report">, usedThemes: Set<string>, usedTexts: Set<string>) {
  const yin = godCount(chart, ["正印", "偏印"]);
  const shi = godCount(chart, ["食神", "伤官"]);
  const cai = godCount(chart, ["正财", "偏财"]);
  const guan = godCount(chart, ["正官", "七杀"]);
  const peer = godCount(chart, ["比肩", "劫财"]);
  const weak = chart.analysis.strength.level.includes("弱");
  const strong = chart.analysis.strength.level.includes("旺");
  const dayChong = chart.analysis.structure.keyRelations.some((item) => item.type === "冲" && item.pillars.includes("日柱"));
  const yearMonthHit = chart.analysis.structure.keyRelations.some((item) => item.pillars.includes("月柱") || item.pillars.includes("年柱"));
  const male = profile.gender === "male";
  const spouse = male ? cai : guan;
  const blocks: Array<{ id: string; title: string; paragraphs: string[] }> = [];

  const study = filterParagraphs([{
    themeKey: "study-main",
    evidence: yin + shi + guan > 0 ? [`印${yin}`, `食伤${shi}`, `官${guan}`] : [],
    text: yin && shi
      ? `学业上既能吸收现成体系，也能把理解转成表达或技艺。印星主吸收，食伤主输出，两者同见时，学习效果取决于日主能否同时承担这两头。`
      : yin
        ? `学业更依赖系统吸收与反复消化，适合按部就班推进。印星有根或透出时，理解力来得稳，但输出可能偏慢。`
        : shi
          ? `学业更依赖动手、表达与问题牵引，纯记忆路径未必最顺。食伤主发挥，成绩往往跟能否把理解说清楚、做出来有关。`
          : ""
  }], usedThemes, usedTexts);
  if (study.length) blocks.push({ id: "study", title: "学业", paragraphs: study });

  const career = filterParagraphs([{
    themeKey: "career-main",
    evidence: [`官杀${guan}`, `食伤${shi}`, chart.analysis.pattern.conclusion],
    coreImpact: true,
    text: revealed(chart, ["正官", "七杀"]) && (strong || yin > 0)
      ? `事业上较能进入有规范、有责任的事务，发挥方式偏承担与裁断。官杀透出而日主或印星能够承接时，规则本身可以成为助力。`
      : revealed(chart, ["食神", "伤官"])
        ? `事业发挥更靠技艺、表达与把事情做出来，不宜只按单一职位名称去套。食伤主输出，适合看作品、方法和现场处理。`
        : `事业路径更看日主能否任财官。原局没有特别突出的官杀或食伤主线时，先观察能力落点，不指定具体职业。`
  }], usedThemes, usedTexts);
  if (career.length) blocks.push({ id: "career", title: "事业", paragraphs: career });

  const wealth = filterParagraphs([{
    themeKey: "wealth-main",
    evidence: [`财星${cai}`, `比劫${peer}`, `旺衰${chart.analysis.strength.level}`],
    coreImpact: true,
    text: cai === 0
      ? `原局财星不显，求财更依赖岁运引出，不宜写成无财或必贫。财星不现只说明原局这条线不显，不代表现实中没有收支。`
      : weak
        ? `财星出现而日主偏弱，能见机会，但任财之力需要印比或岁运补足。财多身弱时，重点在能否承担，而不是机会本身。`
        : peer >= 2
          ? `日主有力且比劫不弱，求财有行动力，也要防止分夺与冲动开支。比劫与财星同见时，合作边界需要事先划清。`
          : `财星与日主力量大致可配合，积累更看持续经营。正偏财若并见，再分辨稳定收入与流动机会哪一方更有根。`
  }], usedThemes, usedTexts);
  if (wealth.length) blocks.push({ id: "wealth", title: "财富", paragraphs: wealth });

  const love = filterParagraphs([{
    themeKey: "love-main",
    evidence: [`日支${chart.pillars.day.branch}`, male ? `财星${spouse}` : `官杀${spouse}`],
    coreImpact: true,
    text: dayChong
      ? `日支${chart.pillars.day.branch}为夫妻宫，又受到冲动，关系中变动感较强，相处需要更多确认与修复。宫位逢冲只说明易动，不断婚姻结果。`
      : spouse === 0
        ? `配偶星在原局不显，感情推进往往更看岁运。不据此断言迟婚或无缘，只说明原局这条线需要岁运来引。`
        : `配偶宫与配偶星可以合看，关系态度偏认真，但仍取决于双方经营。日主${chart.analysis.strength.level}，相处中的主导或依赖倾向也随旺衰而不同。`
  }], usedThemes, usedTexts);
  if (love.length) blocks.push({ id: "love", title: "感情婚姻", paragraphs: love });

  const family = filterParagraphs([{
    themeKey: "family-main",
    evidence: [`年柱${chart.pillars.year.stem}${chart.pillars.year.branch}`, `月柱${chart.pillars.month.stem}${chart.pillars.month.branch}`],
    text: yearMonthHit
      ? `年月柱卷入关键合冲，早年家庭互动更容易出现立场拉扯或责任分担。印星观察承接，财星观察现实责任，比劫观察同辈，只描述互动倾向。`
      : `年月提纲相对平稳，家庭互动更受体贴与责任分配影响，而非剧烈对冲。缺乏具体事件依据时，不推断家人际遇。`
  }], usedThemes, usedTexts);
  if (family.length) blocks.push({ id: "family", title: "家庭六亲", paragraphs: family });

  const sorted = [...chart.analysis.wuxingPower].sort((a, b) => b.power - a.power);
  const health = filterParagraphs([{
    themeKey: "health-main",
    evidence: [`最显${sorted[0].name}`, `气候${chart.analysis.climate}`],
    text: `健康只作传统五行倾向参考：${sorted[0].name}气较显，${sorted[sorted.length - 1].name}气相对不足，月令气候为${chart.analysis.climate}。这是文化取象，不是疾病判断；身体不适请寻求合格医疗意见。`
  }], usedThemes, usedTexts);
  if (health.length) blocks.push({ id: "health", title: "健康五行倾向", paragraphs: health });

  return blocks;
}

function usefulHit(chart: Omit<BaziChartResult, "report">, stem: string, branch: string) {
  const useful = `${chart.analysis.xiyong.yong}${chart.analysis.xiyong.xi}`;
  const avoid = chart.analysis.xiyong.ji;
  const stemEl = STEM_META[stem].elementName;
  const branchEl = BRANCH_META[branch].elementName;
  return {
    stemEl,
    branchEl,
    favorable: useful.includes(stemEl) || useful.includes(branchEl),
    unfavorable: avoid.includes(stemEl) || avoid.includes(branchEl)
  };
}

function luckFocusText(god: TenGodName | "未知") {
  if (god === "正官" || god === "七杀") return "责任、考核与职位压力";
  if (god === "正财" || god === "偏财") return "求财方式与资源调度";
  if (god === "食神" || god === "伤官") return "技能输出与表达变动";
  if (god === "正印" || god === "偏印") return "学习承接与文书支持";
  if (god === "比肩" || god === "劫财") return "同辈合作与自主争夺";
  return "原局主题的再分配";
}

function buildDayunReports(chart: Omit<BaziChartResult, "report">): DayunReport[] {
  return chart.dayun.map((stage) => {
    const god = tenGod(chart.pillars.day.stem, stage.stem);
    const hit = usefulHit(chart, stage.stem, stage.branch);
    const natal = stage.natalRelation || "";
    const focus = stage.weight === "focus";
    const mild = stage.weight === "mild";
    const relationSentence = natal.includes("未见直接")
      ? `此运与原局没有直接冲合刑会，变化主要来自${stage.stem}${god}与${stage.branch}本气进入十年背景。`
      : natal;
    const firstHit = relationSentence.split("。").map((item) => item.trim()).filter(Boolean)[0] || "";
    let conclusion = "";
    const paragraphs: string[] = [];
    if (mild) {
      conclusion = firstHit && !relationSentence.includes("未见直接")
        ? `大运${stage.ganzhi}牵动较少，主要见到${firstHit}。`
        : `大运${stage.ganzhi}对原局牵动较少，十年主题推进相对平缓。`;
      paragraphs.push(`${stage.startYear}至${stage.endYear}行${stage.ganzhi}。${relationSentence}天干${stage.stem}对日主为${god}，这一阶段更像原局节奏的延续。`);
    } else if (focus) {
      conclusion = firstHit
        ? `大运${stage.ganzhi}首先作用于原局：${firstHit}。`
        : `大运${stage.ganzhi}与原局作用明显，${luckFocusText(god)}会被重新提起。`;
      paragraphs.push(`${stage.startYear}至${stage.endYear}行${stage.ganzhi}。${relationSentence}`);
      paragraphs.push(`天干${stage.stem}为${god}，地支${stage.branch}属${hit.branchEl}。${hit.favorable ? `${hit.stemEl}${hit.branchEl}与当前喜用同向，这十年较容易把原局可用之点落到${luckFocusText(god)}。` : hit.unfavorable ? `${hit.stemEl}${hit.branchEl}贴近忌神倾向，原局紧处更容易在${luckFocusText(god)}上被放大。` : `这步运的重点是它实际冲动或会合了哪一组原局干支，再观察${luckFocusText(god)}。`}`);
    } else {
      conclusion = firstHit && !relationSentence.includes("未见直接")
        ? `大运${stage.ganzhi}与原局有承接：${firstHit}。`
        : `大运${stage.ganzhi}与原局有承接或牵动，变化幅度中等。`;
      paragraphs.push(`${stage.startYear}至${stage.endYear}行${stage.ganzhi}。${relationSentence}天干十神为${god}，十年里${luckFocusText(god)}会比其他主题更显。`);
    }
    const body = uniqueSentences(paragraphs);
    return {
      id: stage.id,
      ganzhi: stage.ganzhi,
      startAgeText: stage.startAgeText,
      startYear: stage.startYear,
      endYear: stage.endYear,
      stemTenGod: String(stage.stemTenGod),
      weight: stage.weight,
      conclusion,
      evidence: [natal].filter(Boolean),
      analysis: body,
      paragraphs: body,
      ruleIds: [focus ? "DY-FOCUS-001" : "DY-MILD-001"]
    };
  });
}

function yearStage(chart: Omit<BaziChartResult, "report">, year: number): DayunStage | null {
  return chart.dayun.find((item) => year >= item.startYear && year <= item.endYear) || null;
}

function uniqueRelations(relations: GanzhiRelation[]) {
  const seen = new Set<string>();
  return relations.filter((item) => {
    const key = item.detail;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function analyzeLiunianYear(chart: Omit<BaziChartResult, "report">, year: number): LiunianReport {
  const ganzhi = yearGanzhiByLichun(year);
  const stem = ganzhi[0];
  const branch = ganzhi[1];
  const stage = yearStage(chart, year);
  const natal = visible(chart).map((item) => ({ label: item.label, stem: item.stem, branch: item.branch }));
  const extra = [
    ...natal,
    ...(stage ? [{ label: "大运", stem: stage.stem, branch: stage.branch }] : []),
    { label: "流年", stem, branch }
  ];
  const relations = uniqueRelations(relationsInvolving(analyzeRelations(extra), ["流年"]));
  const god = tenGod(chart.pillars.day.stem, stem);
  const branchGod = tenGod(chart.pillars.day.stem, mainHiddenStem(branch));
  const hit = usefulHit(chart, stem, branch);
  const chongDay = relations.some((item) => item.type === "冲" && item.pillars.includes("日柱"));
  const chongMonth = relations.some((item) => item.type === "冲" && item.pillars.includes("月柱"));
  const heDay = relations.some((item) => (item.type === "合" || item.type === "半合") && item.pillars.includes("日柱"));
  const xing = relations.some((item) => item.type === "刑");
  const relationLine = relations.length
    ? relations.slice(0, 3).map((item) => item.detail.replace(/合而不化，只作合绊，不作化气。/g, "合而不化。").replace(/。$/, "")).join("；") + "。"
    : `${ganzhi}与原局、大运未见直接冲合刑会。`;

  const career = god === "正官" || god === "七杀"
    ? `${year}年天干${stem}为${god}，事业上责任与考核意味更明显，宜把原局官杀主题放到具体事务中看。`
    : god === "食神" || god === "伤官"
      ? `${year}年天干${stem}为${god}，适合把技能与表达推到台前，变动来自输出而非单纯职位名称。`
      : god === "正印" || god === "偏印"
        ? `${year}年天干${stem}为${god}，事业上更利学习、文书与承接支持，推进速度未必最快。`
        : god === "比肩" || god === "劫财"
          ? `${year}年天干${stem}为${god}，事业合作与主导权需要事先说清，不宜默认利益一致。`
          : `${year}年天干${stem}为${god}，事业节奏随${hit.stemEl}气与原局配合而调整。`;

  const wealth = god === "正财" || god === "偏财"
    ? `${year}年天干${stem}为${god}，求财机会较显，但仍以日主能否任财为前提。`
    : god === "比肩" || god === "劫财"
      ? `${year}年地支${branch}本气为${branchGod}，财线不由天干单独决定，先看合作分利是否牵动原局财星。`
      : branchGod === "正财" || branchGod === "偏财"
        ? `${year}年地支${branch}本气为${branchGod}，财线由地支引出，重点看能否落实到具体收支安排。`
        : `${year}年天干${stem}不为财星，财线需看地支${branch}是否引动原局财星。`;

  const loveFamily = chongDay
    ? `${year}年地支${branch}冲动日支，感情与家宅安排容易出现变动，宜先沟通再调整。`
    : heDay
      ? `${year}年与日支相合，关系与家宅议题更容易被提起，推进偏缓和，仍需看合而不化还是合化。`
      : chongMonth
        ? `${year}年冲动月令，家庭与职场节奏都可能被带动，先处理提纲上的变动。`
        : xing
          ? `${year}年见刑，人事摩擦多于突然对冲，宜把争执落到具体分工。`
          : `${year}年夫妻宫没有被流年直接冲开，感情与家庭重点仍在原局相处方式。`;

  const caution = chart.analysis.xiyong.uncertain
    ? `${year}年喜用本有分歧，岁运吉凶不宜单线论定。`
    : hit.favorable
      ? `${year}年${hit.stemEl}${hit.branchEl}与喜用方向有交集，可顺势推进原局已有优势。`
      : `${year}年需留意${hit.stemEl}${branch}气是否加重原局忌神或冲动。`;

  const paragraphs = uniqueSentences([
    `${year}年立春后干支为${ganzhi}，属${stage ? `大运${stage.ganzhi}` : "起运前后"}。流年天干十神为${god}，地支本气十神为${branchGod}。`,
    relationLine,
    career,
    wealth,
    loveFamily,
    caution
  ]);

  return {
    year,
    ganzhi,
    stemTenGod: String(god),
    dayunGanzhi: stage?.ganzhi || "未入运",
    relations: relations.map((item) => item.detail),
    career,
    wealth,
    loveFamily,
    caution,
    analysis: paragraphs,
    paragraphs,
    ruleIds: [`LN-${year}-001`, chongDay ? `LN-${year}-CHONG` : `LN-${year}-PING`]
  };
}

export function generateBaziReport(profile: BaziProfile, chart: Omit<BaziChartResult, "report">): BaziReport {
  const usedThemes = new Set<string>();
  const usedTexts = new Set<string>();
  const brief = briefOverview(chart);
  const analysisParagraphs = filterParagraphs([
    { themeKey: "strength-all", evidence: chart.analysis.strength.evidence, coreImpact: true, text: strengthParagraph(chart) },
    { themeKey: "wuxing-all", evidence: chart.analysis.wuxingPower.map((item) => item.note), coreImpact: true, text: wuxingParagraph(chart) },
    { themeKey: "relations-all", evidence: chart.analysis.structure.keyRelations.map((item) => item.detail).concat(["结构关系筛选"]), coreImpact: true, text: relationParagraph(chart) },
    { themeKey: "pattern-all", evidence: chart.analysis.pattern.evidence, coreImpact: true, text: patternParagraph(chart) },
    { themeKey: "xiyong-all", evidence: chart.analysis.xiyong.evidence, coreImpact: true, text: xiyongParagraph(chart) }
  ], usedThemes, usedTexts);

  const personality = personalityParagraphs(chart, usedThemes, usedTexts);
  const domains = domainParagraphs(profile, chart, usedThemes, usedTexts);
  const dayunReports = buildDayunReports(chart);
  const currentYear = new Date().getFullYear();
  const liunian = Array.from({ length: 11 }, (_, index) => analyzeLiunianYear(chart, currentYear + index));
  const patternLabel = chart.analysis.pattern.established ? chart.analysis.pattern.name : chart.analysis.pattern.status;

  const chapters: ReportChapter[] = [
    chapter("01", "命盘总览", brief, [brief], ["OV-CORE-001"]),
    chapter("02", "命局解析", analysisParagraphs[0] || brief, analysisParagraphs, ["ST-CORE-001", "WX-CORE-001", "JG-CORE-001", "PT-CORE-001", "XY-CORE-001"]),
    chapter("03", "性格与个人特征", personality[0] || "性格判断依据不足，暂不展开。", personality, ["PS-CORE-001"]),
    chapter("04", "人生关键领域", domains[0]?.paragraphs[0] || "人事领域依据不足，暂不展开。", domains.flatMap((item) => item.paragraphs), ["DM-CAREER-001"]),
    chapter("05", "大运与人生阶段", chart.dayunNote, [chart.dayunNote, "以下按每步大运与原局的实际冲合刑会分别说明，作用明显者详写，变化平缓者从简。"], ["DY-CORE-001"]),
    chapter("06", "当前及未来流年", `${currentYear}年起逐年独立计算。`, [`流年从${currentYear}年起逐年按原局与所属大运重算，只展开当年真正被引动的事业、财富与感情倾向。`], ["LN-CORE-001"])
  ];

  return {
    algorithmVersion: BAZI_ALGORITHM_VERSION,
    ruleSetVersion: BAZI_RULE_SET_VERSION,
    chapters,
    overview: {
      solarText: chart.solarText,
      lunarText: chart.lunarText,
      shichenText: formatShichen(profile.shichen, chart.hourUnknown),
      placeText: formatBirthplace(profile.location),
      genderText: genderText(profile.gender),
      shengxiao: chart.shengxiao,
      dayMaster: chart.dayMaster,
      dayMasterElement: STEM_META[chart.pillars.day.stem].elementName,
      dayMasterYinYang: chart.dayMasterYinYang === "yang" ? "阳" : "阴",
      strengthLevel: chart.analysis.strength.level,
      pattern: patternLabel,
      structure: chart.analysis.structure.summary,
      xiyong: chart.analysis.xiyong.yong,
      highlight: brief,
      brief
    },
    personality: [{
      id: "personality",
      title: "性格与个人特征",
      items: personality.map((text, index) => ({
        ruleId: `PS-${index + 1}`,
        domain: "personality" as const,
        priority: "high" as const,
        themeKey: `ps-${index + 1}`,
        title: "性格与个人特征",
        conclusion: text,
        paragraphs: [text],
        evidence: [text],
        analysis: [text],
        caution: []
      }))
    }],
    domains: domains.map((item) => ({
      id: item.id,
      title: item.title,
      items: item.paragraphs.map((text, index) => ({
        ruleId: `DM-${item.id}-${index + 1}`,
        domain: item.id as "study" | "career" | "wealth" | "love" | "family" | "health",
        priority: "high" as const,
        themeKey: `${item.id}-${index + 1}`,
        title: item.title,
        conclusion: text,
        paragraphs: [text],
        evidence: [text],
        analysis: [text],
        caution: []
      }))
    })),
    dayun: dayunReports,
    liunian,
    summary: [],
    disclaimer: REPORT_DISCLAIMER,
    limitations: [
      chart.hourUnknown ? "出生时辰不详，时柱未提供。" : "时柱已按所选时辰排出。",
      "本系统不做真太阳时分钟校正。"
    ]
  };
}

export function reportPlainText(report: BaziReport) {
  return report.chapters.map((item) => `${item.id} ${item.title}\n${item.lead}\n${item.paragraphs.join("\n")}`).join("\n\n");
}
