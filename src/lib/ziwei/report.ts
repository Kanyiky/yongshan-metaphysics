/**
 * 紫微斗数七章阅读报告。只解释本次排出的宫位、星曜、四化、大限与流年，不套用空泛断语。
 */
import { branchOf } from "./data/palaces";
import { imageryOf } from "./data/stars";
import type { ZiweiChart, ZiweiPalace, ZiweiReport, ZiweiReportSection, ZiweiStar } from "./types";

export const ZIWEI_BANNED_PHRASES = [
  "从传统命理来看",
  "需要结合实际情况",
  "整体来看有利也有不利",
  "具有一定的参考价值"
] as const;

export const ZIWEI_HEALTH_NOTE =
  "身心状态只按疾厄宫星曜作传统文化象意对照，不构成医学诊断，也不能替代就医检查。";

function assertClean(text: string) {
  for (const phrase of ZIWEI_BANNED_PHRASES) {
    if (text.includes(phrase)) throw new Error(`报告含有禁用套话：${phrase}`);
  }
  return text;
}

function section(
  id: ZiweiReportSection["id"],
  title: string,
  paragraphs: string[],
  facts?: ZiweiReportSection["facts"]
): ZiweiReportSection {
  paragraphs.forEach(assertClean);
  facts?.forEach((item) => {
    assertClean(item.label);
    assertClean(item.value);
  });
  return { id, title, paragraphs, facts };
}

function palaceByName(chart: ZiweiChart, name: ZiweiPalace["name"]) {
  const palace = chart.palaces.find((item) => item.name === name);
  if (!palace) throw new Error(`缺少宫位：${name}`);
  return palace;
}

function starNames(stars: ZiweiStar[]) {
  return stars.map((item) => (item.sihua ? `${item.name}化${item.sihua}` : item.name));
}

function majorLine(palace: ZiweiPalace) {
  if (palace.majorStars.length) return starNames(palace.majorStars).join("、");
  if (palace.borrowed) {
    return `空宫，借对宫${palace.borrowedFrom}${palace.borrowedStars.join("、") || "无主星"}作参考`;
  }
  return "无十四主星";
}

function assistLine(palace: ZiweiPalace) {
  const lucky = palace.luckyStars.map((item) => item.name);
  const sha = palace.shaStars.map((item) => item.name);
  const other = palace.otherStars.map((item) => item.name);
  const parts = [];
  if (lucky.length) parts.push(`六吉${lucky.join("、")}`);
  if (sha.length) parts.push(`六煞${sha.join("、")}`);
  if (other.length) parts.push(other.join("、"));
  return parts.join("；") || "无六吉六煞";
}

function imagerySentence(name: string) {
  const rule = imageryOf(name);
  if (!rule) return `${name}入宫。`;
  return `${name}取象${rule.traditionalImagery}。${rule.plainExplanation}`;
}

function sanfangPalaces(chart: ZiweiChart, palace: ZiweiPalace) {
  return [palace.sanfang.self, palace.sanfang.opposite, palace.sanfang.triadA, palace.sanfang.triadB].map(
    (index) => chart.palacesByBranch[index]
  );
}

function collectSanfangStars(chart: ZiweiChart, palace: ZiweiPalace) {
  return sanfangPalaces(chart, palace).flatMap((item) => item.majorStars.map((star) => star.name));
}

function palaceWeight(palace: ZiweiPalace) {
  let score = palace.majorStars.length * 3 + palace.luckyStars.length + palace.shaStars.length;
  palace.majorStars.forEach((star) => {
    if (star.sihua) score += 2;
  });
  if (palace.isMing || palace.isShen) score += 3;
  if (palace.borrowed) score += 1;
  return score;
}

