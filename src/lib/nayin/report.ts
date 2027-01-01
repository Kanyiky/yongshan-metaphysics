/**
 * 纳音六节报告。只解释本次查表与生克结果，不写成八字旺衰或命运定论。
 */
import { imageryOf } from "./data/imagery-rules";
import type { NayinChart, NayinPillar, NayinReport, NayinReportSection } from "./types";

export const NAYIN_BANNED_PHRASES = [
  "从传统命理来看",
  "需要结合实际情况",
  "整体来看有利也有不利",
  "具有一定的参考价值"
] as const;

export const NAYIN_BOUNDARY_NOTE =
  "本报告只整理六十甲子纳音名称、纳音五行及其生克比和，属于传统象数文化分析，不等同于完整八字旺衰判断。";

function assertClean(text: string) {
  for (const phrase of NAYIN_BANNED_PHRASES) {
    if (text.includes(phrase)) {
      throw new Error(`报告含有禁用套话：${phrase}`);
    }
  }
  return text;
}

function section(
  id: NayinReportSection["id"],
  title: string,
  paragraphs: string[],
  facts?: NayinReportSection["facts"]
): NayinReportSection {
  paragraphs.forEach(assertClean);
  facts?.forEach((item) => {
    assertClean(item.label);
    assertClean(item.value);
  });
  return { id, title, paragraphs, facts };
}

function pillarLine(pillar: NayinPillar) {
  return `${pillar.label}${pillar.ganzhi}，纳音${pillar.nayinName}，纳音五行${pillar.nayinElement}`;
}

function ordinaryLine(pillar: NayinPillar) {
  return `${pillar.label}天干${pillar.stem}五行${pillar.stemElement}、地支${pillar.branch}五行${pillar.branchElement}`;
}

function imageryParagraph(pillar: NayinPillar) {
  const rule = imageryOf(pillar.nayinName);
  if (!rule) {
    throw new Error(`缺少纳音象意：${pillar.nayinName}`);
  }
  return `${pillar.label}取${rule.name}。传统象意：${rule.traditionalImagery}白话：${rule.plainExplanation}出处按${rule.imagerySource}。`;
}

function hourMissingText(chart: NayinChart) {
  return chart.hourUnknown
    ? "出生时辰不详，时柱干支和时柱纳音都没有排出，本节不补写时柱。"
    : "";
}

function overviewParagraphs(chart: NayinChart) {
  const lines = [
    `出生资料为${chart.genderLabel}命，${chart.solarText}，${chart.lunarText}，时辰记为${chart.shichenText}，出生地记为${chart.locationText}。`,
    chart.calendarNote,
    `年柱、月柱、日柱${chart.hourUnknown ? "" : "、时柱"}的干支来自八字历法引擎，再按六十甲子查出纳音名称和纳音五行。`
  ];
  chart.pillars.forEach((pillar) => {
    lines.push(`${pillarLine(pillar)}。${ordinaryLine(pillar)}。`);
  });
  if (chart.hourUnknown) lines.push(hourMissingText(chart));
  lines.push("阅读时请分开看四件事：纳音名称、纳音五行、普通干支五行、八字旺衰。本页只处理前三项中的纳音部分，并列出普通干支五行以便对照。");
  return lines;
}

function distributionParagraphs(chart: NayinChart) {
  const present = chart.distribution.counts
    .filter((item) => item.count > 0)
    .map((item) => `${item.element}${item.count}柱（${item.pillars.join("、")}）`)
    .join("；");
  const lines = [
    chart.distribution.feature,
    `实际出现的纳音五行统计：${present}。`,
    "这里的数字是柱数，不是强弱分数，也不能拿来代替月令、通根或用神判断。"
  ];
  if (chart.hourUnknown) {
    lines.push("因为缺少时柱，统计范围只有三柱，不能把三柱次数直接说成完整四柱分布。");
  }
  return lines;
}

