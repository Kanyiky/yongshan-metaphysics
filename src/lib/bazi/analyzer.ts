/**
 * 第二层：命理分析引擎。
 * 只根据第一层排出的真实命盘做定量与定性判断，不生成最终报告排版。
 */
import { BRANCH_META, HIDDEN_STEMS, STEM_META, WUXING_META, tenGod } from "./core";
import { seasonalState, twelveStage } from "./lookups";
import { isYangStem } from "./rules";
import type {
  BaziAnalysis,
  BaziPillar,
  BaziProfile,
  GanzhiRelation,
  KeyRelation,
  PatternAnalysis,
  StrengthAnalysis,
  StrengthLevel,
  StructureAnalysis,
  TenGodStat,
  WuXing,
  WuXingCount,
  WuXingPower,
  XiYongAnalysis,
  XiYongMethod
} from "./types";

const GENERATE: Record<WuXing, WuXing> = { wood: "fire", fire: "earth", earth: "metal", metal: "water", water: "wood" };
const RESTRAIN: Record<WuXing, WuXing> = { wood: "earth", fire: "metal", earth: "water", metal: "wood", water: "fire" };
const HIDDEN_WEIGHT = { 本气: 1, 中气: 0.5, 余气: 0.3 } as const;
const ELEMENT_NAME: Record<WuXing, string> = { wood: "木", fire: "火", earth: "土", metal: "金", water: "水" };

export type AnalyzerInput = {
  profile: BaziProfile;
  dayStem: string;
  pillars: { year: BaziPillar; month: BaziPillar; day: BaziPillar; hour: BaziPillar | null };
  hourUnknown: boolean;
  wuxing: WuXingCount[];
  tenGods: TenGodStat[];
  relations: GanzhiRelation[];
};

function visiblePillars(input: AnalyzerInput) {
  return [input.pillars.year, input.pillars.month, input.pillars.day, input.pillars.hour].filter(
    (item): item is BaziPillar => Boolean(item)
  );
}

function yinElementOf(element: WuXing): WuXing {
  return (Object.keys(GENERATE) as WuXing[]).find((key) => GENERATE[key] === element) as WuXing;
}

function monthCommandScore(dayElement: WuXing, monthBranch: string) {
  const monthElement = BRANCH_META[monthBranch].element;
  const season = seasonalState(dayElement, monthBranch);
  const deLing = season === "旺" || season === "相";
  if (monthElement === dayElement) return { score: 32, deLing, detail: `月支${monthBranch}与日主同气，月令状态${season}，日主得令。` };
  if (GENERATE[monthElement] === dayElement) return { score: 18, deLing, detail: `月支${monthBranch}生日主，月令状态${season}，日主得月令生扶。` };
  if (GENERATE[dayElement] === monthElement) return { score: -12, deLing, detail: `月支${monthBranch}为日主所生，月令状态${season}，日主泄于月令。` };
  if (RESTRAIN[dayElement] === monthElement) return { score: -16, deLing, detail: `月支${monthBranch}为日主所克，月令状态${season}，日主耗于月令。` };
  return { score: -24, deLing, detail: `月支${monthBranch}克制日主，月令状态${season}，日主不得令。` };
}

function rootScore(dayElement: WuXing, pillars: BaziPillar[]) {
  let score = 0;
  const notes: string[] = [];
  pillars.forEach((pillar) => {
    pillar.hiddenStems.forEach((hidden) => {
      if (STEM_META[hidden.stem].element !== dayElement) return;
      const weight = hidden.role === "本气" ? 12 : hidden.role === "中气" ? 6 : 3;
      const monthBonus = pillar.key === "month" ? 1.25 : 1;
      score += weight * monthBonus;
      notes.push(`${pillar.label}藏${hidden.stem}${hidden.role}`);
    });
  });
  return { score, notes, rooted: notes.length > 0 };
}