function overviewParagraphs(chart: ZiweiChart) {
  const who = chart.name ? `${chart.name}，` : "";
  return [
    `${who}${chart.genderLabel}命。${chart.solarText}，${chart.lunarText}，${chart.shichenText}。出生地：${chart.locationText}。`,
    `生年${chart.yearGanzhi}，${chart.yearYinYang}年。${chart.yearBoundaryNote}${chart.leapMonthNote}`,
    `命宫在${chart.mingPalace.ganzhi}，身宫在${chart.shenPalace.ganzhi}，身宫本命职司为${chart.shenPalace.name}。命宫纳音${chart.mingNayinName}，五行属${chart.juElement}，故为${chart.juName}。`,
    `命主${chart.mingZhu}，身主${chart.shenZhu}。紫微在${branchOf(chart.ziweiIndex)}，天府在${branchOf(chart.tianfuIndex)}。`,
    `生年四化：${chart.natalSihua.lu.star}化禄在${chart.natalSihua.lu.palaceName}，${chart.natalSihua.quan.star}化权在${chart.natalSihua.quan.palaceName}，${chart.natalSihua.ke.star}化科在${chart.natalSihua.ke.palaceName}，${chart.natalSihua.ji.star}化忌在${chart.natalSihua.ji.palaceName}。${chart.sihuaSchoolNote}`,
    `大限${chart.daxianDirection}，${chart.juNumber}岁起限。出生地记录说明：出生地只作备注，不改写时辰。`
  ];
}

function patternParagraphs(chart: ZiweiChart) {
  const ming = chart.mingPalace;
  const shen = chart.shenPalace;
  const mingStars = collectSanfangStars(chart, ming);
  const unique = [...new Set(mingStars)];
  const paragraphs = [
    `命宫坐${ming.ganzhi}，主星为${majorLine(ming)}，辅星为${assistLine(ming)}。`,
    `身宫落在本命${shen.name}${shen.ganzhi}，主星为${majorLine(shen)}。命与身若不同宫，早年行事看命宫，中晚年着力点更靠近身宫所在宫职。`
  ];

  ming.majorStars.forEach((star) => {
    paragraphs.push(`命宫${imagerySentence(star.name)}`);
  });
  if (!ming.majorStars.length) {
    paragraphs.push(`命宫无十四主星，阅读时改看对宫${ming.borrowedFrom}的${ming.borrowedStars.join("、") || "星曜"}，对宫星情会折映到命宫，力道通常弱于本宫坐守。`);
  }

  const has = (name: string) => unique.includes(name);
  if (has("紫微") && has("天府")) {
    paragraphs.push("命宫三方四正见到紫微与天府，格局偏向能掌事、也能守成，适合把资源收拢后再分配。");
  }
  if (has("七杀") && has("破军") && has("贪狼")) {
    paragraphs.push("命宫三方会齐杀破狼，人生转折往往来得干脆，适合开创，不适合长期停在同一套流程里。");
  }
  if (has("天机") && has("太阴") && has("天同") && has("天梁")) {
    paragraphs.push("命宫三方见机月同梁，做事偏策划、协调与文书，硬闯硬攻并不是这条线的长处。");
  }
  if (has("太阳") && has("太阴")) {
    paragraphs.push("三方见太阳太阴，公开事务与内部安排都要兼顾，白天对外、夜里收心的节奏比较明显。");
  }
  if (has("武曲") && has("天府")) {
    paragraphs.push("武曲与天府同会，财与库连在一起，进账之后更在意能否留得住。");
  }
  if (!paragraphs.some((text) => text.includes("杀破狼") || text.includes("机月同梁") || text.includes("紫微与天府"))) {
    paragraphs.push(`命宫三方四正的主星组合是${unique.join("、") || "空宫借星"}。下面按这些星的实际落点来读，不另套固定格局名称。`);
  }

  const ji = chart.natalSihua.ji;
  paragraphs.push(`生年${ji.star}化忌落在${ji.palaceName}，这一宫是原局里最容易反复费心的位置。化禄在${chart.natalSihua.lu.palaceName}，资源较容易从该宫流入。`);
  return paragraphs;
}

