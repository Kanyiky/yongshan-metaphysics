/**
 * 面向普通用户的五章阅读型报告。
 * 后台可以算完全部卦象，但只有通过筛选的内容进入最终交付。
 */
import { topicLabel } from "./casting";
import { admitParagraphs, buildFactBook, filterClaims, type ReportClaim } from "./filter";
import { focusLabels } from "./question-validator";
import { TOPIC_FOCUS } from "./rules-db/topics";
import { isStrongState, isWeakState } from "./wuxing";
import type {
  AnalysisResult,
  CastDetail,
  Hexagram,
  MeihuaReading,
  MeihuaReport,
  QuestionAcceptance,
  QuestionFocus,
  ReportChapter,
  TiYongRelation,
  TopicId
} from "./types";

export const MEIHUA_REPORT_DISCLAIMER =
  "以上内容依据传统梅花易数体用、互变与四时旺衰规则整理，仅供传统文化研究参考，不构成对现实事件的确定性预测。";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function chapter(id: ReportChapter["id"], title: string, paragraphs: string[]): ReportChapter {
  return { id, title, paragraphs: admitParagraphs(paragraphs) };
}

function relationPlain(relation: TiYongRelation): string {
  if (relation === "用生体") return "外部条件对问事主体有生助";
  if (relation === "体生用") return "主体需要为所问之事付出气力";
  if (relation === "体克用") return "主体对所问之事仍有制约和推动的余地";
  if (relation === "用克体") return "外部因素对主体形成压力";
  return "主体与所问之事气势接近";
}

function strengthPlain(state: AnalysisResult["tiStrength"]["state"], who: "主体" | "外部"): string {
  if (state === "旺" || state === "相") return `${who}此时力量较足`;
  if (state === "休") return `${who}此时力量平常`;
  return `${who}此时力量偏弱`;
}

function askedLabel(questionCheck: QuestionAcceptance, topic: TopicId) {
  if (questionCheck.topicOnlyMode) return `${topicLabel(topic)}这一主题`;
  return `「${questionCheck.question}」`;
}

function castingChapter(
  cast: CastDetail,
  topic: TopicId,
  questionCheck: QuestionAcceptance,
  ben: Hexagram,
  hu: Hexagram,
  bian: Hexagram,
  analysis: AnalysisResult
): string[] {
  const questionLine = questionCheck.topicOnlyMode
    ? `用户问题：未填写具体事件，仅选择主题「${topicLabel(topic)}」。`
    : `用户问题：${questionCheck.question}`;
  const facts = [
    `本卦：${ben.fullName}（上${ben.upper.name}、下${ben.lower.name}）`,
    `互卦：${hu.fullName}（上${hu.upper.name}、下${hu.lower.name}）`,
    `变卦：${bian.fullName}（上${bian.upper.name}、下${bian.lower.name}）`,
    `动爻：${analysis.tiYong.movingLineName}`,
    `体卦：${analysis.originalTi.name}${analysis.originalTi.element}，位于${analysis.tiYong.tiPosition === "upper" ? "上" : "下"}卦`,
    `用卦：${analysis.originalYong.name}${analysis.originalYong.element}，位于${analysis.tiYong.yongPosition === "upper" ? "上" : "下"}卦`
  ];
  if (cast.method === "time") {
    const solar = `${cast.solar.year}年${cast.solar.month}月${cast.solar.day}日 ${pad(cast.solar.hour)}:${pad(cast.solar.minute)}`;
    return [
      `起卦方式：时间起卦`,
      `起卦时间：${solar}（${cast.timeZone}），对应${cast.lunarText}`,
      questionLine,
      ...facts
    ];
  }
  return [
    `起卦方式：数字起卦`,
    `原始数字：${cast.raw.n1}、${cast.raw.n2}、${cast.raw.n3}`,
    `旺衰参照时刻：${cast.lunarText}（${cast.timeZone}）`,
    questionLine,
    ...facts
  ];
}

