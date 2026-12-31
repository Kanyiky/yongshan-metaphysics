/**
 * 第四层：报告生成。组织六大章节，流年逐年独立计算。
 */
import { BRANCH_META, STEM_META, analyzeRelations, formatShichen, mainHiddenStem, tenGod } from "./core";
import { yearGanzhiByLichun } from "./calendar";
import { collectMatchedRules, dedupeRules, selectForDisplay } from "./filter-engine";
import { formatBirthplace } from "./location";
import { BAZI_ALGORITHM_VERSION, BAZI_RULE_SET_VERSION } from "./rules";
import type { RuleContext } from "./rules-db/index";
import type {
  BaziChartResult,
  BaziPillar,
  BaziProfile,
  BaziReport,
  DayunReport,
  DayunStage,
  LiunianReport,
  RenderedRule,
  ReportBlock,
  ReportChapter
} from "./types";

export const REPORT_DISCLAIMER =
  "以上内容依据传统子平八字规则整理，仅供传统文化研究参考，不构成对现实事件的确定性预测，亦不提供医疗、法律或投资建议。";

function genderText(gender: BaziProfile["gender"]) {
  if (gender === "male") return "男";
  if (gender === "female") return "女";
  return "未选择";
}

function visible(chart: Omit<BaziChartResult, "report">) {
  return [chart.pillars.year, chart.pillars.month, chart.pillars.day, chart.pillars.hour].filter((item): item is BaziPillar => Boolean(item));
}

function relationText(pillars: Array<{ label: string; stem: string; branch: string }>) {
  return analyzeRelations(pillars).map((item) => item.detail);
}

function luckTone(chart: Omit<BaziChartResult, "report">, stem: string, branch: string) {
  const dayStem = chart.pillars.day.stem;
  const god = tenGod(dayStem, stem);
  const useful = `${chart.analysis.xiyong.yong}${chart.analysis.xiyong.xi}`;
  const element = STEM_META[stem].elementName;
  const branchElement = BRANCH_META[branch].elementName;
  const favorable = useful.includes(element) || useful.includes(branchElement);
  return { god, element, branchElement, favorable };
}

function buildDayunReports(chart: Omit<BaziChartResult, "report">): DayunReport[] {
  const natal = visible(chart).map((item) => ({ label: item.label, stem: item.stem, branch: item.branch }));
  return chart.dayun.map((stage) => {
    const extra = [
      { label: "大运", stem: stage.stem, branch: stage.branch }
    ];
    const relations = relationText([...natal, ...extra]).filter((item) => item.includes("大运") || item.includes(stage.branch) || item.includes(stage.stem));
    const tone = luckTone(chart, stage.stem, stage.branch);
    const focus = stage.weight === "focus";
    const conclusion = focus
      ? `大运${stage.ganzhi}与原局发生较明显的合冲或并见，这一阶段原局主题会被重新提起。`
      : stage.weight === "normal"
        ? `大运${stage.ganzhi}对原局有承接或牵动，变化幅度中等。`
        : `大运${stage.ganzhi}与原局牵动较少，阶段变化相对平缓。`;
    const analysis = [
      `天干${stage.stem}对日主为${tone.god}，地支${stage.branch}属${tone.branchElement}。`,
      tone.favorable
        ? `此运五行与当前喜用方向有交集，原局优势较容易被引出。`
        : `此运五行未直接落入当前喜用主线，重点观察它冲动了原局哪一组干支。`,
      relations[0] || `大运${stage.ganzhi}与原局未见必须单列的冲合。`
    ];
    if (focus) {
      analysis.push(`因与原局作用明显，本运详看${tone.god}被加强后，事业、财用或关系哪一条线更先被触动。`);
    }
    return {
      id: stage.id,
      ganzhi: stage.ganzhi,
      startAgeText: stage.startAgeText,
      startYear: stage.startYear,
      endYear: stage.endYear,
      stemTenGod: String(stage.stemTenGod),
      weight: stage.weight,
      conclusion,
      evidence: [
        `${stage.startYear}–${stage.endYear}，${stage.startAgeText}。`,
        ...relations.slice(0, focus ? 4 : 2)
      ],
      analysis,
      ruleIds: [focus ? "DY-FOCUS-001" : "DY-MILD-001"]
    };
  });
}