function twelvePalaceParagraphs(chart: ZiweiChart) {
  const ranked = [...chart.palaces].sort((a, b) => palaceWeight(b) - palaceWeight(a));
  const focus = ranked.slice(0, 4);
  const rest = ranked.slice(4);
  const paragraphs = [
    "十二宫按命宫起逆布。下面先写星曜与四化较密的宫，其余宫只保留落点和必要对照，篇幅随盘面变化。"
  ];

  focus.forEach((palace) => {
    const lines = [
      `${palace.name}${palace.ganzhi}${palace.isMing ? "，此为命宫" : ""}${palace.isShen ? "，身宫同坐此宫" : ""}。主星${majorLine(palace)}。${assistLine(palace)}。`
    ];
    palace.majorStars.slice(0, 2).forEach((star) => {
      lines.push(imagerySentence(star.name));
    });
    const hua = [...palace.majorStars, ...palace.luckyStars].filter((star) => star.sihua);
    if (hua.length) {
      lines.push(`此宫见${hua.map((star) => `${star.name}化${star.sihua}`).join("、")}。`);
    }
    if (palace.shaStars.length >= 2) {
      lines.push(`此宫煞星不止一颗，该宫事务推进时阻力会比较具体。`);
    }
    paragraphs.push(lines.join(""));
  });

  rest.forEach((palace) => {
    const brief = palace.majorStars.length
      ? `${palace.name}${palace.ganzhi}坐${majorLine(palace)}。`
      : `${palace.name}${palace.ganzhi}为空宫，借${palace.borrowedFrom}参考。`;
    paragraphs.push(brief);
  });
  return paragraphs;
}

function domainBlock(title: string, palace: ZiweiPalace, extra: string) {
  return `${title}看${palace.name}${palace.ganzhi}。主星${majorLine(palace)}，${assistLine(palace)}。${extra}`;
}

function domainParagraphs(chart: ZiweiChart) {
  const ming = chart.mingPalace;
  const career = palaceByName(chart, "官禄");
  const wealth = palaceByName(chart, "财帛");
  const love = palaceByName(chart, "夫妻");
  const friends = palaceByName(chart, "交友");
  const home = palaceByName(chart, "田宅");
  const parents = palaceByName(chart, "父母");
  const health = palaceByName(chart, "疾厄");
  const spirit = palaceByName(chart, "福德");
  const travel = palaceByName(chart, "迁移");

  const personality = ming.majorStars[0]
    ? imagerySentence(ming.majorStars[0].name)
    : `命宫空宫，性格底色更多借对宫${ming.borrowedStars.join("、")}来看。`;

  return [
    `性格：${personality}命主${chart.mingZhu}提示一生着力的星，身主${chart.shenZhu}提示身体与行动习惯所靠近的星。`,
    domainBlock("学业", palaceByName(chart, "父母"), "父母宫兼看文书、师长与早年受教育环境。文昌文曲若会照此宫或官禄，考试与证件事务较容易被带动。"),
    domainBlock("事业", career, `迁移宫${travel.ganzhi}主星${majorLine(travel)}，外出、转换跑道时要连同迁移一起看。`),
    domainBlock("财富", wealth, `田宅宫${home.ganzhi}看库藏与不动产，财帛看现金流，两宫不宜混成一句。`),
    domainBlock("感情婚姻", love, "夫妻宫只描述相处结构与课题，不代替当事人自己的选择。"),
    domainBlock("人际关系", friends, `交友宫看平辈、同事与合作对象。兄弟宫${palaceByName(chart, "兄弟").ganzhi}则看手足与近亲平辈。`),
    `家庭：田宅${home.ganzhi}主星${majorLine(home)}；父母${parents.ganzhi}主星${majorLine(parents)}；子女${palaceByName(chart, "子女").ganzhi}主星${majorLine(palaceByName(chart, "子女"))}。三宫分开看居住、长辈与晚辈，不合成一句家运好坏。`,
    `${ZIWEI_HEALTH_NOTE}疾厄宫${health.ganzhi}主星${majorLine(health)}，${assistLine(health)}。福德宫${spirit.ganzhi}主星${majorLine(spirit)}，用来对照精神是否容易紧绷或松弛。`
  ];
}

