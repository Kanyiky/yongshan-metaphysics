import {
  dayMasterKnowledge,
  knowledgeById,
  tenGodKnowledge
} from "../../data/bazi/knowledge";
import { BRANCH_META, STEM_META, WUXING_META, formatShichen, tenGod } from "./core";
import { formatBirthplace } from "./location";
import {
  detectSanheAndBanhe,
  detectSanhui,
  detectStemShengKe,
  elementName,
  hiddenElementCounts,
  seasonalState,
  twelveStage,
  weightedHiddenScore
} from "./lookups";
import { BAZI_ALGORITHM_VERSION, BAZI_RULE_VERSION, PENDING_RULES } from "./rules";
import type {
  BaziChartResult,
  BaziPillar,
  BaziProfile,
  TenGodName,
  WuXing
} from "./types";

export type ImplementationStatus = "已实现" | "部分实现" | "尚未实现";

export type DisplayPillar = BaziPillar & {
  twelveStage: string;
};

export type BaziDisplayModel = {
  demoNote: string;
  hourUnknown: boolean;
  pillars: {
    year: DisplayPillar;
    month: DisplayPillar;
    day: DisplayPillar;
    hour: DisplayPillar | null;
  };
  overview: {
    name: string;
    dateText: string;
    timeText: string;
    placeText: string;
    genderText: string;
    dayMaster: string;
    coreFeature: string;
    currentDayun: string;
    currentLiunian: string;
  };
  wuxingRows: Array<{
    key: WuXing;
    name: string;
    surface: number;
    hidden: number;
    reference: string;
    seasonal: string;
    stems: string[];
    branches: string[];
    hiddenSources: string[];
    generate: string;
    restrain: string;
    generatedBy: string;
    restrainedBy: string;
    influence: string;
    evidence: string;
  }>;
  tenGods: Array<{
    name: Exclude<TenGodName, "日主">;
    count: number;
    positions: string[];
    revealed: string[];
    hidden: string[];
    relations: string[];
    detail: string[];
  }>;
  strength: {
    conclusion: string;
    items: Array<{ label: string; value: string }>;
    evidence: string[];
  };
  pattern: {
    name: string;
    status: string;
    evidence: string[];
    monthRelation: string;
    factors: string[];
    special: string;
  };
  relations: Array<{
    scope: "天干" | "地支";
    type: string;
    members: string[];
    pillars: string[];
    condition: string;
    influence: string;
    detail: string;
  }>;
  xiyong: {
    layers: Array<{
      id: string;
      title: string;
      method: string;
      basis: string[];
      process: string[];
      direction: string;
      dispute: string;
    }>;
    conclusion: {
      yong: string;
      xi: string;
      ji: string;
      chou: string;
      xian: string;
      note: string;
    };
  };
  domains: Array<{
    id: string;
    title: string;
    conclusion: string;
    evidence: string[];
    explanation: string[];
    caution: string[];
    advice: string[];
  }>;
  summary: Array<{ title: string; body: string }>;
  rules: {
    algorithmVersion: string;
    ruleVersion: string;
    implemented: Array<{ name: string; status: ImplementationStatus; note: string }>;
    pending: typeof PENDING_RULES;
    historyNote: string;
    disclaimer: string;
  };
};

const DISCLAIMER =
  "本工具依据传统八字命理规则进行历法转换、命盘展示与传统文化分析。不同流派在部分计算及判断规则上可能存在差异。相关内容仅供传统文化研究参考，不构成对现实事件的确定性预测，亦不提供医疗、法律或投资建议。";

function genderText(gender: BaziProfile["gender"]) {
  if (gender === "male") return "男";
  if (gender === "female") return "女";
  return "未选择";
}

function visiblePillars(chart: BaziChartResult) {
  return [chart.pillars.year, chart.pillars.month, chart.pillars.day, chart.pillars.hour].filter(
    (item): item is BaziPillar => Boolean(item)
  );
}