function yearStage(chart: Omit<BaziChartResult, "report">, year: number): DayunStage | null {
  return chart.dayun.find((item) => year >= item.startYear && year <= item.endYear) || null;
}

export function analyzeLiunianYear(chart: Omit<BaziChartResult, "report">, year: number): LiunianReport {
  const ganzhi = yearGanzhiByLichun(year);
  const stem = ganzhi[0];
  const branch = ganzhi[1];
  const stage = yearStage(chart, year);
  const natal = visible(chart).map((item) => ({ label: item.label, stem: item.stem, branch: item.branch }));
  const extra = [
    ...(stage ? [{ label: "大运", stem: stage.stem, branch: stage.branch }] : []),
    { label: "流年", stem, branch }
  ];
  const relations = relationText([...natal, ...extra]).filter((item) => item.includes("流年") || item.includes(branch) || item.includes(stem));
  const tone = luckTone(chart, stem, branch);
  const dayunTone = stage ? luckTone(chart, stage.stem, stage.branch) : null;
  const chongDay = relations.some((item) => item.includes("日柱") && item.includes("冲"));
  const heMonth = relations.some((item) => item.includes("月柱") && item.includes("合"));
  const career = tone.god === "正官" || tone.god === "七杀"
    ? `${year}年天干为${tone.god}，事业责任与考核意味更明显，宜把原局官杀主题放到具体事务中看。`
    : tone.god === "食神" || tone.god === "伤官"
      ? `${year}年食伤主事，适合把技能与表达推到台前，变动来自输出而非单纯职位名称。`
      : `${year}年主十神为${tone.god}，事业节奏随${tone.element}气与原局配合而调整。`;
  const wealth = tone.god === "正财" || tone.god === "偏财"
    ? `${year}年财星透出，求财机会较显，但仍以日主能否任财为前提，不写具体数额。`
    : tone.god === "比肩" || tone.god === "劫财"
      ? `${year}年比劫气重，合作与分利需要事先划清边界。`
      : `${year}年财线不由流年天干单独决定，需看地支${branch}是否引动原局财星。`;
  const loveFamily = chongDay
    ? `${year}年地支${branch}冲动日支，感情与家宅安排容易出现变动，宜先沟通再调整。`
    : heMonth
      ? `${year}年与月令相合，家庭与人情往来增多，关系推进偏缓和。`
      : `${year}年夫妻宫与六亲线没有被流年直接冲开，重点仍在原局相处方式。`;
  const caution = chart.analysis.xiyong.uncertain
    ? `${year}年喜用本有分歧，岁运吉凶不宜单线论定。`
    : tone.favorable
      ? `${year}年五行与喜用有交集，可顺势推进原局已有优势。`
      : `${year}年需留意${tone.element}${branch}气是否加重原局忌神或冲动。`;

  const analysis = [
    `${year}年立春后干支为${ganzhi}，属${stage ? `大运${stage.ganzhi}` : "起运前后"}。`,
    `流年天干十神为${tone.god}，地支本气十神为${tenGod(chart.pillars.day.stem, mainHiddenStem(branch))}。`,
    dayunTone ? `所在大运天干为${dayunTone.god}，流年是在这一阶段背景上再加一年之气。` : "该年尚未进入排出的大运区间，先按原局与流年合看。",
    relations.slice(0, 3).join("") || `${ganzhi}与原局未见直接冲合，变化更多来自十神转换。`,
    career,
    wealth,
    loveFamily
  ];

  return {
    year,
    ganzhi,
    stemTenGod: String(tone.god),
    dayunGanzhi: stage?.ganzhi || "未入运",
    relations: relations.slice(0, 6),
    career,
    wealth,
    loveFamily,
    caution,
    analysis,
    ruleIds: [`LN-${year}-001`, chongDay ? `LN-${year}-CHONG` : `LN-${year}-PING`]
  };
}

function blocksFrom(rules: RenderedRule[], mapping: Array<{ id: string; title: string; domain: RenderedRule["domain"] }>): ReportBlock[] {
  return mapping
    .map((item) => ({
      id: item.id,
      title: item.title,
      items: rules.filter((rule) => rule.domain === item.domain)
    }))
    .filter((block) => block.items.length > 0);
}

