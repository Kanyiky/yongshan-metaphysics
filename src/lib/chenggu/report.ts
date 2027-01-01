/**
 * 称骨报告。只解释本次查表结果，不把歌诀写成现实预言。
 */
import { formatQian } from "./format";
import type { ChengguChart, ChengguReport, ChengguReportSection } from "./types";
import { CHENGGU_BANNED_PHRASES, CHENGGU_SOURCE, CHENGGU_VERSION_NOTE } from "./version";

function assertClean(text: string) {
  for (const phrase of CHENGGU_BANNED_PHRASES) {
    if (text.includes(phrase)) {
      throw new Error(`报告含有禁用套话：${phrase}`);
    }
  }
  return text;
}

function section(id: ChengguReportSection["id"], title: string, paragraphs: string[], facts?: ChengguReportSection["facts"]): ChengguReportSection {
  paragraphs.forEach(assertClean);
  facts?.forEach((item) => {
    assertClean(item.label);
    assertClean(item.value);
  });
  return { id, title, paragraphs, facts };
}

function summaryFor(chart: ChengguChart) {
  if (chart.hourUnknown || chart.totalQian == null) {
    return `这次只完成了年、月、日三项称骨。基础骨重是${chart.baseLabel}。时辰未提供，十二时辰对应的总骨重落在${chart.hourRange?.minLabel}至${chart.hourRange?.maxLabel}之间，因此不给出单一歌诀。称骨是旧时按生辰查表的简法，用来对照传统文本，不能代替对生活的实际判断。`;
  }
  const qian = chart.totalQian;
  if (qian <= 29) {
    return `总骨重${chart.totalLabel}，落在通行本较轻的几档。对应歌诀多写早年辛苦、少依傍、宜自立。这些句子是旧时文本，不是对寿命、贫富或亲属关系的测定。把它们读成一种传统象意即可，现实际遇仍看具体经历。`;
  }
  if (qian <= 39) {
    return `总骨重${chart.totalLabel}。这一带的歌诀常见先难后缓、勤俭自持一类写法。它描述的是旧时对中等偏轻骨重的习惯说法，并不规定一个人必须经历哪些转折。`;
  }
  if (qian <= 49) {
    return `总骨重${chart.totalLabel}。通行本在这一带常写自立、宽怀、中晚年转稳。歌诀里的时间节点和家庭描写属于旧文本习惯，不能直接当成个人日程或家庭结论。`;
  }
  if (qian <= 59) {
    return `总骨重${chart.totalLabel}。对应歌诀多写兴家、衣食与才学。骨重较重只说明四项查表相加的结果较大，并不自动对应更高的现实地位。`;
  }
  return `总骨重${chart.totalLabel}，已接近本表实际可达的上限。歌诀多用功名、富贵一类旧时极赞。这些句子属于传统文化夸张写法，不能理解成官职、财富或身份的保证。`;
}