function overallTone(analysis: AnalysisResult): string {
  if (analysis.trend === "较顺" || analysis.trend === "偏顺") {
    return analysis.relationShift.from !== analysis.relationShift.to
      ? "整体仍有推进余地，但后段条件会发生变化，不能只按开端的顺利程度来看"
      : "整体条件偏向可以推进，但仍要看主体能否把眼前力量用在实处";
  }
  if (analysis.trend === "平稳") {
    return "整体没有一边倒的助力或阻力，事情更取决于后续是否持续用力、条件是否跟上";
  }
  if (analysis.trend === "宜慎") {
    return "整体宜谨慎推进，眼下并非全无机会，但消耗或牵制已经比较明显";
  }
  return "整体阻力偏大，眼下不宜把事情看成可以轻松做成";
}

function favorableFactors(analysis: AnalysisResult): string[] {
  const items: string[] = [];
  if (analysis.originalRelation === "用生体" || analysis.originalRelation === "体克用" || analysis.originalRelation === "体用比和") {
    if (!(analysis.originalRelation === "体克用" && isWeakState(analysis.tiStrength.state))) {
      items.push(relationPlain(analysis.originalRelation));
    }
  }
  if (isStrongState(analysis.tiStrength.state)) items.push("问事主体此时力量较足，较能承担眼前局面");
  if (isWeakState(analysis.yongStrength.state) && analysis.originalRelation === "用克体") {
    items.push("外部压力本身不强，阻力有减弱的一面");
  }
  if (analysis.huUpperToOriginalTi.relation === "用生体" || analysis.huUpperToOriginalTi.relation === "体用比和") {
    items.push("事情中段有一方力量对主体形成扶助");
  } else if (analysis.huLowerToOriginalTi.relation === "用生体" || analysis.huLowerToOriginalTi.relation === "体用比和") {
    items.push("事情中段有一方力量对主体形成扶助");
  }
  if (analysis.bianNewYongToOriginalTi.relation === "用生体" || analysis.bianNewYongToOriginalTi.relation === "体用比和") {
    items.push("变化之后，新出现的外部作用对主体较为有利");
  }
  return items;
}

function unfavorableFactors(analysis: AnalysisResult): string[] {
  const items: string[] = [];
  if (analysis.originalRelation === "用克体") items.push("开端时外部因素压过主体");
  if (analysis.originalRelation === "体生用") items.push("开端时主体需要持续付出，事情不容易轻松推进");
  if (analysis.originalRelation === "体克用" && isWeakState(analysis.tiStrength.state)) {
    items.push("主体虽有制约之名，但此时力量偏弱，实际推动力要打折扣");
  }
  if (isWeakState(analysis.tiStrength.state) && analysis.originalRelation !== "体克用") {
    items.push("问事主体此时力量偏弱");
  }
  if (isStrongState(analysis.yongStrength.state) && analysis.originalRelation === "用克体") {
    items.push("外部压力此时本身有力");
  }
  if (analysis.huUpperToOriginalTi.relation === "用克体" || analysis.huLowerToOriginalTi.relation === "用克体") {
    items.push("事情中段会出现对主体不利的牵制");
  }
  if (analysis.relationShift.from !== analysis.relationShift.to) {
    items.push(`变化之后，主体与所问之事的关系由「${relationPlain(analysis.relationShift.from)}」转为「${relationPlain(analysis.relationShift.to)}」`);
  }
  if (analysis.bianNewYongToOriginalTi.relation === "体生用" || analysis.bianNewYongToOriginalTi.relation === "用克体") {
    items.push("后段需要更多付出，或会重新遇到外部压力");
  }
  return items;
}

function currentState(ben: Hexagram, analysis: AnalysisResult): string {
  if (analysis.relationShift.from !== analysis.relationShift.to) {
    return `事情目前停在${ben.fullName}所示的开端格局里，真正的转折要到变化之后才会显现`;
  }
  if (analysis.originalRelation === "用克体") return "事情目前处在外部压力较明显的阶段";
  if (analysis.originalRelation === "体生用") return "事情目前处在需要主体持续投入的阶段";
  if (analysis.originalRelation === "用生体") return "事情目前处在外部条件仍能托住主体的阶段";
  if (analysis.originalRelation === "体克用") return "事情目前处在主体尚能把握节奏的阶段";
  return "事情目前处在双方力量接近、尚未明显拉开的阶段";
}