function coreParagraphs(chart: NayinChart) {
  const day = chart.dayPillar;
  const rule = imageryOf(day.nayinName);
  if (!rule) throw new Error(`缺少日柱纳音象意：${day.nayinName}`);
  const others = chart.pillars.filter((item) => item.key !== "day");
  const lines = [
    `日柱是${day.ganzhi}，纳音${day.nayinName}，纳音五行属${day.nayinElement}。这是本页的核心柱，但解释时要连同年柱、月柱${chart.hourUnknown ? "" : "和时柱"}一起看。`,
    `日柱普通干支五行是天干${day.stem}${day.stemElement}、地支${day.branch}${day.branchElement}。日柱纳音五行是${day.nayinElement}。二者可以相同，也可以不同，相同也不等于日主已经得令或失令。`,
    `日柱传统象意：${rule.traditionalImagery}${rule.plainExplanation}`,
    `年柱为${chart.yearPillar.ganzhi}，纳音${chart.yearPillar.nayinName}（${chart.yearPillar.nayinElement}）；月柱为${chart.monthPillar.ganzhi}，纳音${chart.monthPillar.nayinName}（${chart.monthPillar.nayinElement}）。`
  ];
  if (chart.hourPillar) {
    lines.push(`时柱为${chart.hourPillar.ganzhi}，纳音${chart.hourPillar.nayinName}（${chart.hourPillar.nayinElement}）。`);
  } else {
    lines.push(hourMissingText(chart));
  }
  chart.dayLinks.forEach((link) => {
    lines.push(link.summary);
  });
  const sameName = others.filter((item) => item.nayinName === day.nayinName);
  if (sameName.length) {
    lines.push(`与日柱同名的还有${sameName.map((item) => `${item.label}${item.nayinName}`).join("、")}，同名只说明取象重复，不增加额外力量值。`);
  }
  return lines;
}

function relationParagraphs(chart: NayinChart) {
  const lines = [
    "下面只列出实际排出的柱与柱之间的纳音五行关系。相生取金生水、水生木、木生火、火生土、土生金；相克取金克木、木克土、土克水、水克火、火克金；同一纳音五行称为比和。"
  ];
  if (!chart.pairRelations.length) {
    lines.push("当前没有可比较的柱对。");
    return lines;
  }
  const grouped = {
    相生: chart.pairRelations.filter((item) => item.kind === "相生"),
    相克: chart.pairRelations.filter((item) => item.kind === "相克"),
    比和: chart.pairRelations.filter((item) => item.kind === "比和")
  };
  (["相生", "相克", "比和"] as const).forEach((kind) => {
    if (!grouped[kind].length) {
      lines.push(`本次可见柱对中没有${kind}。`);
      return;
    }
    lines.push(`${kind}共${grouped[kind].length}组：${grouped[kind].map((item) => item.summary).join("")}`);
  });
  if (chart.hourUnknown) {
    lines.push("时柱未提供，年-时、月-时、日-时三组关系不作推断。");
  }
  lines.push("生克只描述纳音五行之间的传统关系名称，不换算成吉凶分数。");
  return lines;
}

function imageryParagraphs(chart: NayinChart) {
  const names = chart.pillars.map((item) => item.nayinName);
  const unique = [...new Set(names)];
  const lines = [
    `本次出现的纳音名称是${unique.join("、")}。以下按柱给出传统取象，用来对照旧籍意象，不写成性格鉴定或际遇预言。`
  ];
  chart.pillars.forEach((pillar) => {
    lines.push(imageryParagraph(pillar));
  });
  if (chart.hourUnknown) lines.push(hourMissingText(chart));
  const day = imageryOf(chart.dayPillar.nayinName);
  const year = imageryOf(chart.yearPillar.nayinName);
  const month = imageryOf(chart.monthPillar.nayinName);
  if (day && year && month) {
    lines.push(
      `组合上看，日柱${day.name}的取象是“${day.traditionalImagery.replace(/。$/, "")}”，年柱${year.name}取“${year.traditionalImagery.replace(/。$/, "")}”，月柱${month.name}取“${month.traditionalImagery.replace(/。$/, "")}”。这些句子是类比物象，用来说明纳音名称从何而来。`
    );
  }
  if (chart.hourPillar) {
    const hour = imageryOf(chart.hourPillar.nayinName);
    if (hour) {
      lines.push(`时柱${hour.name}再补一层物象：${hour.traditionalImagery}`);
    }
  }
  return lines;
}