function revealScore(dayStem: string, dayElement: WuXing, pillars: BaziPillar[]) {
  let support = 0;
  let drain = 0;
  const notes: string[] = [];
  pillars.forEach((pillar) => {
    if (pillar.key === "day") return;
    const element = STEM_META[pillar.stem].element;
    const god = tenGod(dayStem, pillar.stem);
    if (element === dayElement) {
      support += 8;
      notes.push(`${pillar.label}天干${pillar.stem}为${god}，帮身。`);
    } else if (GENERATE[element] === dayElement) {
      support += 7;
      notes.push(`${pillar.label}天干${pillar.stem}为${god}，生身。`);
    } else if (GENERATE[dayElement] === element) {
      drain += 6;
      notes.push(`${pillar.label}天干${pillar.stem}为${god}，泄身。`);
    } else if (RESTRAIN[dayElement] === element) {
      drain += 7;
      notes.push(`${pillar.label}天干${pillar.stem}为${god}，耗身。`);
    } else if (RESTRAIN[element] === dayElement) {
      drain += 8;
      notes.push(`${pillar.label}天干${pillar.stem}为${god}，克身。`);
    }
  });
  return { support, drain, notes };
}

function hiddenSupportDrain(dayStem: string, dayElement: WuXing, pillars: BaziPillar[]) {
  let support = 0;
  let drain = 0;
  pillars.forEach((pillar) => {
    pillar.hiddenStems.forEach((hidden) => {
      const element = STEM_META[hidden.stem].element;
      const weight = HIDDEN_WEIGHT[hidden.role];
      if (element === dayElement) return;
      if (GENERATE[element] === dayElement) support += 4 * weight;
      else drain += 3.5 * weight;
    });
  });
  return { support, drain };
}

function classifyStrength(score: number, support: number, drain: number): { level: StrengthLevel; special: string } {
  let level: StrengthLevel = "偏弱";
  if (score >= 22) level = "偏旺";
  else if (score >= 10) level = "中和偏旺";
  else if (score >= -8) level = "中和";
  else if (score >= -20) level = "中和偏弱";
  let special = "";
  if (level === "偏旺" && support >= 48 && drain <= 12) {
    special = "生扶明显集中，接近专旺观察范围，仍按偏旺处理，不直接改作从格。";
  } else if ((level === "偏弱" || level === "中和偏弱") && drain >= 48 && support <= 12) {
    special = "克泄耗明显集中，日主偏弱。是否从弱仍需看有无根气，此处不强行改作从格。";
  }
  return { level, special };
}

export function analyzeStrength(input: AnalyzerInput): StrengthAnalysis {
  const dayElement = STEM_META[input.dayStem].element;
  const pillars = visiblePillars(input);
  const month = monthCommandScore(dayElement, input.pillars.month.branch);
  const roots = rootScore(dayElement, pillars);
  const revealed = revealScore(input.dayStem, dayElement, pillars);
  const hidden = hiddenSupportDrain(input.dayStem, dayElement, pillars);
  const supportScore = (month.score > 0 ? month.score : 0) + roots.score + revealed.support + hidden.support;
  const drainScore = (month.score < 0 ? -month.score : 0) + revealed.drain + hidden.drain;
  const score = month.score + roots.score + revealed.support + hidden.support - revealed.drain - hidden.drain;
  const classified = classifyStrength(score, supportScore, drainScore);
  const surfaceSame = input.wuxing.find((item) => item.key === dayElement)?.count || 0;
  const factors = [
    { key: "deling", label: "月令得令", score: month.score, detail: month.detail },
    { key: "root", label: "地支通根", score: Number(roots.score.toFixed(1)), detail: roots.notes.join("、") || "可见地支未见日主同类藏干。" },
    { key: "reveal", label: "天干透出", score: revealed.support - revealed.drain, detail: revealed.notes.join("") || "年、月、时干未见直接生扶或克泄。" },
    { key: "support", label: "印比生扶", score: Number((revealed.support + hidden.support).toFixed(1)), detail: `印比生扶合计 ${Number((revealed.support + hidden.support).toFixed(1))}。` },
    { key: "drain", label: "财官食伤克泄耗", score: Number((revealed.drain + hidden.drain).toFixed(1)), detail: `克泄耗合计 ${Number((revealed.drain + hidden.drain).toFixed(1))}。` },
    { key: "count-vs-power", label: "数量与力量", score: surfaceSame, detail: `日主五行表层出现 ${surfaceSame} 次。旺衰不以个数单独决定，而以月令、通根与生克合计为准。` }
  ];
  const conclusion = `日主${input.dayStem}${ELEMENT_NAME[dayElement]}综合判断为${classified.level}。${month.detail}${roots.rooted ? `通根见于${roots.notes.join("、")}。` : "通根不足。"}${classified.special}`;
  return {
    level: classified.level,
    score: Number(score.toFixed(1)),
    special: classified.special,
    deLing: month.deLing,
    rooted: roots.rooted,
    factors,
    supportScore: Number(supportScore.toFixed(1)),
    drainScore: Number(drainScore.toFixed(1)),
    conclusion,
    evidence: factors.map((item) => `${item.label}：${item.detail}`)
  };
}