function coreJudgmentClaims(
  reading: Omit<MeihuaReading, "report">
): ReportClaim[] {
  const { analysis, ben, questionCheck, input } = reading;
  const favorable = favorableFactors(analysis);
  const unfavorable = unfavorableFactors(analysis);
  const asked = askedLabel(questionCheck, input.topic);
  const first = `就${asked}来看，${overallTone(analysis)}。${currentState(ben, analysis)}。判断同时参考了开端时主体与所问之事的作用、双方此时的力量，以及中段和变化之后是否转向，而不是只凭一条生克关系下结论。`;
  const favorText = favorable.length ? `主要有利因素：${favorable.join("；")}。` : "眼下没有特别突出的有利因素，不宜把局面写成一面倒的顺利。";
  const unfavorText = unfavorable.length ? `主要不利因素：${unfavorable.join("；")}。` : "眼下没有特别突出的不利因素，但仍不能把传统判断写成必然结果。";
  const uncertainty = analysis.uncertainty.filter((item) => !item.includes("未填写具体事件")).join("");
  const second = `${favorText}${unfavorText}${uncertainty ? uncertainty : "现有卦象可以给出方向，但仍保留现实条件带来的不确定性。"}`;
  return [
    {
      id: "core-1",
      chapter: "02",
      text: first,
      evidenceKeys: ["tiyong.relation", "season.ti", "trend", "cast.ready"],
      ruleOk: true,
      topics: "*",
      impact: true,
      claimKey: "core-overall",
      polarity: "mixed"
    },
    {
      id: "core-2",
      chapter: "02",
      text: second,
      evidenceKeys: ["tiyong.relation", "hu.upper.relation", "bian.newYong.relation", "season.yong"],
      ruleOk: true,
      topics: "*",
      impact: true,
      claimKey: "core-factors",
      polarity: "mixed"
    }
  ];
}

function keyFactorClaims(reading: Omit<MeihuaReading, "report">): ReportClaim[] {
  const { analysis, hu, bian, ben } = reading;
  const claims: ReportClaim[] = [
    {
      id: "key-tiyong",
      chapter: "03",
      text: `体卦代表这次占问中的主体，用卦代表与主体发生作用的对象或外部因素。本次体卦为${analysis.originalTi.name}${analysis.originalTi.element}，用卦为${analysis.originalYong.name}${analysis.originalYong.element}。二者关系为${analysis.originalRelation}，也就是${relationPlain(analysis.originalRelation)}。`,
      evidenceKeys: ["tiyong.relation", "originalTi.name", "originalYong.name"],
      ruleOk: true,
      topics: "*",
      impact: true,
      claimKey: "factor-tiyong",
      polarity: "neutral"
    }
  ];

  const seasonImpact =
    isWeakState(analysis.tiStrength.state) ||
    isStrongState(analysis.tiStrength.state) ||
    isWeakState(analysis.yongStrength.state) ||
    isStrongState(analysis.yongStrength.state);
  if (seasonImpact) {
    claims.push({
      id: "key-season",
      chapter: "03",
      text: `按占问时所在的${analysis.tiStrength.season}季来看，${strengthPlain(analysis.tiStrength.state, "主体")}（${analysis.originalTi.element}处${analysis.tiStrength.state}），${strengthPlain(analysis.yongStrength.state, "外部")}（${analysis.originalYong.element}处${analysis.yongStrength.state}）。力量强弱会改变同一生克关系实际能发挥到什么程度。`,
      evidenceKeys: ["season.ti", "season.yong"],
      ruleOk: true,
      topics: "*",
      impact: true,
      claimKey: "factor-season",
      polarity: "neutral"
    });
  }

  const huHelps =
    ["用生体", "体用比和"].includes(analysis.huUpperToOriginalTi.relation) ||
    ["用生体", "体用比和"].includes(analysis.huLowerToOriginalTi.relation);
  const huHurts =
    analysis.huUpperToOriginalTi.relation === "用克体" || analysis.huLowerToOriginalTi.relation === "用克体";
  const huDiffers =
    analysis.huUpperToOriginalTi.relation !== analysis.originalRelation ||
    analysis.huLowerToOriginalTi.relation !== analysis.originalRelation;
  if (huHelps || huHurts || huDiffers) {
    claims.push({
      id: "key-hu",
      chapter: "03",
      text: `互卦${hu.fullName}用来观察事情走到中间时的变化。比较时一律以本卦主体为基准：上互${analysis.huUpperToOriginalTi.actor.name}${analysis.huUpperToOriginalTi.actor.element}对主体为${analysis.huUpperToOriginalTi.relation}，${analysis.huUpperToOriginalTi.plain}；下互${analysis.huLowerToOriginalTi.actor.name}${analysis.huLowerToOriginalTi.actor.element}对主体为${analysis.huLowerToOriginalTi.relation}，${analysis.huLowerToOriginalTi.plain}。`,
      evidenceKeys: ["hu.upper.relation", "hu.lower.relation"],
      ruleOk: true,
      topics: "*",
      impact: true,
      claimKey: "factor-hu",
      polarity: "neutral"
    });
  }

  if (bian.fullName !== ben.fullName) {
    const shiftText =
      analysis.relationShift.from !== analysis.relationShift.to
        ? `开端关系是${analysis.originalRelation}，变化之后转为${analysis.bianNewYongToOriginalTi.relation}。`
        : `变化之后，主体与所问之事的作用方向仍与开端一致。`;
    claims.push({
      id: "key-bian",
      chapter: "03",
      text: `动爻在${analysis.tiYong.movingLineName}，变出的新作用一方是${analysis.bianNewYong.name}${analysis.bianNewYong.element}。它相对本卦主体为${analysis.bianNewYongToOriginalTi.relation}，${analysis.bianNewYongToOriginalTi.plain}。变卦为${bian.fullName}。${shiftText}`,
      evidenceKeys: ["bian.newYong.relation", "shift.changed"],
      ruleOk: true,
      topics: "*",
      impact: true,
      claimKey: "factor-bian",
      polarity: "neutral"
    });
  }

  claims.push({
    id: "key-moving",
    chapter: "03",
    text: `事情的发动点在${analysis.tiYong.movingLineName}，也就是${analysis.tiYong.movingIn === "upper" ? "上" : "下"}卦这一侧。因此主体取${analysis.originalTi.name}，与之作用的一方取${analysis.originalYong.name}。`,
    evidenceKeys: ["originalTi.name", "originalYong.name"],
    ruleOk: true,
    topics: "*",
    impact: true,
    claimKey: "factor-moving",
    polarity: "neutral"
  });

  return claims;
}