function daxianParagraphs(chart: ZiweiChart) {
  const paragraphs = [
    `${chart.juName}从虚岁${chart.juNumber}岁起限。${chart.yearYinYang}年${chart.genderLabel}命，大限${chart.daxianDirection}。每一限十年，宫位按命盘地支推进。`
  ];
  chart.daxian.forEach((period) => {
    const palace = chart.palacesByBranch[period.branchIndex];
    const busy = palace.majorStars.length + palace.shaStars.length + palace.luckyStars.length >= 3 || palace.majorStars.some((star) => star.sihua);
    if (busy) {
      paragraphs.push(
        `${period.startAge}至${period.endAge}岁行${period.palaceName}${period.ganzhi}。此限主星${majorLine(palace)}，${assistLine(palace)}。星曜较密，这十年的课题会比较具体，宜按该宫职司来安排进退。`
      );
    } else {
      paragraphs.push(
        `${period.startAge}至${period.endAge}岁行${period.palaceName}${period.ganzhi}，主星${majorLine(palace)}。此限星曜相对疏朗，十年主题比较单纯。`
      );
    }
  });
  return paragraphs;
}

function liunianParagraphs(chart: ZiweiChart) {
  const paragraphs = [
    `以下五年均按各年农历正月初一所在干支独立起盘，不沿用上一年的流年命宫或四化。当前计算起点为${chart.currentYear}年。`
  ];
  chart.liunian.forEach((item) => {
    paragraphs.push(item.summary);
    item.overlayNotes.forEach((note) => paragraphs.push(note));
  });
  return paragraphs;
}

function summaryParagraphs(chart: ZiweiChart) {
  const emptyCount = chart.palaces.filter((item) => item.borrowed).length;
  const current = chart.liunian[0];
  return [
    `${chart.mingPalace.ganzhi}安命，${chart.juName}，命主${chart.mingZhu}。命宫主星是${majorLine(chart.mingPalace)}，身宫落在${chart.shenPalace.name}。`,
    `生年四化把资源推向${chart.natalSihua.lu.palaceName}，把反复课题留在${chart.natalSihua.ji.palaceName}。十二宫里有${emptyCount}宫无十四主星，这些宫要借对宫来读。`,
    `眼下${current.year}年流年命宫叠本命${current.mingNatalPalace}，并走${current.daxian.palaceName}大限。后面几年流年命宫与四化都会改位，不能把今年的句子直接套到下一年。`
  ];
}

export function buildZiweiReport(chart: ZiweiChart): ZiweiReport {
  const sections: ZiweiReportSection[] = [
    section("01", "命盘总览", overviewParagraphs(chart), [
      { label: "命宫", value: `${chart.mingPalace.ganzhi} · ${majorLine(chart.mingPalace)}` },
      { label: "身宫", value: `${chart.shenPalace.ganzhi} · 本命${chart.shenPalace.name}` },
      { label: "五行局", value: `${chart.juName} · 命宫纳音${chart.mingNayinName}` },
      { label: "命主 / 身主", value: `${chart.mingZhu} / ${chart.shenZhu}` },
      { label: "生年四化", value: chart.natalSihua.items.map((item) => `${item.star}化${item.kind}·${item.palaceName}`).join("；") }
    ]),
    section("02", "命格解析", patternParagraphs(chart)),
    section("03", "十二宫分析", twelvePalaceParagraphs(chart)),
    section("04", "人生领域", domainParagraphs(chart)),
    section("05", "大限与人生阶段", daxianParagraphs(chart)),
    section("06", "当前及未来流年", liunianParagraphs(chart)),
    section("07", "综合总结", summaryParagraphs(chart))
  ];

  const headline = `${chart.mingPalace.ganzhi}命 · ${chart.juName}`;
  const headlineNote = `身宫${chart.shenPalace.ganzhi} · 紫微在${branchOf(chart.ziweiIndex)} · ${chart.daxianDirection}`;
  const plainText = [
    headline,
    headlineNote,
    ...sections.flatMap((item) => [`${item.id} ${item.title}`, ...item.paragraphs, ...(item.facts || []).map((fact) => `${fact.label}：${fact.value}`)])
  ].join("\n");
  assertClean(plainText);

  return {
    headline,
    headlineNote,
    hourUnknown: false,
    sections,
    plainText
  };
}

export function reportHasBannedPhrase(report: ZiweiReport) {
  return ZIWEI_BANNED_PHRASES.some((phrase) => report.plainText.includes(phrase));
}