function relationGrade(relation: GanzhiRelation, pillars: BaziPillar[]): KeyRelation["grade"] {
  const touchesMonth = relation.pillars.includes("月柱");
  const touchesDay = relation.pillars.includes("日柱");
  if (relation.type === "冲" && (touchesMonth || touchesDay)) return "core";
  if ((relation.type === "三合" || relation.type === "会") && relation.members.length >= 3) return "core";
  if (relation.type === "刑" && (touchesMonth || touchesDay)) return "high";
  if ((relation.type === "合" || relation.type === "半合") && (touchesMonth || touchesDay)) return "high";
  if (relation.type === "冲" || relation.type === "刑") return "high";
  if (relation.type === "拱合") return "medium";
  if (relation.type === "害" || relation.type === "破") return "low";
  return "medium";
}

export function analyzeStructure(input: AnalyzerInput, strength: StrengthAnalysis): StructureAnalysis {
  const pillars = visiblePillars(input);
  const keyRelations = input.relations
    .map((item) => ({
      ...item,
      grade: relationGrade(item, pillars),
      reason: item.pillars.includes("月柱") || item.pillars.includes("日柱")
        ? "触及月令或日支，对命局结构影响更直接。"
        : "未直接触及月令日支，作为次级关系观察。"
    }))
    .filter((item) => item.grade === "core" || item.grade === "high")
    .sort((a, b) => (a.grade === "core" ? 0 : 1) - (b.grade === "core" ? 0 : 1));

  const revealed = pillars.filter((item) => item.key !== "day").map((item) => `${item.label}${item.stem}${item.stemTenGod}`);
  const combos: string[] = [];
  const count = (name: TenGodStat["name"]) => input.tenGods.find((item) => item.name === name)?.count || 0;
  if (count("正官") && count("七杀")) combos.push("官杀并见，需辨清浊与制化。");
  if (count("食神") && count("伤官")) combos.push("食伤并见，泄秀与锋芒同时存在。");
  if ((count("正财") || count("偏财")) && (count("比肩") || count("劫财"))) combos.push("财星与比劫同见，需观察能否任财。");
  if ((count("正印") || count("偏印")) && (count("食神") || count("伤官"))) combos.push("印星与食伤同见，生扶与泄秀交错。");
  if (count("七杀") && (count("食神") || count("伤官"))) combos.push("食伤与七杀同见，传统上观察是否构成制杀。");

  const powers = computeWuXingPower(input);
  const strongest = [...powers].sort((a, b) => b.power - a.power)[0];
  const weakest = [...powers].sort((a, b) => a.power - b.power)[0];
  const flowBits = powers.filter((item) => item.flowing).map((item) => item.name);
  const contradiction = keyRelations.find((item) => item.type === "冲")
    ? `${keyRelations.find((item) => item.type === "冲")?.detail}这是当前最明显的对峙。`
    : strength.level.includes("弱") && strength.drainScore > strength.supportScore
      ? "日主偏弱而克泄耗不轻，命局主要矛盾在能否得到生扶。"
      : strength.level.includes("旺") && strength.supportScore > strength.drainScore
        ? "日主偏旺而克泄不足，命局主要矛盾在气势是否过于集中。"
        : "命局未见单一压倒性对峙，主要看月令与日主能否流通。";

  return {
    summary: `日主${strength.level}，月令${input.pillars.month.branch}。透干见${revealed.join("、") || "无其他天干"}。`,
    combinations: combos,
    flow: flowBits.length ? `五行流通可见于${flowBits.join("、")}。` : "五行流通不够顺，需结合喜用再看通关。",
    contradiction,
    keyRelations,
    evidence: [
      `月柱${input.pillars.month.stem}${input.pillars.month.branch}为提纲。`,
      `关键关系 ${keyRelations.length} 条，已略去未触及结构的次要害破。`,
      `力量最显者为${strongest.name}，相对受限者为${weakest.name}。`
    ]
  };
}