function topicScene(topic: TopicId, focuses: QuestionFocus[], questionCheck: QuestionAcceptance): string {
  const focus = TOPIC_FOCUS[topic];
  const asked = questionCheck.topicOnlyMode ? "" : questionCheck.question;
  const focusText = focusLabels(focuses).join("、");
  const scenes: Record<TopicId, string> = {
    career: asked
      ? `围绕「${asked}」，这里只谈事业推进、职责承担、外部阻碍和事情能否展开，重点落在${focusText}。`
      : `这里只就事业主题，概括说明推进条件、职责承担和可能阻碍。`,
    wealth: asked
      ? `围绕「${asked}」，这里只谈财务进出、收益条件、能否守住所得和现实风险，重点落在${focusText}。`
      : `这里只就财运主题，概括说明进出节奏、收益条件和需要留意的风险。`,
    love: asked
      ? `围绕「${asked}」，这里只谈双方意向、回应快慢、互动状态和关系变化，重点落在${focusText}。`
      : `这里只就感情主题，概括说明互动是否顺接、回应是否跟得上。`,
    marriage: asked
      ? `围绕「${asked}」，这里只谈双方是否相安、关系能否落实和后续是否稳定，重点落在${focusText}。`
      : `这里只就婚姻主题，概括说明双方是否相安、后续是否稳定。`,
    study: asked
      ? `围绕「${asked}」，这里只谈学习状态、考试准备、理解进度和相关变化，重点落在${focusText}。`
      : `这里只就学业主题，概括说明学习进度和准备是否跟得上。`,
    cooperation: asked
      ? `围绕「${asked}」，这里只谈双方能否共事、配合是否对等和中途是否生变，重点落在${focusText}。`
      : `这里只就合作主题，概括说明配合条件和中途变化。`,
    travel: asked
      ? `围绕「${asked}」，这里只谈行程是否顺遂、途中阻滞和往返安排，重点落在${focusText}。`
      : `这里只就出行主题，概括说明行程阻力和安排是否容易落实。`,
    job: asked
      ? `围绕「${asked}」，这里只谈岗位是否对口、录用节奏和自身条件能否被看见，重点落在${focusText}。`
      : `这里只就求职主题，概括说明岗位匹配和录用节奏。`,
    business: asked
      ? `围绕「${asked}」，这里只谈经营节奏、往来是否通畅和后续能否续上，重点落在${focusText}。`
      : `这里只就经营主题，概括说明往来节奏和后续能否续上。`,
    other: asked
      ? `围绕「${asked}」，这里只谈所问之事本身的进退与条件，重点落在${focusText}。`
      : `这里只就当前主题，概括说明所问之事的进退条件。`
  };
  return `${scenes[topic]}解释范围限于${focus.focus}。`;
}

