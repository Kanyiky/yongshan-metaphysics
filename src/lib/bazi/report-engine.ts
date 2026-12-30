import {
  dayMasterKnowledge,
  knowledgeById,
  tenGodKnowledge
} from "../../data/bazi/knowledge";
import { STEM_META } from "./core";
import { PENDING_RULES } from "./rules";
import type { BaziChartResult, BaziProfile, BaziReport, ReportChapter } from "./types";

export const REPORT_DISCLAIMER =
  "本工具依据选定的传统八字命理规则进行历法转换、命盘计算与传统理论分析。不同命理流派在部分计算及判断规则上可能存在差异。相关内容属于传统文化研究与参考，不构成对现实事件的确定性预测。";

function pillarText(chart: BaziChartResult) {
  const hour = chart.pillars.hour
    ? `${chart.pillars.hour.stem}${chart.pillars.hour.branch}`
    : "未知";
  return `年柱${chart.pillars.year.stem}${chart.pillars.year.branch}，月柱${chart.pillars.month.stem}${chart.pillars.month.branch}，日柱${chart.pillars.day.stem}${chart.pillars.day.branch}，时柱${hour}`;
}

function pendingLimitations(chart: BaziChartResult) {
  const items = [
    "当前命盘为演示数据，非真实排盘。13 项核心排盘规则仍待确认，报告只解释演示结构与已实现的基础算法。",
    ...PENDING_RULES.map((rule) => `${rule.name}：${rule.note}`)
  ];
  if (chart.hourUnknown) {
    items.unshift("因出生时辰不详，时柱未知，所有依赖时柱的分析暂无法判断。");
  }
  return items;
}

function chapter(
  id: string,
  title: string,
  conclusion: string,
  evidence: string[],
  theory: string[],
  analysis: string[],
  relations: string[]
): ReportChapter {
  return { id, title, conclusion, evidence, theory, analysis, relations };
}