function patternNameOf(god: string) {
  const map: Record<string, string> = {
    正官: "正官格",
    七杀: "七杀格",
    正财: "正财格",
    偏财: "偏财格",
    食神: "食神格",
    伤官: "伤官格",
    正印: "正印格",
    偏印: "偏印格"
  };
  return map[god] || "";
}

export function analyzePattern(input: AnalyzerInput, strength: StrengthAnalysis): PatternAnalysis {
  const monthHidden = input.pillars.month.hiddenStems;
  const revealedStems = visiblePillars(input).filter((item) => item.key !== "day").map((item) => item.stem);
  const revealedHidden = monthHidden.filter((item) => revealedStems.includes(item.stem));
  const uniqueGods = Array.from(new Set(revealedHidden.map((item) => item.tenGod).filter((item) => item !== "比肩" && item !== "劫财" && item !== "日主" && item !== "未知")));
  const monthMain = monthHidden[0];
  const evidence = [
    `月令本气${monthMain?.stem || "未知"}，对日主为${monthMain ? tenGod(input.dayStem, monthMain.stem) : "未知"}。`,
    revealedHidden.length ? `月令藏干透出：${revealedHidden.map((item) => `${item.stem}${item.tenGod}`).join("、")}。` : "月令藏干未在年、月、时干透出。"
  ];

  const monthStage = twelveStage(input.dayStem, input.pillars.month.branch);
  const jianlu = monthStage === "临官";
  const yueren = monthStage === "帝旺" && isYangStem(input.dayStem);
  if (jianlu || yueren) {
    if (strength.level === "偏弱") {
      return {
        name: "格局未定",
        status: "条件不足",
        established: false,
        monthMain: monthMain.stem,
        revealed: revealedHidden.map((item) => item.stem),
        forming: [],
        breaking: ["月令虽临禄刃之地，但日主偏弱，禄刃条件不足。"],
        rescue: [],
        conclusion: "月令虽临禄刃之地，但日主力量不足，不强行定为建禄或月刃。",
        evidence
      };
    }
    return {
      name: jianlu ? "建禄格" : "月刃格",
      status: "成格",
      established: true,
      monthMain: monthMain.stem,
      revealed: revealedHidden.map((item) => item.stem),
      forming: [`月令十二长生为${monthStage}，属日主${jianlu ? "禄" : "刃"}地。`],
      breaking: strength.drainScore < 8 ? ["克泄不足时，禄刃容易转为气势偏枯。"] : [],
      rescue: ["宜看食伤泄秀或财官是否出现，使旺气有所归。"],
      conclusion: `月令为日主${jianlu ? "建禄" : "月刃"}，日主${strength.level}，按子平正格取${jianlu ? "建禄" : "月刃"}。`,
      evidence
    };
  }

  if (!revealedHidden.length) {
    return {
      name: "格局未定",
      status: "条件不足",
      established: false,
      monthMain: monthMain?.stem || "",
      revealed: [],
      forming: [],
      breaking: ["月令藏干未透，正格取用条件不足。"],
      rescue: [],
      conclusion: "月令藏干不透，不强行定格。",
      evidence
    };
  }

  if (uniqueGods.length !== 1) {
    return {
      name: "格局未定",
      status: "格局未定",
      established: false,
      monthMain: monthMain?.stem || "",
      revealed: revealedHidden.map((item) => item.stem),
      forming: [],
      breaking: [`月令透出 ${uniqueGods.join("、") || "比劫"}，取格混杂。`],
      rescue: [],
      conclusion: "月令藏干多透或混杂，不强行定格。",
      evidence
    };
  }

  const god = uniqueGods[0];
  const name = patternNameOf(god);
  const breaking: string[] = [];
  const rescue: string[] = [];
  if (god === "正官" && (input.tenGods.find((item) => item.name === "伤官")?.count || 0) > 0) {
    breaking.push("伤官透出或有力，正官格易受损伤。");
    if ((input.tenGods.find((item) => item.name === "正印")?.count || 0) > 0) rescue.push("印星可制伤护官，作为救应观察。");
  }
  if (god === "七杀" && (input.tenGods.find((item) => item.name === "食神")?.count || 0) === 0 && (input.tenGods.find((item) => item.name === "正印")?.count || 0) === 0) {
    breaking.push("七杀无食制、无印化，制化条件不足。");
  }
  if ((god === "正财" || god === "偏财") && strength.level.includes("弱") && (input.tenGods.find((item) => item.name === "比肩")?.count || 0) + (input.tenGods.find((item) => item.name === "劫财")?.count || 0) > 0) {
    breaking.push("日主偏弱又见比劫，财格难任。");
  }
  if ((god === "正印" || god === "偏印") && (input.tenGods.find((item) => item.name === "正财")?.count || 0) + (input.tenGods.find((item) => item.name === "偏财")?.count || 0) > 1) {
    breaking.push("财星坏印的迹象需要核对。");
  }

  const established = breaking.length === 0;
  return {
    name: established ? name : `${name}（待成）`,
    status: established ? "成格" : "条件不足",
    established,
    monthMain: monthMain?.stem || "",
    revealed: revealedHidden.map((item) => item.stem),
    forming: [`月令${god}透出，具备取${name}的入口。`],
    breaking,
    rescue,
    conclusion: established
      ? `月令${god}透出且未见明显破格，暂取${name}。`
      : `虽见${name}入口，但成格条件不足，不强行定为成格。`,
    evidence
  };
}

