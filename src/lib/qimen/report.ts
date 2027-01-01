/**
 * 六节奇门报告。只写本局复核字段与主题判断，不写套话。
 */
import { BOARD_GRID, PALACES } from "./data/palaces";
import type { QimenChart, QimenReport, ReportSection } from "./types";

export const QIMEN_BANNED_PHRASES = [
  "从传统命理来看",
  "需要结合实际情况",
  "整体来看有利也有不利",
  "具有一定的参考价值"
] as const;

export const QIMEN_EXTREME_PHRASES = ["死亡", "必然灾祸", "一定成功", "必然成功", "必死"] as const;

function assertClean(text: string) {
  for (const phrase of QIMEN_BANNED_PHRASES) {
    if (text.includes(phrase)) throw new Error(`报告含有禁用套话：${phrase}`);
  }
  for (const phrase of QIMEN_EXTREME_PHRASES) {
    if (text.includes(phrase)) throw new Error(`报告含有极端论断：${phrase}`);
  }
  return text;
}

function section(id: ReportSection["id"], title: string, paragraphs: string[]): ReportSection {
  paragraphs.forEach(assertClean);
  return { id, title, paragraphs };
}

function palaceLine(chart: QimenChart, id: keyof typeof PALACES) {
  const palace = chart.board.palaces[id];
  const marks = [
    palace.kongWang ? "空" : "",
    palace.yiMa ? "马" : "",
    ...palace.patternMarks
  ].filter(Boolean);
  const hosted = palace.hostedStem ? ` 寄${palace.hostedStem}` : "";
  const star = palace.hostedStar ? `${palace.star}/${palace.hostedStar}` : palace.star;
  return `${palace.name}：${palace.god || "—"} ${star || "—"} ${palace.door || "—"} 天${palace.heavenStem || "—"}${hosted} 地${palace.earthStem}${marks.length ? ` 〔${marks.join(" ")}〕` : ""}`;
}

export function buildQimenReport(chart: QimenChart): QimenReport {
  const { calendar, chaibu, board, analysis } = chart;
  const timeLabel = chart.input.customTime ? "重新指定的起局时间" : "当前起局时间";
  const asked = chart.questionCheck.topicOnlyMode
    ? `占问主题：${analysis.topicLabel}${analysis.subtypeLabel ? `·${analysis.subtypeLabel}` : ""}。具体问题未填写，按主题排局。`
    : `占问主题：${analysis.topicLabel}${analysis.subtypeLabel ? `·${analysis.subtypeLabel}` : ""}。具体问题：${chart.questionCheck.question}`;

  const sections: ReportSection[] = [
    section("01", "起局信息", [
      `${timeLabel}：${calendar.solarText} ${calendar.clockText}，时区 ${calendar.timeZone}。`,
      `四柱：${calendar.pillars.year}年 ${calendar.pillars.month}月 ${calendar.pillars.day}日 ${calendar.pillars.hour}时。${calendar.lunarText}。`,
      `节气：${chaibu.jieqiName}，交节时刻 ${chaibu.jieqiShanghaiText}（北京时间）。`,
      `符头 ${chaibu.fuTouGanZhi}，${chaibu.yuanLabel}，${chaibu.juLabel}。`,
      `旬首 ${board.zhi.xunShou}${board.zhi.xunYi}，值符 ${board.zhi.zhiFuStar} 落${PALACES[board.zhi.zhiFuPalace].name}，值使 ${board.zhi.zhiShiDoor} 落${PALACES[board.zhi.zhiShiPalace].name}。`,
      asked
    ]),
    section("02", "九宫局盘", [
      "局盘按洛书排列：上排巽四、离九、坤二，中排震三、中五、兑七，下排艮八、坎一、乾六。中五宫寄坤二宫。",
      ...BOARD_GRID.flat().map((id) => palaceLine(chart, id))
    ]),
    section("03", "核心判断", [analysis.coreJudgement]),
    section("04", "关键宫位分析", analysis.focuses.map((item) => item.summary)),
    section("05", "变化与阻碍", analysis.obstacleNotes),
    section("06", "结论与参考建议", [
      analysis.coreJudgement,
      ...analysis.advice,
      "以上只按本局门星神干与已成立格局说明趋向，供对照事实使用。"
    ])
  ];

  const headline = `${chaibu.juLabel} · ${board.zhi.zhiFuStar}值符 · ${board.zhi.zhiShiDoor}值使`;
  const headlineNote = analysis.coreJudgement;
  const plainText = [headline, headlineNote, ...sections.flatMap((item) => [`${item.id} ${item.title}`, ...item.paragraphs])].join("\n");
  assertClean(plainText);

  return {
    headline,
    headlineNote,
    juLabel: chaibu.juLabel,
    sections,
    plainText
  };
}

export function reportHasBannedPhrase(report: QimenReport) {
  return QIMEN_BANNED_PHRASES.some((phrase) => report.plainText.includes(phrase));
}

export function reportHasExtremePhrase(report: QimenReport) {
  return QIMEN_EXTREME_PHRASES.some((phrase) => report.plainText.includes(phrase));
}
