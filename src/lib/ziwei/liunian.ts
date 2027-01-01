/**
 * 流年逐年独立计算。每年重算干支、流年命宫、流年十二宫、流年四化，并对照本命盘与所属大限。
 */
import { Lunar } from "lunar-typescript";
import { daxianAtAge } from "./daxian";
import { PALACE_NAMES, BRANCHES, branchOf, palaceBranchOf, wrap12 } from "./data/palaces";
import { SIHUA_ORDER, sihuaOfStem } from "./data/sihua";
import type {
  ZiweiChart,
  ZiweiDaxianPeriod,
  ZiweiLiunianPalace,
  ZiweiLiunianYear,
  ZiweiPalace,
  ZiweiSihuaSet,
  ZiweiStar
} from "./types";

type LiunianSource = {
  palacesByBranch: ZiweiPalace[];
  natalSihua: ZiweiSihuaSet;
  daxian: ZiweiDaxianPeriod[];
  lunar: { year: number };
  yearBranch: string;
};

function yearGanzhiOf(year: number) {
  return Lunar.fromYmd(year, 1, 1).getYearInGanZhi();
}

function liunianSihua(stem: string, palacesByBranch: ZiweiPalace[], stars: ZiweiStar[]): ZiweiSihuaSet {
  const row = sihuaOfStem(stem);
  const items = SIHUA_ORDER.map((kind) => {
    const starName = row[kind];
    const found = stars.find((item) => item.name === starName);
    if (!found) throw new Error(`流年四化星曜未入盘：${starName}`);
    return {
      kind,
      star: starName,
      branchIndex: found.branchIndex,
      palaceName: palacesByBranch[found.branchIndex].name
    };
  });
  return {
    stem,
    lu: items[0],
    quan: items[1],
    ke: items[2],
    ji: items[3],
    items
  };
}

function palaceStars(palace: ZiweiPalace) {
  return [...palace.majorStars, ...palace.luckyStars, ...palace.shaStars, ...palace.otherStars];
}

function starLine(palace: ZiweiPalace) {
  const majors = palace.majorStars.map((item) => item.name);
  if (majors.length) return majors.join("、");
  if (palace.borrowed) return `空宫，借对宫${palace.borrowedFrom}${palace.borrowedStars.join("、") || "无主星"}参考`;
  return "无十四主星";
}

export function computeLiunianYear(chart: LiunianSource, year: number): ZiweiLiunianYear {
  const yearGanzhi = yearGanzhiOf(year);
  const yearStem = yearGanzhi.slice(0, 1);
  const yearBranch = yearGanzhi.slice(1);
  const yearBranchIndex = BRANCHES.indexOf(yearBranch as (typeof BRANCHES)[number]);
  if (yearBranchIndex < 0) throw new Error(`无法识别流年地支：${yearBranch}`);

  const xuAge = year - chart.lunar.year + 1;
  const mingBranchIndex = yearBranchIndex;
  const mingNatal = chart.palacesByBranch[mingBranchIndex];
  const palaces: ZiweiLiunianPalace[] = PALACE_NAMES.map((name, order) => {
    const branchIndex = palaceBranchOf(mingBranchIndex, order);
    return {
      name,
      natalPalaceName: chart.palacesByBranch[branchIndex].name,
      branchIndex,
      branch: branchOf(branchIndex)
    };
  });

  const stars = chart.palacesByBranch.flatMap((palace) => palaceStars(palace));
  const sihua = liunianSihua(yearStem, chart.palacesByBranch, stars);
  const daxian = daxianAtAge(chart.daxian, xuAge);
  const daxianPalace = chart.palacesByBranch[daxian.branchIndex];
  const overlayNotes: string[] = [];

  overlayNotes.push(
    `${year}年流年干支${yearGanzhi}，流年命宫落在本命${mingNatal.name}（${mingNatal.ganzhi}），该宫本命星曜为${starLine(mingNatal)}。`
  );
  overlayNotes.push(
    `此年虚岁${xuAge}，行${daxian.direction}第${daxian.index + 1}大限，大限宫在本命${daxian.palaceName}${daxian.ganzhi}，大限宫主星为${starLine(daxianPalace)}。`
  );

  sihua.items.forEach((item) => {
    const natalPalace = chart.palacesByBranch[item.branchIndex];
    const liunianPalace = palaces.find((entry) => entry.branchIndex === item.branchIndex);
    overlayNotes.push(
      `流年${yearStem}干使${item.star}化${item.kind}，落在本命${natalPalace.name}、流年${liunianPalace?.name || "未知宫"}。`
    );
  });

  const natalJiPalace = chart.natalSihua.ji.palaceName;
  if (sihua.ji.palaceName === natalJiPalace) {
    overlayNotes.push(`流年化忌与生年化忌同落本命${natalJiPalace}，这一宫的课题在该年会被再次提起。`);
  } else {
    overlayNotes.push(`生年化忌在本命${natalJiPalace}，流年化忌改落本命${sihua.ji.palaceName}，两处课题并不重叠。`);
  }

  if (daxian.branchIndex === mingBranchIndex) {
    overlayNotes.push(`流年命宫与当前大限同宫，该年人事重点与这十年的宫位主题叠在一起。`);
  } else if (wrap12(daxian.branchIndex + 6) === mingBranchIndex) {
    overlayNotes.push(`流年命宫正冲当前大限宫，该年变动感通常强于大限内部的平稳年份。`);
  } else if (wrap12(daxian.branchIndex + 4) === mingBranchIndex || wrap12(daxian.branchIndex + 8) === mingBranchIndex) {
    overlayNotes.push(`流年命宫与当前大限构成三合，该年进展多半顺着这十年的主轴展开。`);
  } else {
    overlayNotes.push(`流年命宫与当前大限既非同宫也非对冲三合，该年议题更多落在流年命宫自己的宫位上。`);
  }

  const luckyOnMing = mingNatal.luckyStars.map((item) => item.name);
  const shaOnMing = mingNatal.shaStars.map((item) => item.name);
  if (luckyOnMing.length) overlayNotes.push(`流年命宫本命见六吉${luckyOnMing.join("、")}。`);
  if (shaOnMing.length) overlayNotes.push(`流年命宫本命见六煞${shaOnMing.join("、")}。`);

  const summary = [
    `${year}年${yearGanzhi}，虚岁${xuAge}。`,
    `流年命宫在${branchOf(mingBranchIndex)}，对应本命${mingNatal.name}。`,
    `流年四化为${sihua.lu.star}禄、${sihua.quan.star}权、${sihua.ke.star}科、${sihua.ji.star}忌。`,
    `所叠大限为${daxian.startAge}至${daxian.endAge}岁、本命${daxian.palaceName}。`
  ].join("");

  return {
    year,
    yearGanzhi,
    yearStem,
    yearBranch,
    yearBranchIndex,
    xuAge,
    mingBranchIndex,
    mingNatalPalace: mingNatal.name,
    palaces,
    sihua,
    daxian,
    overlayNotes,
    summary
  };
}

export function buildLiunianYears(chart: LiunianSource, _birthLunarYear: number, currentYear: number) {
  return Array.from({ length: 5 }, (_, index) => computeLiunianYear(chart, currentYear + index));
}

export function liunianFingerprint(item: ZiweiLiunianYear) {
  return [
    item.year,
    item.yearGanzhi,
    item.mingNatalPalace,
    item.sihua.items.map((entry) => `${entry.star}${entry.kind}${entry.palaceName}`).join(","),
    item.summary,
    item.overlayNotes.join("|")
  ].join("::");
}