function summaryParagraphs(chart: NayinChart) {
  const day = chart.dayPillar;
  const present = chart.distribution.present.join("、");
  const lines = [
    `日柱纳音是${day.nayinName}，纳音五行${day.nayinElement}。可见各柱纳音名称依次为${chart.pillars.map((item) => `${item.label}${item.nayinName}`).join("、")}。`,
    `纳音五行出现了${present}。${chart.distribution.missing.length ? `未见${chart.distribution.missing.join("、")}。` : "五种纳音五行都有出现。"}`,
    `柱间纳音关系里，相生${chart.pairRelations.filter((item) => item.kind === "相生").length}组，相克${chart.pairRelations.filter((item) => item.kind === "相克").length}组，比和${chart.pairRelations.filter((item) => item.kind === "比和").length}组。`
  ];
  if (chart.hourUnknown) {
    lines.push("时柱缺失，以上归纳只覆盖年、月、日三柱。");
  }
  lines.push(NAYIN_BOUNDARY_NOTE);
  lines.push("若要看日主强弱、格局或用神，应回到八字原局的月令、藏干和生克，而不是把纳音次数当成旺衰。");
  return lines;
}

export function buildNayinReport(chart: NayinChart): NayinReport {
  const overviewFacts = [
    { label: "年柱", value: `${chart.yearPillar.ganzhi} · ${chart.yearPillar.nayinName} · ${chart.yearPillar.nayinElement}` },
    { label: "月柱", value: `${chart.monthPillar.ganzhi} · ${chart.monthPillar.nayinName} · ${chart.monthPillar.nayinElement}` },
    { label: "日柱", value: `${chart.dayPillar.ganzhi} · ${chart.dayPillar.nayinName} · ${chart.dayPillar.nayinElement}` },
    {
      label: "时柱",
      value: chart.hourPillar
        ? `${chart.hourPillar.ganzhi} · ${chart.hourPillar.nayinName} · ${chart.hourPillar.nayinElement}`
        : "时辰不详，未提供"
    }
  ];
  chart.pillars.forEach((pillar) => {
    overviewFacts.push({
      label: `${pillar.label}普通干支五行`,
      value: `天干${pillar.stem}${pillar.stemElement}，地支${pillar.branch}${pillar.branchElement}`
    });
  });

  const distributionFacts = chart.distribution.counts.map((item) => ({
    label: `${item.element}纳音`,
    value: item.count ? `${item.count}柱：${item.pillars.join("、")}` : "未出现"
  }));

  const sections: NayinReportSection[] = [
    section("01", "四柱纳音总览", overviewParagraphs(chart), overviewFacts),
    section("02", "纳音五行分布", distributionParagraphs(chart), distributionFacts),
    section("03", "核心纳音解析", coreParagraphs(chart)),
    section("04", "四柱关系", relationParagraphs(chart), chart.pairRelations.map((item) => ({
      label: `${item.leftLabel}-${item.rightLabel}`,
      value: `${item.kind} · ${item.direction}`
    }))),
    section("05", "传统象意解读", imageryParagraphs(chart)),
    section("06", "综合总结", summaryParagraphs(chart))
  ];

  const headlineDayNayin = `日柱纳音 ${chart.dayPillar.nayinName} · ${chart.dayPillar.nayinElement}`;
  const headlinePillars = chart.pillars
    .map((item) => `${item.label} ${item.ganzhi} ${item.nayinName}`)
    .concat(chart.hourUnknown ? ["时柱 未提供"] : [])
    .join(" ｜ ");
  const headlineNote = chart.hourUnknown
    ? "时辰不详，只展示年、月、日三柱纳音。"
    : "四柱纳音按六十甲子查表得出。";

  const plainText = [
    headlineDayNayin,
    headlinePillars,
    headlineNote,
    ...sections.flatMap((item) => [`${item.id} ${item.title}`, ...item.paragraphs, ...(item.facts || []).map((fact) => `${fact.label}：${fact.value}`)])
  ].join("\n");
  assertClean(plainText);

  return {
    headlineDayNayin,
    headlinePillars,
    headlineNote,
    hourUnknown: chart.hourUnknown,
    sections,
    plainText
  };
}

export function reportHasBannedPhrase(report: NayinReport) {
  return NAYIN_BANNED_PHRASES.some((phrase) => report.plainText.includes(phrase));
}