function shiftHint(analysis: AnalysisResult, laterHarder: string, laterEasier: string, stable: string) {
  if (analysis.relationShift.from === analysis.relationShift.to) return stable;
  const harder = analysis.relationShift.to === "体生用" || analysis.relationShift.to === "用克体";
  return harder ? laterHarder : laterEasier;
}

function topicProgress(topic: TopicId, analysis: AnalysisResult, focuses: QuestionFocus[]): string {
  const weakSelf = isWeakState(analysis.tiStrength.state);
  const pressure = analysis.originalRelation === "用克体" || analysis.trend === "阻力偏大";
  const progressAsk = focuses.includes("progress") || focuses.includes("outcome") || focuses.includes("general");
  const maps: Record<TopicId, string> = {
    career: progressAsk
      ? `放到事业推进上，眼下更需要看职责能否真正落地、外部是否继续掣肘。${shiftHint(analysis, "开端若还能推动，后段也可能转为更耗力，不宜把尚未发生的职位变动写成已经确定。", "后段外部条件可能转而托住主体，但仍要把眼前职责做实，不宜把尚未发生的职位变动写成已经确定。", "推进节奏大体沿着当前条件展开，关键是把现有职责做实。")}${weakSelf ? "自身力量偏弱时，更宜先补准备，再扩大动作。" : ""}${pressure ? "若外部压力已经压过自身，宜先处理掣肘，再谈加速。" : ""}`
      : `放到这项事业问题上，重点是职责能否承担、外部是否掣肘。${shiftHint(analysis, "后段可能更耗力，需要边推进边核对。", "后段条件可能转好，但仍需核对职责是否落地。", "可按当前条件稳步处理。")}`,
    wealth: `放到财务事项上，更需要核对进出是否对得上、所得能否守住。${shiftHint(analysis, "开端的得失条件与后段可能不同，后段更要防消耗或外部掣肘。", "后段条件可能转好，但仍不宜按一开始的感觉一次看死。", "财务进出大体沿着当前条件展开。")}${pressure ? "外部压力偏大时，先看风险是否可控，再谈扩张。" : "收益条件是否具备，仍要对照现实账目。"}这里不预测具体金额或到账日期。`,
    love: `放到双方关系上，更需要看回应是否跟上、互动是否还能继续。${shiftHint(analysis, "互动走到后面，可能转为更耗力或一方压力更大。", "互动走到后面，回应条件可能转好，但仍要把态度落到实处。", "双方互动大体延续当前的靠近或拉扯。")}${pressure ? "若一方明显施压，关系更容易停在拉扯里。" : "气势接近时，关键看双方是否愿意把回应落到实处。"}这里不推断未提及的第三方情节。`,
    marriage: `放到婚姻相关问题上，更需要看双方是否相安、后续能否稳住。${shiftHint(analysis, "后续相处可能比开端更费力，需要看双方是否还能配合。", "后续条件可能转稳，但仍要看日常相处是否落实。", "关系稳定与否，主要看当前双方力量是否匹配。")}${weakSelf ? "自身力量偏弱时，更宜先稳住日常相处，再谈更大安排。" : ""}不补充用户没有提到的家庭细节。`,
    study: `放到学习与考试上，更需要看准备是否跟上、理解是否扎实。${shiftHint(analysis, "准备过程的中后段可能比开端更吃力，或需要调整方法。", "后段条件可能转顺，但仍要把已有准备用到进度上。", "学习推进大体取决于当前准备是否跟得上。")}${weakSelf ? "自身力量偏弱时，宜把复习节奏放稳，不宜临时加码过度。" : "力量尚可时，关键是把已有准备用到题目和进度上。"}这里不预测具体分数。`,
    cooperation: `放到合作事项上，更需要看双方能否共事、权责是否对等。${shiftHint(analysis, "合作走到中后段，配合可能转为更耗力或一方压力更大。", "合作后段条件可能转好，仍需把分工谈清楚。", "双方能否共事，主要看当前力量是否接近、有没有一方明显施压。")}${pressure ? "若一方压力过大，合作容易在中途卡住。" : "气势接近时，关键是把分工和节奏谈清楚。"}不编造未提及的合作方背景。`,
    travel: `放到出行安排上，更需要看行程是否容易落实、途中有没有明显阻滞。${shiftHint(analysis, "途中或回程条件可能比出发时更紧，宜预留调整余地。", "后段行程条件可能转顺，仍宜核对交通与时间。", "行程阻力大体与开端格局一致。")}${pressure ? "外部阻力偏大时，更宜把行程放稳，不宜排得过满。" : "条件尚可时，按计划核对交通与时间即可。"}不预测具体天气或意外细节。`,
    job: `放到求职上，更需要看岗位是否对口、自身条件能否被看见。${shiftHint(analysis, "从投递到后续沟通，条件可能转为更费力。", "后续沟通条件可能转好，仍需把经历和岗位要求对上。", "录用节奏大体取决于当前匹配与外部压力。")}${pressure ? "外部压力偏大时，宜先补足对口准备，再扩大投递。" : "匹配尚可时，关键是把经历和岗位要求对上。"}不编造具体公司和职位名称。`,
    business: `放到经营上，更需要看往来是否通畅、后续能否续上。${shiftHint(analysis, "往来走到后面，节奏可能比开端更紧。", "后段往来条件可能转顺，仍需盯住交付节奏。", "经营能否续上，主要看当前往来是否通畅。")}${pressure ? "外部压力偏大时，先稳住已有往来，再谈扩张。" : "条件尚可时，关键是把交付和回款节奏盯住。"}不编造未提及的客户或订单。`,
    other: `放到所问之事上，更需要看当前条件是否支持继续推进。${shiftHint(analysis, "事情后段可能更耗力，需要边走边核对。", "事情后段条件可能转好，仍需把能落实的步骤做完。", "进退大体沿着当前条件展开。")}${pressure ? "阻力偏大时，宜先处理眼前卡住的环节。" : "条件尚可时，把能落实的步骤先做完。"}`
  };
  return maps[topic];
}