export function buildChengguReport(chart: ChengguChart): ChengguReport {
  const birthFacts = [
    { label: "性别", value: chart.genderLabel },
    { label: "公历", value: chart.solarText },
    { label: "农历", value: chart.lunarText },
    { label: "农历干支年", value: `${chart.yearGanzhi}年` },
    { label: "历法口径", value: chart.yearGanzhiSource },
    { label: "版本口径", value: chart.calendarNote },
    { label: "闰月口径", value: chart.leapMonthNote }
  ];
  if (chart.input.name) birthFacts.unshift({ label: "称谓", value: chart.input.name });

  const weightFacts = [
    { label: "年骨重", value: `${chart.yearWeight.label} ${chart.yearWeight.weightLabel}（${chart.yearWeight.qian}钱）` },
    { label: "月骨重", value: `${chart.monthWeight.label} ${chart.monthWeight.weightLabel}（${chart.monthWeight.qian}钱）` },
    { label: "日骨重", value: `${chart.dayWeight.label} ${chart.dayWeight.weightLabel}（${chart.dayWeight.qian}钱）` }
  ];
  if (chart.hourUnknown) {
    weightFacts.push({ label: "时辰骨重", value: "未提供" });
    weightFacts.push({ label: "基础骨重", value: `${chart.baseLabel}（${chart.baseQian}钱，年+月+日）` });
    weightFacts.push({
      label: "十二时辰总骨重范围",
      value: `${chart.hourRange?.minLabel}至${chart.hourRange?.maxLabel}`
    });
  } else if (chart.hourWeight && chart.totalQian != null && chart.totalLabel) {
    weightFacts.push({ label: "时辰骨重", value: `${chart.hourWeight.label} ${chart.hourWeight.weightLabel}（${chart.hourWeight.qian}钱）` });
    weightFacts.push({
      label: "总骨重",
      value: `${chart.yearWeight.qian} + ${chart.monthWeight.qian} + ${chart.dayWeight.qian} + ${chart.hourWeight.qian} = ${chart.totalQian}钱，即${chart.totalLabel}`
    });
  }

  const sections: ChengguReportSection[] = [
    section("01", "出生信息", [
      `本次按${chart.input.calendar === "lunar" ? "农历" : "公历"}录入，再统一换成农历后查表。公历月份不会直接拿去对骨重表。`
    ], birthFacts),
    section("02", "骨重计算", [
      "年、月、日、时四项都先换成整数钱，再相加。一两等于十钱。本通行本只计到钱，不加分。",
      CHENGGU_VERSION_NOTE
    ], weightFacts),
    section(
      "03",
      "称骨歌诀",
      chart.hourUnknown
        ? [chart.hourUnknownNotice, "已知三项只能确定基础骨重，不能指定某一首通行本歌诀。"]
        : [
            chart.poem ? chart.poem.originalText : "",
            `出处：${chart.poem?.source || CHENGGU_SOURCE}。本版歌诀不分男女。`
          ]
    ),
    section(
      "04",
      "白话解读",
      chart.hourUnknown
        ? [
            "原文：时辰不详，本次不展示单一歌诀原文。",
            "白话解释：缺少时辰时，总骨重会随时辰在一个范围内变动，对应歌诀也会不同。",
            "现代参考理解：若能补上出生时辰，再重新查表。在此之前，只宜把年、月、日三项当作已知条件。"
          ]
        : [
            `原文：${chart.poem?.originalText || ""}`,
            `白话解释：${chart.poem?.plainExplanation || ""}`,
            `现代参考理解：${chart.poem?.modernReference || ""}`
          ]
    ),
    section("05", "综合解读", [
      summaryFor(chart),
      chart.hourUnknown
        ? "补全时辰之前，任何单一吉凶判断都缺少最后一项骨重，因此这里不作展开。"
        : `${chart.poem?.traditionalMeaning || ""}称骨歌是民间流传文本，用来了解旧时说法，不包装成科学事实。`
    ])
  ];

  const headlineWeight = chart.hourUnknown
    ? `基础骨重 ${chart.baseLabel}`
    : chart.totalLabel || "";
  const headlinePoem = chart.hourUnknown
    ? "时辰不详，暂不给出单一歌诀"
    : chart.poem?.originalText || "";
  const headlineMeaning = chart.hourUnknown
    ? chart.hourUnknownNotice
    : chart.poem?.traditionalMeaning || "";

  const plainText = [
    headlineWeight,
    headlinePoem,
    ...sections.flatMap((item) => [`${item.id} ${item.title}`, ...item.paragraphs, ...(item.facts || []).map((fact) => `${fact.label}：${fact.value}`)])
  ].join("\n");
  assertClean(plainText);

  return {
    headlineWeight,
    headlinePoem,
    headlineMeaning,
    hourUnknown: chart.hourUnknown,
    sections,
    plainText
  };
}

export function reportHasBannedPhrase(report: ChengguReport) {
  return CHENGGU_BANNED_PHRASES.some((phrase) => report.plainText.includes(phrase));
}

export { formatQian };