function decoratePillar(pillar: BaziPillar, dayStem: string): DisplayPillar {
  return {
    ...pillar,
    twelveStage: twelveStage(dayStem, pillar.branch) || "—"
  };
}

function pillarLine(chart: BaziChartResult) {
  const hour = chart.pillars.hour
    ? `${chart.pillars.hour.stem}${chart.pillars.hour.branch}`
    : "未提供";
  return `年柱${chart.pillars.year.stem}${chart.pillars.year.branch}，月柱${chart.pillars.month.stem}${chart.pillars.month.branch}，日柱${chart.pillars.day.stem}${chart.pillars.day.branch}，时柱${hour}`;
}

function currentDayun(chart: BaziChartResult) {
  return chart.dayun.find((item) => item.status === "current") || chart.dayun[0] || null;
}

function currentLiunian(chart: BaziChartResult) {
  const stage = currentDayun(chart);
  const year = new Date().getFullYear();
  return stage?.liunian.find((item) => item.year === year) || stage?.liunian[0] || null;
}

function formatDate(profile: BaziProfile) {
  if (profile.year === "" || profile.month === "" || profile.day === "") return "未填写";
  if (profile.calendar === "lunar") {
    return `农历${profile.year}年${profile.leapMonth ? "闰" : ""}${profile.month}月${profile.day}日`;
  }
  return `公历${profile.year}年${profile.month}月${profile.day}日`;
}

function formatTime(profile: BaziProfile) {
  if (profile.hourUnknown) return "时辰不详，时柱未提供";
  return formatShichen(profile.shichen, profile.hourUnknown);
}

function godCount(chart: BaziChartResult, names: Array<Exclude<TenGodName, "日主">>) {
  return names.reduce((sum, name) => sum + (chart.tenGods.find((item) => item.name === name)?.count || 0), 0);
}

function rootsOfDayMaster(chart: BaziChartResult) {
  const dayElement = chart.dayMasterElement;
  return visiblePillars(chart).flatMap((pillar) =>
    pillar.hiddenStems
      .filter((hidden) => STEM_META[hidden.stem]?.element === dayElement)
      .map((hidden) => `${pillar.label}藏${hidden.stem}${hidden.role}`)
  );
}

function yinRoots(chart: BaziChartResult) {
  const dayElement = chart.dayMasterElement;
  const yinElement = (Object.keys(WUXING_META) as WuXing[]).find((key) => WUXING_META[key].generate === dayElement);
  if (!yinElement) return [];
  return visiblePillars(chart).flatMap((pillar) => {
    const hits: string[] = [];
    if (pillar.key !== "day" && STEM_META[pillar.stem]?.element === yinElement) {
      hits.push(`${pillar.label}天干${pillar.stem}`);
    }
    pillar.hiddenStems.forEach((hidden) => {
      if (STEM_META[hidden.stem]?.element === yinElement) hits.push(`${pillar.label}藏${hidden.stem}`);
    });
    return hits;
  });
}