function topicDetailClaims(reading: Omit<MeihuaReading, "report">): ReportClaim[] {
  const { input, questionCheck, analysis } = reading;
  const claims: ReportClaim[] = [];
  if (questionCheck.topicOnlyMode) {
    claims.push({
      id: "topic-only",
      chapter: "04",
      text: "当前未填写具体事件，仅就所选主题给出概括性参考，不针对特定处境。",
      evidenceKeys: ["topicOnly", "topic"],
      ruleOk: true,
      topics: [input.topic],
      impact: true,
      claimKey: "topic-only-notice",
      polarity: "neutral"
    });
  }
  claims.push({
    id: "topic-scene",
    chapter: "04",
    text: topicScene(input.topic, questionCheck.focuses, questionCheck),
    evidenceKeys: ["topic", "tiyong.relation"],
    ruleOk: true,
    topics: [input.topic],
    impact: true,
    claimKey: "topic-scene",
    polarity: "neutral"
  });
  claims.push({
    id: "topic-progress",
    chapter: "04",
    text: topicProgress(input.topic, analysis, questionCheck.focuses),
    evidenceKeys: ["topic", "trend", "shift.changed"],
    ruleOk: true,
    topics: [input.topic],
    impact: true,
    claimKey: "topic-progress",
    polarity: "mixed"
  });
  if (!questionCheck.topicOnlyMode && analysis.complexity !== "simple") {
    claims.push({
      id: "topic-mid",
      chapter: "04",
      text: analysis.huUpperToOriginalTi.plain === analysis.huLowerToOriginalTi.plain
        ? `放到所问之事的中间过程看，${analysis.huUpperToOriginalTi.plain}。这些变化只用来说明事情推进时可能遇到的助力或牵制，不另起一套与本题无关的结论。`
        : `放到所问之事的中间过程看，${analysis.huUpperToOriginalTi.plain}；${analysis.huLowerToOriginalTi.plain}。这些变化只用来说明事情推进时可能遇到的助力或牵制，不另起一套与本题无关的结论。`,
      evidenceKeys: ["hu.upper.relation", "hu.lower.relation", "topic"],
      ruleOk: true,
      topics: [input.topic],
      impact: true,
      claimKey: "topic-mid",
      polarity: "neutral"
    });
  }
  return claims;
}