export function computeWuXingPower(input: AnalyzerInput): WuXingPower[] {
  const pillars = visiblePillars(input);
  const monthBranch = input.pillars.month.branch;
  const scores: Record<WuXing, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  pillars.forEach((pillar) => {
    scores[STEM_META[pillar.stem].element] += pillar.key === "month" ? 1.4 : 1.1;
    (HIDDEN_STEMS[pillar.branch] || []).forEach((hidden) => {
      const element = STEM_META[hidden.stem].element;
      const monthBonus = pillar.key === "month" ? 1.6 : 1;
      scores[element] += HIDDEN_WEIGHT[hidden.role] * monthBonus;
    });
  });
  const max = Math.max(...Object.values(scores));
  return (Object.keys(WUXING_META) as WuXing[]).map((key) => {
    const surface = input.wuxing.find((item) => item.key === key)?.count || 0;
    const season = seasonalState(key, monthBranch);
    const power = Number(scores[key].toFixed(2));
    const restrainer = (Object.keys(RESTRAIN) as WuXing[]).find((item) => RESTRAIN[item] === key) as WuXing;
    const constrained = Boolean(restrainer) && scores[restrainer] > power;
    const generator = (Object.keys(GENERATE) as WuXing[]).find((item) => GENERATE[item] === key) as WuXing;
    const flowing = scores[generator] > 0.8 && power > 0.8;
    let state = "平";
    if (power >= max * 0.85 && (season === "旺" || season === "相")) state = "旺";
    else if (season === "旺" || season === "相") state = season;
    else if (power <= max * 0.35) state = "弱";
    else state = season || "平";
    return {
      key,
      name: ELEMENT_NAME[key],
      surfaceCount: surface,
      power,
      state,
      constrained,
      flowing,
      missingSurface: surface === 0,
      note: surface === 0
        ? `${ELEMENT_NAME[key]}表层个数为 0，只说明未在天干地支本气出现，不直接等于需要补充。`
        : `${ELEMENT_NAME[key]}表层 ${surface}，加权力量 ${power}，月令状态${season}。`
    };
  });
}