export function generateBaziReport(profile: BaziProfile, chart: Omit<BaziChartResult, "report">): BaziReport {
  const dayMeta = STEM_META[chart.pillars.day.stem];
  const dayKnow = dayMasterKnowledge(chart.pillars.day.stem);
  const wuxingLines = chart.wuxing.map((item) => `${item.name}出现 ${item.count} 次，来源：${item.sources.join("、") || "无"}`);
  const visibleGods = chart.tenGods.filter((item) => item.count > 0);
  const hourLimit = chart.hourUnknown
    ? "因出生时辰不详，暂无法判断时柱相关内容。"
    : `时柱演示为${chart.pillars.hour?.stem}${chart.pillars.hour?.branch}，仍属演示数据。`;
  const limitations = pendingLimitations({ ...chart, report: { chapters: [], disclaimer: REPORT_DISCLAIMER, limitations: [] } });

  const chapters: ReportChapter[] = [
    chapter(
      "01",
      "命局总览",
      "本页展示的是演示命盘结构，用于核对四柱表格、十神、藏干与纳音的阅读层次，不能当作求测人的真实命局。",
      [
        `称呼：${profile.name || "未填写"}；性别：${profile.gender === "male" ? "男" : profile.gender === "female" ? "女" : "未选择"}。`,
        pillarText(chart),
        `日主演示为${chart.dayMaster}。`,
        hourLimit
      ],
      [
        knowledgeById("chart-month")?.body || "",
        knowledgeById("nayin")?.body || "",
        "四柱分年、月、日、时，日柱天干为日主，是传统观察的中心。"
      ],
      [
        "总览只陈述已经列出的干支、十神与纳音，不推断格局名称或吉凶。",
        chart.relations.length
          ? `演示命盘中可见的干支关系包括：${chart.relations.map((item) => item.detail).join("")}`
          : "演示命盘中未检出需要特别列出的合冲刑害破。",
        "年柱、月柱、日柱的真实推算依赖换年、节气与日柱基准，这些规则仍待确认。"
      ],
      [
        "总览中的四柱将作为后文五行、十神与大运章节的共同依据。",
        "若时柱未知，后文凡涉及时柱的句子都会重复标注限制，避免把缺失值写成零或补造干支。"
      ]
    ),
    chapter(
      "02",
      "日主分析",
      `演示日主为${chart.dayMaster}。日主强弱判断体系仍待确认，本章不给出强、弱或从格结论。`,
      [
        `日柱天干为${chart.pillars.day.stem}，五行属${dayMeta?.elementName || "未知"}，阴阳为${dayMeta?.yinyang === "yang" ? "阳" : "阴"}。`,
        `日支为${chart.pillars.day.branch}，藏干为${chart.pillars.day.hiddenStems.map((item) => `${item.stem}${item.role}`).join("、")}。`,
        hourLimit
      ],
      [
        dayKnow?.body || "",
        knowledgeById("chart-strength")?.body || "",
        knowledgeById("chart-root")?.body || "",
        knowledgeById("chart-appear")?.body || ""
      ],
      [
        `以${chart.pillars.day.stem}为日主时，其余可见天干的十神已在命盘表中列出。`,
        "通根与透干可以在藏干展开后继续观察，但根之深浅与是否得令，须待月令边界和旺衰规则确认。",
        knowledgeById("chart-support")?.body || "",
        knowledgeById("chart-drain")?.body || ""
      ],
      [
        "日主是十神命名的参照，五行数量统计并不直接等于日主强弱。",
        "大运章节若出现生扶或克泄日主的演示干支，也只说明阅读方法，不构成岁运判断。"
      ]
    ),
    chapter(
      "03",
      "五行分析",
      "本章给出演示命盘中天干与地支的五行出现次数，并明确区分数量与旺衰。旺衰规则待确认，不以数量最多视为最旺。",
      wuxingLines,
      [
        knowledgeById("wuxing-generate")?.body || "",
        knowledgeById("wuxing-restrain")?.body || "",
        knowledgeById("chart-wuxing-strength")?.body || ""
      ],
      [
        chart.wuxingStrengthNote,
        `生克流向可按${chart.wuxing.map((item) => item.generate).join("、")}与${chart.wuxing.map((item) => item.restrain).join("、")}对照。`,
        chart.hourUnknown
          ? "时柱未知，五行数量已排除时柱天干与地支，不把缺失时柱计为零次以外的任何补值。"
          : "五行数量统计包含年、月、日、时四柱的天干与地支，藏干另在展开项中列出，不混入本次计数。"
      ],
      [
        "五行来源可以回到四柱表逐字核对。",
        "十神由日主与五行生克共同推出，因此五行章与十神章应对照阅读。"
      ]
    ),
    chapter(
      "04",
      "十神解析",
      "十神以演示日主为参照推出。本章说明分布与传统含义，不把十神写成性格或际遇的确定结论。",
      visibleGods.length
        ? visibleGods.map((item) => `${item.name}共 ${item.count} 处：${item.positions.join("、")}`)
        : ["当前可见柱中未统计到其他十神。"],
      [
        knowledgeById("hidden-stems")?.body || "",
        knowledgeById("chart-god-combo")?.body || "",
        ...visibleGods.slice(0, 4).map((item) => tenGodKnowledge(item.name)?.body || "")
      ],
      [
        ...chart.tenGods.map((item) => `${item.name}：${item.relationToDayMaster}${item.combinations.length ? item.combinations.join("") : ""}`),
        hourLimit
      ],
      [
        "十神位置来自四柱天干与藏干，可在命盘表中复核。",
        "若后续确认格局规则，十神组合才会进入更具体的结构讨论；当前停留在分布说明。"
      ]
    ),
    chapter(
      "05",
      "大运走势",
      "大运顺逆与起运计算方式仍待确认。时间轴上的阶段、年龄与流年干支均为演示数据，只用于核对交互与表格结构。",
      [
        chart.dayunNote,
        `演示阶段共 ${chart.dayun.length} 步：${chart.dayun.map((item) => `${item.ganzhi}（${item.startYear}–${item.endYear}）`).join("、")}。`,
        hourLimit
      ],
      [
        knowledgeById("luck-dayun")?.body || "",
        knowledgeById("luck-liunian")?.body || "",
        knowledgeById("luck-hour-unknown")?.body || ""
      ],
      [
        "阅读大运时，可先看该步干支，再看天干十神，最后对照地支与原局的合冲刑害。",
        "流年表列出十年干支及其与原局、大运的关系说明，便于逐行核对，不讨论具体年份得失。",
        "起运年龄在规则确认前不得当作真实交运岁数。"
      ],
      [
        "大运天干十神仍以演示日主为参照，算法与原局十神相同。",
        "综合解读会再次提醒：岁运文字属于传统文化阅读框架，不是现实事件预测。"
      ]
    ),
    chapter(
      "06",
      "综合解读",
      "综合来看，当前系统已经能够稳定展示资料摘要、四柱表、五行数量、十神分布与大运流年阅读结构；真实排盘仍待 13 项规则确认。",
      [
        pillarText(chart),
        `五行数量：${chart.wuxing.map((item) => `${item.name}${item.count}`).join("、")}。`,
        `已记录待确认规则 ${PENDING_RULES.length} 项。`,
        hourLimit
      ],
      [
        "传统命理阅读通常先定日主，再看月令、五行与十神，最后把大运流年放回原局。",
        knowledgeById("yinyang-wuxing")?.body || "",
        "不同流派在换年、早晚子时、真太阳时与格局取用上可能不同，故本报告保留待确认清单。"
      ],
      [
        "可先核对出生资料是否与摘要一致，再按命盘、五行、十神、大运、报告的顺序阅读。",
        "任何看起来像结论的句子，都只描述演示结构或传统术语，不构成对现实事件的确定性预测。",
        ...limitations.slice(0, 4)
      ],
      [
        "保存命盘时会一并写入本报告、算法版本与规则版本，再次打开时读取原保存内容，不重新生成。",
        REPORT_DISCLAIMER
      ]
    )
  ];

  return {
    chapters,
    disclaimer: REPORT_DISCLAIMER,
    limitations
  };
}

export function reportPlainText(report: BaziReport) {
  return report.chapters
    .map((chapterItem) => {
      return [
        `${chapterItem.id} ${chapterItem.title}`,
        `本章结论：${chapterItem.conclusion}`,
        `命盘依据：${chapterItem.evidence.join(" ")}`,
        `相关传统理论：${chapterItem.theory.join(" ")}`,
        `具体分析：${chapterItem.analysis.join(" ")}`,
        `与其他命盘信息的关联：${chapterItem.relations.join(" ")}`
      ].join("\n");
    })
    .join("\n\n");
}