export function buildDisplayModel(profile: BaziProfile, chart: BaziChartResult): BaziDisplayModel {
  const dayStem = chart.pillars.day.stem;
  const pillars = {
    year: decoratePillar(chart.pillars.year, dayStem),
    month: decoratePillar(chart.pillars.month, dayStem),
    day: decoratePillar(chart.pillars.day, dayStem),
    hour: chart.pillars.hour ? decoratePillar(chart.pillars.hour, dayStem) : null
  };
  const visible = visiblePillars(chart);
  const hourLimit = chart.hourUnknown
    ? "出生时辰不详，时柱未提供。凡依赖时柱的观察均标明资料缺失，不补造时柱。"
    : "时柱已随当前命盘列出。";
  const demoNote = chart.note || "演示数据，非真实排盘（13 项核心排盘规则待确认）";
  const dayun = currentDayun(chart);
  const liunian = currentLiunian(chart);
  const hiddenCounts = hiddenElementCounts(visible);
  const hiddenScores = weightedHiddenScore(visible);
  const monthBranch = chart.pillars.month.branch;
  const revealedStems = visible.filter((item) => item.key !== "day").map((item) => item.stem);

  const wuxingRows = chart.wuxing.map((item) => {
    const stems = visible.filter((pillar) => STEM_META[pillar.stem]?.element === item.key).map((pillar) => `${pillar.label}${pillar.stem}`);
    const branches = visible.filter((pillar) => BRANCH_META[pillar.branch]?.element === item.key).map((pillar) => `${pillar.label}${pillar.branch}`);
    const reference = (item.count + hiddenScores[item.key]).toFixed(1);
    return {
      key: item.key,
      name: item.name,
      surface: item.count,
      hidden: hiddenCounts[item.key].count,
      reference,
      seasonal: `${seasonalState(item.key, monthBranch)}（月令参考）`,
      stems,
      branches,
      hiddenSources: hiddenCounts[item.key].sources,
      generate: item.generate,
      restrain: item.restrain,
      generatedBy: item.generatedBy,
      restrainedBy: item.restrainedBy,
      influence: `${item.name}在当前可见柱中表层出现 ${item.count} 次。数量只说明出现次数，不直接等于旺衰。`,
      evidence: `表层来源：${item.sources.join("、") || "无"}。藏干来源：${hiddenCounts[item.key].sources.join("、") || "无"}。综合力量参考值按表层计数加藏干本气1、中气0.5、余气0.3 计算，仅供对照。`
    };
  });

  const tenGods = chart.tenGods.map((item) => {
    const revealed = item.positions.filter((pos) => pos.includes("天干"));
    const hidden = item.positions.filter((pos) => pos.includes("藏干"));
    const knowledge = tenGodKnowledge(item.name);
    return {
      name: item.name,
      count: item.count,
      positions: item.positions,
      revealed,
      hidden,
      relations: item.combinations,
      detail: [
        `位置：${item.positions.join("、") || (chart.hourUnknown ? "可见柱中未见；时柱未提供" : "未见")}。`,
        `透干：${revealed.join("、") || "未透出"}。藏干：${hidden.join("、") || "未见于藏干"}。`,
        item.relationToDayMaster,
        knowledge?.body || "",
        ...item.combinations
      ].filter(Boolean)
    };
  });

  const roots = rootsOfDayMaster(chart);
  const yin = yinRoots(chart);
  const peer = godCount(chart, ["比肩", "劫财"]);
  const drain = godCount(chart, ["食神", "伤官", "正财", "偏财", "正官", "七杀"]);
  const monthElement = BRANCH_META[monthBranch]?.elementName || "未知";
  const dayElementName = STEM_META[dayStem]?.elementName || "未知";
  const inSeason = BRANCH_META[monthBranch]?.element === chart.dayMasterElement;

  const strengthItems = [
    { label: "日主五行", value: `${dayStem}${dayElementName}` },
    { label: "月令得令", value: inSeason ? `月支${monthBranch}与日主同气，得令迹象可见` : `月支${monthBranch}属${monthElement}，与日主${dayElementName}不同气` },
    { label: "地支通根", value: roots.length ? roots.join("、") : "可见地支未见日主同类藏干" },
    { label: "印星生扶", value: yin.length ? yin.join("、") : "可见柱未见印星生扶" },
    { label: "比劫助力", value: peer ? `比肩劫财合计 ${peer} 处` : "可见柱未见比劫" },
    { label: "财官食伤克泄耗", value: drain ? `食伤财官合计 ${drain} 处` : "可见柱未见明显克泄耗" }
  ];

  const monthHidden = chart.pillars.month.hiddenStems;
  const monthMain = monthHidden[0];
  const monthMainGod = monthMain ? tenGod(dayStem, monthMain.stem) : "未知";
  const revealedMonth = monthHidden.filter((hidden) => revealedStems.includes(hidden.stem));

  const stemShengKe = detectStemShengKe(visible);
  const banhe = detectSanheAndBanhe(visible);
  const sanhui = detectSanhui(visible);

  const relations = [
    ...chart.relations.map((item) => ({
      scope: item.scope,
      type: item.type,
      members: item.members,
      pillars: item.pillars,
      condition: item.scope === "天干"
        ? "两柱天干相遇，且构成通行五合或相冲。"
        : "两柱或三柱地支相遇，且构成通行合冲刑害破会。",
      influence: "此处只记录成局事实。合化、刑冲是否有力，仍待旺衰与格局规则确认。",
      detail: item.detail
    })),
    ...stemShengKe.map((item) => ({
      scope: "天干" as const,
      type: item.kind,
      members: [item.from, item.to],
      pillars: [item.fromPillar, item.toPillar],
      condition: "按天干五行生克方向核对，不另作成败判断。",
      influence: item.kind === "生" ? "生者资生被生者，力量消长仍看月令。" : "克者制约被克者，是否太过仍看全局。",
      detail: item.detail
    })),
    ...banhe.filter((item) => item.kind !== "三合").map((item) => ({
      scope: "地支" as const,
      type: item.kind,
      members: item.members,
      pillars: item.pillars,
      condition: `${item.group}三合中见到两支。`,
      influence: "半合或拱合只说明组合条件出现，是否成化待确认。",
      detail: item.detail
    })),
    ...sanhui.filter((item) => !item.complete).map((item) => ({
      scope: "地支" as const,
      type: "三会未全",
      members: item.members,
      pillars: item.pillars,
      condition: `${item.group}三会尚未三支齐全。`,
      influence: "未全之会只作线索，不写成已成会局。",
      detail: item.detail
    }))
  ];

  const wood = chart.wuxing.find((item) => item.key === "wood")?.count || 0;
  const fire = chart.wuxing.find((item) => item.key === "fire")?.count || 0;
  const water = chart.wuxing.find((item) => item.key === "water")?.count || 0;
  const climateHint = ["巳", "午", "未"].includes(monthBranch)
    ? "月令偏暖，传统调候常先观察水润与金水流通。"
    : ["亥", "子", "丑"].includes(monthBranch)
      ? "月令偏寒，传统调候常先观察火暖与木火通明。"
      : "月令寒暖不极端，调候仍需结合全局燥湿。";

  const xiyongLayers = [
    {
      id: "01",
      title: "扶抑分析",
      method: "先看日主在月令、通根、印比与克泄耗中的位置，再讨论宜扶或宜抑。",
      basis: strengthItems.map((item) => `${item.label}：${item.value}`),
      process: [
        inSeason || roots.length ? "日主有得令或通根迹象，扶抑需同时观察克泄是否已经偏重。" : "日主未见明显得令，通根亦有限，扶抑需先核对印比是否出现。",
        "日主强弱判断体系仍待确认，此处只列出扶抑观察路径，不给出身强或身弱定论。"
      ],
      direction: "扶抑方向待旺衰规则确认后才能收束为唯一用神。",
      dispute: "月令为纲与量化计分两套体系尚未选定。"
    },
    {
      id: "02",
      title: "调候分析",
      method: "按月令寒暖燥湿，观察水火是否足以调节气候。",
      basis: [
        `月支${monthBranch}，表层火 ${fire}、水 ${water}。`,
        climateHint
      ],
      process: [
        "调候以出生月令寒暖为先，不以五行数量最多者直接作用神。",
        hourLimit
      ],
      direction: climateHint,
      dispute: "调候用神取用与扶抑用神可能不一致，规则确认前并列展示。"
    },
    {
      id: "03",
      title: "通关分析",
      method: "若两行对峙，观察是否有中间五行可以流通。",
      basis: chart.wuxing.map((item) => `${item.name}${item.count}：${item.generate}，${item.restrain}`),
      process: [
        wood && (chart.wuxing.find((item) => item.key === "earth")?.count || 0)
          ? "木土同现，传统上可观察火是否通关。"
          : "当前可见柱未形成必须单独强调的一组对峙，通关只作备用观察。",
        "通关是否成立，仍取决于双方旺衰。"
      ],
      direction: "通关五行仅在对峙成立且通关之神有力时讨论。",
      dispute: "旺衰规则未确认前，不把通关写成已取定的用神。"
    },
    {
      id: "04",
      title: "病药分析",
      method: "先找命局中过偏或交战的结构，再看有无对应制约或疏导。",
      basis: [
        chart.relations.length ? chart.relations.map((item) => item.detail).join("") : "当前演示命盘未检出合冲刑害破。",
        `十神克泄耗合计 ${drain} 处，印比生扶合计 ${peer + godCount(chart, ["正印", "偏印"])} 处。`
      ],
      process: [
        "病药法要求先定病之所在。强弱与格局未定时，只能列出可能的交战点。",
        hourLimit
      ],
      direction: "病药取用待格局与旺衰规则确认。",
      dispute: "同一交战点，不同流派可能取克、取化或取通关。"
    },
    {
      id: "05",
      title: "综合取用结论",
      method: "把扶抑、调候、通关、病药四层并列，不强行合并成唯一答案。",
      basis: [
        pillarLine(chart),
        `日主${chart.dayMaster}。`,
        demoNote
      ],
      process: [
        "四层观察已经列出各自依据。",
        "在 13 项核心规则确认前，综合取用不输出唯一用神、喜神、忌神名单。"
      ],
      direction: "综合方向：先核对月令与日主关系，再参调候寒暖，最后看干支有无交战。",
      dispute: "格局判断存在分歧 / 规则待确认。"
    }
  ];

  const hourText = chart.hourUnknown ? "时柱未提供" : `${chart.pillars.hour?.stem}${chart.pillars.hour?.branch}`;
  const godLine = chart.tenGods.filter((item) => item.count > 0).map((item) => `${item.name}${item.count}`).join("、") || "可见柱未见其他十神";

  const domains = [
    {
      id: "01",
      title: "性格与个人特质",
      conclusion: `以日主${chart.dayMaster}为观察中心，性格讨论只回到干支取象与十神分布，不写成固定人格标签。`,
      evidence: [`日干${dayStem}，日支${chart.pillars.day.branch}。`, `十神分布：${godLine}。`, hourLimit],
      explanation: [
        dayMasterKnowledge(dayStem)?.body || "",
        "透出的十神较藏干更容易成为日常表现的观察点，但仍需结合月令。"
      ],
      caution: ["演示命盘不能直接对应求测人性格。", "时柱未提供时，不推断时上心性。"],
      advice: ["先核对四柱与十神位置，再阅读传统取象。", "避免把单一十神写成全部性格。"]
    },
    {
      id: "02",
      title: "学业与学习能力",
      conclusion: "学业观察主要看印星、食伤与官星是否在可见柱中出现，以及它们与日主的位置关系。",
      evidence: [
        `印星：正印${godCount(chart, ["正印"])}、偏印${godCount(chart, ["偏印"])}。`,
        `食伤：食神${godCount(chart, ["食神"])}、伤官${godCount(chart, ["伤官"])}。`,
        hourLimit
      ],
      explanation: [
        "印星传统上关联吸收与承续，食伤关联表达与技艺。二者同现时只记录事实。",
        knowledgeById("god-zhengyin")?.body || ""
      ],
      caution: ["不把印星数量写成考试结果。", "月令边界未确认前，不以演示月柱判断早年学业环境。"],
      advice: ["阅读时对照印星与食伤所在柱位。", "若需深入，应等待真实排盘规则确认。"]
    },
    {
      id: "03",
      title: "事业与职业发展",
      conclusion: "事业观察看官杀、印星与食伤的配置，以及它们是否透干。当前只描述结构，不断职业种类。",
      evidence: [
        `官杀：正官${godCount(chart, ["正官"])}、七杀${godCount(chart, ["七杀"])}。`,
        `食伤：${godCount(chart, ["食神", "伤官"])} 处。`,
        hourLimit
      ],
      explanation: [
        "官星主规范与职位，食伤主技艺与输出。官杀并见时，传统上需再辨清浊。",
        knowledgeById("chart-god-combo")?.body || ""
      ],
      caution: ["不指定具体职业或升迁年份。", "大运尚未按真实规则排出，事业阶段不作岁运判断。"],
      advice: ["先看官杀是否透干、有无印星承接。", "把大运章节当作阅读结构，不当作履历预测。"]
    },
    {
      id: "04",
      title: "财运与财富结构",
      conclusion: "财富观察看财星是否出现、是否透干，以及比劫是否同见。不断具体数额或得失。",
      evidence: [
        `正财${godCount(chart, ["正财"])}、偏财${godCount(chart, ["偏财"])}。`,
        `比劫${peer} 处。`,
        hourLimit
      ],
      explanation: [
        "正财偏稳定经营，偏财偏流动机遇。财星逢比劫时，传统上有分财之说，是否成立仍待格局规则。",
        knowledgeById("god-zhengcai")?.body || ""
      ],
      caution: ["不提供投资建议。", "时柱未提供时，不讨论时上财库。"],
      advice: ["对照财星与比劫的柱位。", "把数量统计与旺衰判断分开阅读。"]
    },
    {
      id: "05",
      title: "感情与婚姻",
      conclusion: profile.gender === "male"
        ? "传统男命多以财星观察配偶星，日支为配偶宫。此处只列结构，不论婚期。"
        : profile.gender === "female"
          ? "传统女命多以官杀观察配偶星，日支为配偶宫。此处只列结构，不论婚期。"
          : "性别未选择时，配偶星取用无法按传统男女口径展开。",
      evidence: [
        `日支${chart.pillars.day.branch}，藏干${chart.pillars.day.hiddenStems.map((item) => item.stem).join("、")}。`,
        profile.gender === "male"
          ? `财星合计 ${godCount(chart, ["正财", "偏财"])} 处。`
          : `官杀合计 ${godCount(chart, ["正官", "七杀"])} 处。`,
        hourLimit
      ],
      explanation: [
        "配偶宫看日支，配偶星看财官。二者需要合看，不可只取其一。",
        chart.relations.filter((item) => item.pillars.includes("日柱")).map((item) => item.detail).join("") || "日支在当前命盘中未另见需要特别列出的合冲。"
      ],
      caution: ["不论具体婚恋事件。", "演示日柱不是求测人真实日柱。"],
      advice: ["先核对日支与配偶星是否同现。", "涉及时柱的晚景观察，时辰不详时一律从略。"]
    },
    {
      id: "06",
      title: "家庭与六亲",
      conclusion: "六亲观察按十神传统对应：印为母荫，财为父或妻财口径，比劫为兄弟，食伤官杀分属子女口径。只列对应，不作家宅断语。",
      evidence: [`十神分布：${godLine}。`, `年柱${chart.pillars.year.stem}${chart.pillars.year.branch}，月柱${chart.pillars.month.stem}${chart.pillars.month.branch}。`, hourLimit],
      explanation: [
        "年柱多看祖上与早年背景，月柱多看父母兄弟所在的提纲环境。真实年柱月柱仍待换年与节气规则确认。",
        "六亲吉凶需结合旺衰，当前停留在星曜是否出现。"
      ],
      caution: ["不推断家人际遇。", "演示年柱月柱不能当作真实家庭背景。"],
      advice: ["按柱位阅读六亲对应。", "规则确认后再讨论早年与提纲。"]
    },
    {
      id: "07",
      title: "健康与五行倾向",
      conclusion: "本章只提供传统五行文化中的偏枯观察，不作疾病诊断，也不提供医疗建议。",
      evidence: chart.wuxing.map((item) => `${item.name}表层 ${item.count}，藏干 ${hiddenCounts[item.key].count}`),
      explanation: [
        "传统上会观察五行是否过于集中或缺失，但这只是文化取象，不能对应具体病名。",
        chart.hourUnknown ? "时柱未提供，五行统计已排除时柱。" : "五行统计包含当前命盘可见四柱。"
      ],
      caution: ["严禁把本章当作诊疗依据。", "身体不适请寻求合格医疗专业意见。"],
      advice: ["把五行分布当作文化阅读材料。", "数量缺失不等于健康结论。"]
    },
    {
      id: "08",
      title: "人生阶段与晚年",
      conclusion: chart.hourUnknown
        ? "时柱未提供，晚年与时柱相关的观察无法展开。"
        : "人生阶段可按大运阅读结构浏览。当前大运干支为演示数据，不代表真实交运。",
      evidence: [
        dayun ? `当前演示大运 ${dayun.ganzhi}，${dayun.startYear}–${dayun.endYear}。` : "暂无大运阶段。",
        `时柱：${hourText}。`,
        hourLimit
      ],
      explanation: [
        "传统阅读把早年、中年、晚年分置于年月与日时，再叠加大运。起运规则未确认前，年龄只作界面演示。",
        knowledgeById("luck-hour-unknown")?.body || ""
      ],
      caution: ["不预测晚年具体事件。", "时辰不详时不补造时柱。"],
      advice: ["先确认时辰资料是否完整。", "把大运轴当作阶段阅读框架。"]
    }
  ];

  const summary = [
    { title: "命局核心特征", body: `${demoNote} 当前展示${pillarLine(chart)}。日主为${chart.dayMaster}。` },
    { title: "日主与结构", body: `日主${dayElementName}，月支${monthBranch}。${inSeason ? "月令与日主同气。" : "月令与日主不同气。"}通根：${roots.join("、") || "未见"}。` },
    { title: "主要优势", body: `可见生扶线索包括印星${yin.length ? "已出现" : "未明显出现"}、比劫 ${peer} 处。这些只说明结构线索，不写成现实优势保证。` },
    { title: "潜在不足", body: `克泄耗合计 ${drain} 处。干支关系 ${chart.relations.length} 条。是否构成命局之病，待旺衰规则确认。` },
    { title: "喜用神方向", body: "扶抑、调候、通关、病药四层已分列。规则确认前不指定唯一用神。" },
    { title: "事业与财富", body: `官杀 ${godCount(chart, ["正官", "七杀"])} 处，财星 ${godCount(chart, ["正财", "偏财"])} 处。只描述配置，不断职业与财数额。` },
    { title: "感情与家庭", body: `日支为${chart.pillars.day.branch}。六亲按十神传统对应阅读。演示柱不能当作真实家庭或婚恋结论。` },
    { title: "大运变化", body: chart.dayunNote },
    { title: "综合建议", body: "先核对出生资料与四柱表，再按五行、十神、旺衰依据、格局观察、干支关系、喜用分层阅读。时辰不详时接受三柱限制。全部内容仅供传统文化研究参考。" }
  ];

  return {
    demoNote,
    hourUnknown: chart.hourUnknown,
    pillars,
    overview: {
      name: profile.name || "未填写",
      dateText: formatDate(profile),
      timeText: formatTime(profile),
      placeText: formatBirthplace(profile.location),
      genderText: genderText(profile.gender),
      dayMaster: chart.dayMaster,
      coreFeature: `${dayElementName}日主，月令${monthBranch}，${chart.relations.length ? `见${chart.relations.length}条干支关系` : "未见突出合冲"}`,
      currentDayun: dayun ? `${dayun.ganzhi}（演示）` : "待确认",
      currentLiunian: liunian ? `${liunian.year} ${liunian.ganzhi}（演示）` : "待确认"
    },
    wuxingRows,
    tenGods,
    strength: {
      conclusion: "日主强弱判断体系仍待确认。以下分列得令、通根、印比与克泄耗依据，不给出身强或身弱定论。",
      items: strengthItems,
      evidence: [
        `日干${dayStem}属${dayElementName}。`,
        `月令参考：${dayElementName}在${monthBranch}月为${seasonalState(chart.dayMasterElement, monthBranch)}。`,
        hourLimit,
        knowledgeById("chart-strength")?.body || ""
      ]
    },
    pattern: {
      name: "格局判断存在分歧 / 规则待确认",
      status: "尚未给出格局名称或成破结论",
      evidence: [
        `月令本气${monthMain?.stem || "未知"}，对日主为${monthMainGod}。`,
        revealedMonth.length
          ? `月令藏干透出：${revealedMonth.map((item) => item.stem).join("、")}。`
          : "月令藏干未在年、月、时干透出。",
        hourLimit
      ],
      monthRelation: `月支${monthBranch}为提纲。月柱边界规则待确认，当前月柱属于演示命盘。`,
      factors: [
        "正格通常先看月令所藏是否透干。",
        "变格、从格、化气需另核旺衰与全局，条件不足时不硬套。",
        chart.relations.length ? `当前可见关系：${chart.relations.map((item) => item.type).join("、")}。` : "当前未见合冲刑害破。"
      ],
      special: "特殊格局条件尚未按已确认规则核验。条件不足或规则待确认时，保持「格局判断存在分歧 / 规则待确认」。"
    },
    relations,
    xiyong: {
      layers: xiyongLayers,
      conclusion: {
        yong: "待确认",
        xi: "待确认",
        ji: "待确认",
        chou: "待确认",
        xian: "待确认",
        note: "用神、喜神、忌神、仇神、闲神需在旺衰与格局规则确认后取定。当前标明规则边界，不编造唯一答案。"
      }
    },
    domains,
    summary,
    rules: {
      algorithmVersion: chart.algorithmVersion || BAZI_ALGORITHM_VERSION,
      ruleVersion: chart.ruleVersion || BAZI_RULE_VERSION,
      implemented: [
        { name: "六十甲子与纳音", status: "已实现", note: "查表稳定，可复核。" },
        { name: "藏干、十神、五行数量", status: "已实现", note: "时柱未知时严格排除时柱。" },
        { name: "公历农历校验与互换", status: "已实现", note: "只作历法换算，不参与年柱月柱边界。" },
        { name: "十二长生查表", status: "已实现", note: "按通行阴阳顺逆表，土随火。" },
        { name: "地支半合、三会核对", status: "已实现", note: "只记录组合事实，不论成化。" },
        { name: "四柱真实排盘", status: "尚未实现", note: "年柱、月柱、日柱、时柱边界规则待确认，当前输出演示命盘。" },
        { name: "真太阳时与出生地校正", status: "尚未实现", note: "页面可记录所选出生地；真太阳时换算仍待确认，当前排盘不按经度或均时差校正。" },
        { name: "大运顺逆与起运", status: "尚未实现", note: "时间轴为演示数据。" },
        { name: "日主旺衰定论", status: "部分实现", note: "已列出判断依据，未给出强弱势结论。" },
        { name: "格局命名与成破", status: "尚未实现", note: "页面标明格局判断存在分歧 / 规则待确认。" },
        { name: "喜用神唯一取定", status: "部分实现", note: "已分五层展示分析方法，五神名单待确认。" },
        { name: "人生领域解读", status: "部分实现", note: "按同一命盘与知识库组装，保持演示与时辰限制。" }
      ],
      pending: PENDING_RULES,
      historyNote: "保存命盘写入浏览器本地记录。旧记录只要仍含四柱结构即可重新打开；打开后按当前阅读结构展示，不改写原始保存内容。",
      disclaimer: DISCLAIMER
    }
  };
}

export { DISCLAIMER as BAZI_DISPLAY_DISCLAIMER };
