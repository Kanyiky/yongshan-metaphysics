/**
 * 七节精简专业报告。专业排盘独立展示，阅读报告只保留真正有用的分析。
 */
import { BRANCHES } from "./data/constants";
import { topicLabel } from "./question-validator";
import type { DaliurenChart, DaliurenReport, ReportSection } from "./types";

export const DALIUREN_BANNED_PHRASES = [
  "从传统命理来看",
  "需要结合实际情况",
  "整体来看有利也有不利",
  "具有一定的参考价值",
  "过去现在未来",
  "初传代表过去",
  "中传代表现在",
  "末传代表未来"
] as const;

export const DALIUREN_EXTREME_PHRASES = ["死亡", "必然灾祸", "一定成功", "必然成功", "必死"] as const;

function assertClean(text: string) {
  for (const phrase of DALIUREN_BANNED_PHRASES) {
    if (text.includes(phrase)) throw new Error(`报告含有禁用套话：${phrase}`);
  }
  for (const phrase of DALIUREN_EXTREME_PHRASES) {
    if (text.includes(phrase)) throw new Error(`报告含有极端论断：${phrase}`);
  }
  return text;
}

function section(id: ReportSection["id"], title: string, paragraphs: string[]): ReportSection {
  paragraphs.forEach(assertClean);
  return { id, title, paragraphs };
}

export function reportHasBannedPhrase(report: DaliurenReport) {
  const text = [report.headline, report.headlineNote, ...report.sections.flatMap((item) => item.paragraphs)].join("\n");
  return DALIUREN_BANNED_PHRASES.some((phrase) => text.includes(phrase));
}

export function buildDaliurenReport(chart: DaliurenChart): DaliurenReport {
  const { calendar, tiandipan, sike, sanchuan, tianjiang, analysis } = chart;
  const timeLabel = chart.input.customTime ? "重新指定的起课时间" : "当前起课时间";
  const asked = chart.questionCheck.topicOnlyMode
    ? `占问主题：${analysis.topicLabel}。具体问题未填写，按主题起课。`
    : `占问主题：${analysis.topicLabel}。具体问题：${chart.questionCheck.question}`;

  const panLines = BRANCHES.map((earth) => {
    const heaven = tiandipan.earthToHeaven[earth];
    return `地${earth}上见天${heaven}，乘${tianjiang.heavenToGeneral[heaven]}`;
  });

  const sections: ReportSection[] = [
    section("01", "起课信息", [
      `${timeLabel}：${calendar.solarText} ${calendar.clockText}，时区 ${calendar.timeZone}。${calendar.lunarText}。`,
      `四柱：${calendar.pillars.year}年 ${calendar.pillars.month}月 ${calendar.pillars.day}日 ${calendar.pillars.hour}时。日干${calendar.pillars.dayStem}，日支${calendar.pillars.dayBranch}，占时${calendar.occupyHour}。`,
      `中气${calendar.yueJiang.zhongqi}交节于${calendar.yueJiang.zhongqiMoment.shanghaiText}（北京时间），月将${calendar.yueJiang.branch}${calendar.yueJiang.name}。月将按中气切换，不按农历月份。`,
      `昼夜按卯酉分界：占时${calendar.occupyHour}属${calendar.dayNight}，用${calendar.dayNight}贵人${tianjiang.guiRenBranch}，临地盘${tianjiang.guiRenEarth}，天将${tianjiang.direction}布。`,
      `日柱旬首${calendar.xunShou}，旬空${calendar.xunKong[0]}${calendar.xunKong[1]}。${asked}`
    ]),
    section("02", "天地盘", [
      `月将${tiandipan.yueJiang}加占时${tiandipan.occupyHour}。${tiandipan.fuYin ? "本课天地盘同位，为伏吟。" : tiandipan.fanYin ? "本课天地盘相冲，为返吟。" : "天盘顺布十二宫。"}`,
      panLines.join("；") + "。",
      "完整十二宫天地盘与十二天将另在专业排盘中展开，此处只列各宫所乘，便于核对。"
    ]),
    section("03", "四课", [
      sike.items
        .map((item) => `${item.label}：上神${item.upper}${item.upperElement}${item.upperYinYang}，下神${item.lower}${item.lowerElement}${item.lowerYinYang}，${item.relationText}`)
        .join("。") + "。",
      `日干寄宫${sike.lodging}，干上${sike.ganShang}，支上${sike.zhiShang}。四课去重后得${sike.uniqueCount}课。`
    ]),
    section("04", "三传", [
      `发传宗门：${sanchuan.zongMen}，课体${sanchuan.keTi}。${sanchuan.reason}`,
      sanchuan.items
        .map(
          (item) =>
            `${item.role}${item.branch}${item.element}${item.yinYang}，六亲${item.liuQin}，天将${item.tianJiang}，临地盘${item.earth}${item.xunKong ? "，旬空" : ""}。${item.relations.join("，")}`
        )
        .join(" "),
      "三传表示事情发动、承接与收束的次序，不把初传、中传、末传机械写成过去、现在、未来。"
    ]),
    section("05", "课体分析", [
      `本课命中${sanchuan.zongMen}门，课体为${sanchuan.keTi}。`,
      sanchuan.reason,
      chart.shensha.keTi.map((item) => `${item.name}：${item.note}`).join(" "),
      `辅助神煞：旬空${chart.shensha.xunKong.join("")}，驿马${chart.shensha.yiMa}，桃花${chart.shensha.taoHua}。神煞只作参考，断事仍以四课三传为主。`
    ]),
    section("06", "事项判断", [
      analysis.judgment,
      ...analysis.coreFactors
    ]),
    section("07", "综合结论", [
      analysis.conclusion,
      chart.input.natalNote || chart.input.natalYear || chart.input.gender
        ? `本命资料仅作记录：${[chart.input.gender === "male" ? "男" : chart.input.gender === "female" ? "女" : "", chart.input.natalYear, chart.input.natalNote].filter(Boolean).join("，")}。起课仍以占问时刻为准。`
        : "本次未填写本命资料，起课只按占问时刻。"
    ])
  ];

  const headline = `${sanchuan.zongMen} · ${sanchuan.chu}${sanchuan.zhong}${sanchuan.mo}`;
  const headlineNote = `${calendar.pillars.day}日 ${calendar.yueJiang.branch}将 ${calendar.occupyHour}时 · ${analysis.judgment}`;
  assertClean(headline);
  assertClean(headlineNote);

  return { headline, headlineNote, sections };
}

export function reportMentionsTopic(report: DaliurenReport, topic: DaliurenChart["input"]["topic"]) {
  return report.sections.some((sectionItem) => sectionItem.paragraphs.some((text) => text.includes(topicLabel(topic))));
}