function climateOf(monthBranch: string) {
  if (["巳", "午", "未"].includes(monthBranch)) return "夏月偏暖偏燥";
  if (["亥", "子", "丑"].includes(monthBranch)) return "冬月偏寒偏湿";
  if (["寅", "卯"].includes(monthBranch)) return "春月木旺，寒气渐退";
  if (["申", "酉"].includes(monthBranch)) return "秋月金旺，燥气渐显";
  return "四季土月，寒暖随湿燥转换";
}

function elementByName(name: string): WuXing | null {
  return (Object.keys(ELEMENT_NAME) as WuXing[]).find((key) => ELEMENT_NAME[key] === name) || null;
}

export function analyzeXiYong(input: AnalyzerInput, strength: StrengthAnalysis, powers: WuXingPower[]): XiYongAnalysis {
  const dayElement = STEM_META[input.dayStem].element;
  const yin = yinElementOf(dayElement);
  const shi = GENERATE[dayElement];
  const cai = RESTRAIN[dayElement];
  const guan = (Object.keys(RESTRAIN) as WuXing[]).find((key) => RESTRAIN[key] === dayElement) as WuXing;
  const climate = climateOf(input.pillars.month.branch);
  const monthBranch = input.pillars.month.branch;

  const fuyiDirection: WuXing[] = strength.level === "偏旺" || strength.level === "中和偏旺"
    ? [shi, cai, guan]
    : strength.level === "偏弱" || strength.level === "中和偏弱"
      ? [yin, dayElement]
      : [yin, shi];
  const fuyi: XiYongMethod = {
    id: "fuyi",
    title: "扶抑",
    direction: fuyiDirection,
    avoid: strength.level.includes("旺") ? [yin, dayElement] : [guan, cai],
    conclusion: strength.level.includes("旺")
      ? `日主${strength.level}，扶抑取向宜克泄耗，使旺气有所归。`
      : strength.level.includes("弱")
        ? `日主${strength.level}，扶抑取向宜印比生扶。`
        : "日主接近中和，扶抑不取极端补泻。",
    evidence: strength.evidence.slice(0, 3)
  };

  let tiaohouNeed: WuXing[] = [];
  if (["亥", "子", "丑"].includes(monthBranch)) tiaohouNeed = ["fire"];
  else if (["巳", "午", "未"].includes(monthBranch)) tiaohouNeed = ["water"];
  else if (["寅", "卯", "辰"].includes(monthBranch) && dayElement === "metal") tiaohouNeed = ["fire"];
  else if (dayElement === "wood" && ["申", "酉", "戌"].includes(monthBranch)) tiaohouNeed = ["water"];
  const tiaohou: XiYongMethod = {
    id: "tiaohou",
    title: "调候",
    direction: tiaohouNeed,
    avoid: tiaohouNeed.includes("fire") ? ["water"] : tiaohouNeed.includes("water") ? ["fire"] : [],
    conclusion: tiaohouNeed.length
      ? `月令${climate}，调候先看${tiaohouNeed.map((item) => ELEMENT_NAME[item]).join("、")}。`
      : `月令${climate}，寒暖尚未极端，调候不单独压过扶抑。`,
    evidence: [`月支${monthBranch}，气候判断为${climate}。`]
  };

  const sorted = [...powers].sort((a, b) => b.power - a.power);
  const top = sorted[0];
  const second = sorted[1];
  const clash = top && second && RESTRAIN[top.key] === second.key;
  const tongguanElement = clash ? GENERATE[top.key] : null;
  const tongguan: XiYongMethod = {
    id: "tongguan",
    title: "通关",
    direction: tongguanElement ? [tongguanElement] : [],
    avoid: [],
    conclusion: clash && tongguanElement
      ? `${top.name}与${second.name}力量接近且相克，可观察${ELEMENT_NAME[tongguanElement]}是否通关。`
      : "当前未见必须单独强调的两强相战，通关只作备用。",
    evidence: powers.map((item) => `${item.name}力量${item.power}`)
  };

  const illness = strength.level.includes("旺") ? dayElement : strength.level.includes("弱") ? guan : top.key;
  const medicine = strength.level.includes("旺") ? shi : strength.level.includes("弱") ? yin : GENERATE[illness];
  const bingyao: XiYongMethod = {
    id: "bingyao",
    title: "病药",
    direction: [medicine],
    avoid: [illness],
    conclusion: `以${ELEMENT_NAME[illness]}偏胜或日主失衡为病，取${ELEMENT_NAME[medicine]}为药的观察方向。`,
    evidence: [`日主${strength.level}，最显五行为${top.name}。`]
  };

  const conflict = Boolean(
    tiaohouNeed.length &&
    fuyiDirection.length &&
    tiaohouNeed.every((item) => !fuyiDirection.includes(item))
  );

  const yong = conflict
    ? `${ELEMENT_NAME[fuyiDirection[0]]}（扶抑）与${tiaohouNeed.map((item) => ELEMENT_NAME[item]).join("、")}（调候）方向不同`
    : ELEMENT_NAME[fuyiDirection[0]];
  const xi = conflict ? "需结合岁运再辨" : ELEMENT_NAME[fuyiDirection[1] || fuyiDirection[0]];
  const ji = ELEMENT_NAME[fuyi.avoid[0]];

  return {
    yong,
    xi,
    ji,
    tiaohou: tiaohou.conclusion,
    tongguan: tongguan.conclusion,
    uncertain: conflict,
    conflictNote: conflict
      ? `扶抑取${fuyiDirection.map((item) => ELEMENT_NAME[item]).join("、")}，调候取${tiaohouNeed.map((item) => ELEMENT_NAME[item]).join("、")}，二者方向不一致，保留分歧，不强行合并为唯一用神。`
      : "",
    methods: [fuyi, tiaohou, tongguan, bingyao],
    conclusion: conflict
      ? `喜用神存在方法分歧。${fuyi.conclusion}${tiaohou.conclusion}`
      : `综合扶抑为主，用神取向为${yong}，喜神为${xi}，忌神倾向为${ji}。${tiaohou.conclusion}`,
    evidence: [fuyi.conclusion, tiaohou.conclusion, tongguan.conclusion, bingyao.conclusion]
  };
}

export function analyzeChart(input: AnalyzerInput): BaziAnalysis {
  const strength = analyzeStrength(input);
  const wuxingPower = computeWuXingPower(input);
  const structure = analyzeStructure(input, strength);
  const pattern = analyzePattern(input, strength);
  const xiyong = analyzeXiYong(input, strength, wuxingPower);
  return {
    strength,
    structure,
    pattern,
    wuxingPower,
    xiyong,
    climate: climateOf(input.pillars.month.branch)
  };
}

export function usefulElements(analysis: BaziAnalysis): WuXing[] {
  if (analysis.xiyong.uncertain) {
    return analysis.xiyong.methods[0].direction;
  }
  const names = [analysis.xiyong.yong, analysis.xiyong.xi];
  return names.map((name) => elementByName(name.replace(/（.*$/, ""))).filter((item): item is WuXing => Boolean(item));
}