function chapter(id: string, title: string, rules: RenderedRule[], extraAnalysis: string[] = []): ReportChapter {
  const core = rules.find((item) => item.priority === "core") || rules[0];
  return {
    id,
    title,
    conclusion: core?.conclusion || title,
    evidence: rules.flatMap((item) => item.evidence).slice(0, 8),
    theory: [`规则集 ${BAZI_RULE_SET_VERSION}`],
    analysis: [...rules.flatMap((item) => item.analysis), ...extraAnalysis].slice(0, 12),
    relations: rules.map((item) => item.ruleId),
    blocks: [{ id, title, items: rules }]
  };
}

export function generateBaziReport(profile: BaziProfile, chart: Omit<BaziChartResult, "report">): BaziReport {
  const usedThemes = new Set<string>();
  const ctx: RuleContext = { profile, chart: chart as RuleContext["chart"], analysis: chart.analysis, usedThemes };
  const matched = collectMatchedRules(ctx);
  const overviewRules = selectForDisplay(dedupeRules(matched.filter((item) => item.domain === "overview"), usedThemes));
  const deepRules = selectForDisplay(dedupeRules(matched.filter((item) => ["strength", "structure", "pattern", "wuxing", "xiyong"].includes(item.domain)), usedThemes));
  const personality = selectForDisplay(dedupeRules(matched.filter((item) => item.domain === "personality"), usedThemes));
  const domainItems = selectForDisplay(dedupeRules(matched.filter((item) => ["study", "career", "wealth", "love", "family", "health"].includes(item.domain)), usedThemes));
  const dayunReports = buildDayunReports(chart);
  const currentYear = new Date().getFullYear();
  const liunian = Array.from({ length: 11 }, (_, index) => analyzeLiunianYear(chart, currentYear + index));

  const highlight = chart.analysis.structure.keyRelations[0]?.detail
    || chart.analysis.pattern.conclusion
    || chart.analysis.strength.conclusion;

  const personalityBlocks = blocksFrom(personality, [
    { id: "core", title: "核心性格", domain: "personality" }
  ]);
  const domainBlocks = blocksFrom(domainItems, [
    { id: "study", title: "学业与学习", domain: "study" },
    { id: "career", title: "事业与职业", domain: "career" },
    { id: "wealth", title: "财富与财运", domain: "wealth" },
    { id: "love", title: "感情与婚姻", domain: "love" },
    { id: "family", title: "家庭与六亲", domain: "family" },
    { id: "health", title: "健康与五行倾向", domain: "health" }
  ]);

  const chapters: ReportChapter[] = [
    chapter("01", "命盘总览", overviewRules),
    chapter("02", "命局深度解析", deepRules),
    chapter("03", "性格与个人特征", personality),
    chapter("04", "人生关键领域", domainItems),
    chapter("05", "大运与人生阶段", matched.filter((item) => item.domain === "dayun"), dayunReports.map((item) => item.conclusion)),
    chapter("06", "当前及未来流年", matched.filter((item) => item.domain === "liunian"), [liunian[0]?.analysis[0] || ""])
  ];

  const summary = [
    `日主${chart.dayMaster}，旺衰为${chart.analysis.strength.level}。`,
    chart.analysis.pattern.established ? `格局取${chart.analysis.pattern.name}。` : `格局状态为${chart.analysis.pattern.status}。`,
    chart.analysis.xiyong.uncertain ? chart.analysis.xiyong.conflictNote : `喜用取向：${chart.analysis.xiyong.yong}。`,
    chart.analysis.structure.contradiction,
    `当前可读大运为${chart.dayun.find((item) => item.status === "current")?.ganzhi || chart.dayun[0]?.ganzhi}。`,
    `流年从 ${currentYear} 年起逐年独立列出，可切换未来十年。`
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
      structure: chart.analysis.structure.summary,
      xiyong: chart.analysis.xiyong.yong,
      highlight
    },
    personality: personalityBlocks.length ? personalityBlocks : [{ id: "personality", title: "性格与个人特征", items: personality }],
    domains: domainBlocks,
    dayun: dayunReports,
    liunian,
    summary,
    disclaimer: REPORT_DISCLAIMER,
    limitations: [
      chart.hourUnknown ? "出生时辰不详，时柱未提供。" : "时柱已按所选时辰排出。",
      "本系统不做真太阳时分钟校正。"
    ]
  };
}

export function reportPlainText(report: BaziReport) {
  return report.chapters.map((item) => `${item.id} ${item.title}\n${item.conclusion}`).join("\n\n");
}