function adviceClaims(reading: Omit<MeihuaReading, "report">): ReportClaim[] {
  const { analysis, input, questionCheck } = reading;
  const focus = TOPIC_FOCUS[input.topic];
  let action = "先把眼前能核对的条件落实，再决定下一步投入多少。";
  if (analysis.trend === "阻力偏大" || analysis.originalRelation === "用克体") {
    action = "先减轻外部压力、核对自身条件，不宜在阻力最大的时候强行加码。";
  } else if (analysis.relationShift.to === "体生用") {
    action = "即便开端还能推动，也要预留后段持续投入的精力，避免一开始把力量用尽。";
  } else if (analysis.trend === "较顺" || analysis.trend === "偏顺") {
    action = "可以按计划推进，但要把有利条件落实到具体步骤上，而不是只停留在感觉顺利。";
  } else if (isWeakState(analysis.tiStrength.state)) {
    action = "主体此时力量偏弱，宜先补足准备和节奏，再扩大动作。";
  }
  const asked = questionCheck.topicOnlyMode
    ? `就${focus.label}主题`
    : `就「${questionCheck.question}」`;
  const text = `${asked}，最需要盯住的是${focus.focus}。${action}以上只是传统象数给出的参考方向，事情仍取决于现实条件，不能把结果写成已经确定。`;
  return [
    {
      id: "advice-1",
      chapter: "05",
      text,
      evidenceKeys: ["trend", "tiyong.relation", "topic"],
      ruleOk: true,
      topics: [input.topic],
      impact: true,
      claimKey: "advice-close",
      polarity: "neutral"
    }
  ];
}

function claimsToParagraphs(claims: ReportClaim[], chapterId: ReportClaim["chapter"]) {
  return claims.filter((item) => item.chapter === chapterId).map((item) => item.text);
}

export function buildReport(reading: Omit<MeihuaReading, "report">): MeihuaReport {
  const facts = buildFactBook(reading.analysis, reading.questionCheck, reading.input.topic);
  const claims = [
    ...coreJudgmentClaims(reading),
    ...keyFactorClaims(reading),
    ...topicDetailClaims(reading),
    ...adviceClaims(reading)
  ];
  const { accepted } = filterClaims(claims, facts, reading.input.topic);

  const chapters: ReportChapter[] = [
    chapter("01", "起卦结果", castingChapter(
      reading.cast,
      reading.input.topic,
      reading.questionCheck,
      reading.ben,
      reading.hu,
      reading.bian,
      reading.analysis
    )),
    chapter("02", "核心判断", claimsToParagraphs(accepted, "02")),
    chapter("03", "关键卦理", claimsToParagraphs(accepted, "03")),
    chapter("04", "具体事项解读", claimsToParagraphs(accepted, "04")),
    chapter("05", "综合建议", claimsToParagraphs(accepted, "05"))
  ];

  const seen: string[] = [];
  for (const item of chapters) {
    item.paragraphs = admitParagraphs(item.paragraphs, seen);
    seen.push(...item.paragraphs);
  }

  const focus = TOPIC_FOCUS[reading.input.topic];
  for (const item of chapters) {
    if (item.id === "01") continue;
    item.paragraphs = item.paragraphs.filter((text) => focus.forbidden.every((word) => !text.includes(word)));
  }

  return { chapters, disclaimer: MEIHUA_REPORT_DISCLAIMER };
}

export function reportPlainText(report: MeihuaReport) {
  return report.chapters
    .map((item) => `${item.id} ${item.title}\n${item.paragraphs.join("\n")}`)
    .join("\n\n");
}
