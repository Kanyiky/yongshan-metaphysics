/**
 * 按占问主题取用神宫。只解释本局已排出的门、星、神、干，不另造吉凶分数。
 */
import { DIRECTION_PALACE, PALACES, STEM_ELEMENT } from "./data/palaces";
import { findDoorPalace, findGodPalace, findHeavenStemPalace, findStarPalace } from "./board";
import { careerSubtypeLabel, topicLabel } from "./question-validator";
import type {
  OuterPalaceId,
  PalaceFocus,
  PalaceId,
  PatternHit,
  QimenBoard,
  QimenCalendarSnapshot,
  QimenInput,
  TopicAnalysis
} from "./types";

function palaceText(board: QimenBoard, id: PalaceId) {
  const palace = board.palaces[id];
  const hosted = palace.hostedStem ? `，寄干${palace.hostedStem}` : "";
  const star = palace.hostedStar ? `${palace.star}兼${palace.hostedStar}` : palace.star || "无星";
  return `${palace.name}${palace.direction}，${palace.god || "无神"}、${star}、${palace.door || "无门"}，天盘${palace.heavenStem || "—"}${hosted}，地盘${palace.earthStem}`;
}

function flags(board: QimenBoard, id: PalaceId) {
  const palace = board.palaces[id];
  const notes: string[] = [];
  if (palace.kongWang) notes.push("逢旬空");
  if (palace.yiMa) notes.push("临驿马");
  if (palace.patternMarks.length) notes.push(palace.patternMarks.join("、"));
  return notes.length ? notes.join("，") : "未见空亡、马星或本宫格局标记";
}

function focus(board: QimenBoard, id: PalaceId | null, role: string, fallback: string): PalaceFocus {
  if (!id) {
    return { palace: 5, role, summary: fallback };
  }
  return {
    palace: id,
    role,
    summary: `${role}在${palaceText(board, id)}。${flags(board, id)}。`
  };
}

function dayPalace(board: QimenBoard, calendar: QimenCalendarSnapshot): OuterPalaceId | null {
  const stem = calendar.pillars.dayStem === "甲" ? calendar.xunYi : calendar.pillars.dayStem;
  return findHeavenStemPalace(board, stem) || findHeavenStemPalace(board, calendar.pillars.dayStem);
}

function hourPalace(board: QimenBoard, calendar: QimenCalendarSnapshot): OuterPalaceId {
  return board.zhi.hourStemPalaceHosted;
}

function doorTone(door: string | null) {
  if (!door) return "门象未明";
  if (["开门", "休门", "生门"].includes(door)) return `${door}属三吉门，通路较开`;
  if (["景门"].includes(door)) return `${door}主文书显露，事情容易被看见`;
  return `${door}偏阻，推进时要先处理手续、阻滞或口舌`;
}

function relation(dayStem: string, hourStem: string) {
  const dayEl = STEM_ELEMENT[dayStem];
  const hourEl = STEM_ELEMENT[hourStem];
  if (!dayEl || !hourEl) return "日干时干五行未能对照";
  if (dayEl === hourEl) return `日干${dayStem}与时干${hourStem}同属${dayEl}，双方力量接近`;
  const sheng =
    (dayEl === "木" && hourEl === "火") ||
    (dayEl === "火" && hourEl === "土") ||
    (dayEl === "土" && hourEl === "金") ||
    (dayEl === "金" && hourEl === "水") ||
    (dayEl === "水" && hourEl === "木");
  if (sheng) return `日干${dayStem}${dayEl}生时干${hourStem}${hourEl}，问事一方较能推动事态`;
  const ke =
    (dayEl === "木" && hourEl === "土") ||
    (dayEl === "土" && hourEl === "水") ||
    (dayEl === "水" && hourEl === "火") ||
    (dayEl === "火" && hourEl === "金") ||
    (dayEl === "金" && hourEl === "木");
  if (ke) return `日干${dayStem}${dayEl}克时干${hourStem}${hourEl}，事情可推动，但对方或结果承压`;
  return `时干${hourStem}${hourEl}对日干${dayStem}${dayEl}形成生克牵制，宜看开门与值符能否疏通`;
}

function careerFocusLabel(subtype: string) {
  return {
    job: "求职看开门能否给出入口，值符看招聘方或上级态度，日干看自身状态。",
    promotion: "晋升看开门与值符是否同宫或相生，时干看职位变动能否落地。",
    jump: "跳槽看出门、驿马与开门，先辨原岗位阻力，再看出路是否打开。",
    startup: "创业看开门、生门与日干承载力，值符看外部支持是否到位。",
    business: "经营看开门、生门与时干，重在客源、成交与执行是否顺畅。"
  }[subtype] || "事业看日干、时干、开门与值符。";
}

export function analyzeTopic(
  input: QimenInput,
  calendar: QimenCalendarSnapshot,
  board: QimenBoard,
  patterns: PatternHit[]
): TopicAnalysis {
  const topic = input.topic;
  const subtype = input.careerSubtype || "";
  const day = dayPalace(board, calendar);
  const hour = hourPalace(board, calendar);
  const kai = findDoorPalace(board, "开门");
  const sheng = findDoorPalace(board, "生门");
  const zhiFu = board.zhi.zhiFuPalace;
  const liuhe = findGodPalace(board, "六合");
  const yi = findHeavenStemPalace(board, "乙");
  const geng = findHeavenStemPalace(board, "庚");
  const wu = findHeavenStemPalace(board, "戊");
  const ji = findHeavenStemPalace(board, "己");
  const focuses: PalaceFocus[] = [];
  let imageryNote = "";
  let core = "";
  const advice: string[] = [];

  if (topic === "career") {
    focuses.push(focus(board, day, "日干", "日干未在天盘定位。"));
    focuses.push(focus(board, hour, "时干", "时干未在天盘定位。"));
    focuses.push(focus(board, kai, "开门", "开门未落外八宫。"));
    focuses.push(focus(board, zhiFu, "值符", "值符未落外八宫。"));
    const kaiDoor = kai ? board.palaces[kai].door : null;
    core = `${careerFocusLabel(subtype)}${relation(calendar.pillars.dayStem, calendar.pillars.hourStem)}。开门${kai ? `落${PALACES[kai].name}` : "未定位"}，${doorTone(kaiDoor)}。值符${board.zhi.zhiFuStar}落${PALACES[zhiFu].name}。`;
    advice.push(kai && board.palaces[kai].kongWang ? "开门逢空，先补齐材料、名额或书面确认，再推进下一步。" : "先核对照开门所主的入口是否已经具备，再决定提交、谈判或等待。");
    advice.push(board.palaces[zhiFu].patternMarks.includes("门迫") ? "值符宫见门迫，上级或规则端有掣肘，宜把条件写清楚。" : "值符宫可用来观察主导一方是否愿意放行。");
  } else if (topic === "wealth") {
    focuses.push(focus(board, sheng, "生门", "生门未落外八宫。"));
    focuses.push(focus(board, wu, "戊", "天盘戊未定位。"));
    focuses.push(focus(board, ji, "己", "天盘己未定位。"));
    focuses.push(focus(board, day, "日干", "日干未定位。"));
    focuses.push(focus(board, hour, "时干", "时干未定位。"));
    core = `财运以生门为财路，戊为资本，己为欲望与账目。生门${sheng ? `落${PALACES[sheng].name}` : "未定位"}，${doorTone(sheng ? "生门" : null)}。戊${wu ? `在${PALACES[wu].name}` : "未定位"}，己${ji ? `在${PALACES[ji].name}` : "未定位"}。${relation(calendar.pillars.dayStem, calendar.pillars.hourStem)}。`;
    advice.push(sheng && board.palaces[sheng].kongWang ? "生门逢空，账面机会尚未落实，先核对回款节点与合同。" : "先看生门是否受门迫或入墓，再决定收款、投放或收缩。");
  } else if (topic === "love") {
    imageryNote = "感情取象：乙为女方或柔性一方，庚为男方或刚性一方，六合为媒合与关系纽带。若问同性或非婚恋关系，仍按乙庚对看双方，六合看能否会合，不改取其他干。";
    focuses.push(focus(board, yi, "乙", "天盘乙未定位。"));
    focuses.push(focus(board, geng, "庚", "天盘庚未定位。"));
    focuses.push(focus(board, liuhe, "六合", "六合未落外八宫。"));
    const same = yi && geng && yi === geng;
    core = `${imageryNote}乙${yi ? `在${PALACES[yi].name}` : "未定位"}，庚${geng ? `在${PALACES[geng].name}` : "未定位"}，六合${liuhe ? `在${PALACES[liuhe].name}` : "未定位"}。${same ? "乙庚同宫，双方目前缠在同一处。" : "乙庚不同宫，关系仍要看六合能否把两边接上。"}`;
    advice.push(liuhe && board.palaces[liuhe].kongWang ? "六合逢空，约定或介绍尚未落实，不宜只凭气氛判断。" : "先看六合宫门星是否受阻，再决定表白、和解或暂缓。");
  } else if (topic === "cooperation") {
    focuses.push(focus(board, day, "日干", "日干未定位。"));
    focuses.push(focus(board, hour, "时干", "时干未定位。"));
    focuses.push(focus(board, liuhe, "六合", "六合未定位。"));
    focuses.push(focus(board, kai, "开门", "开门未定位。"));
    core = `合作看日干为己方、时干为对方或事体，六合为结盟，开门为公开签约与入口。${relation(calendar.pillars.dayStem, calendar.pillars.hourStem)}。六合${liuhe ? `落${PALACES[liuhe].name}` : "未定位"}，开门${kai ? `落${PALACES[kai].name}` : "未定位"}。`;
    advice.push("先核对六合宫是否空亡或门迫，再决定签约节奏。");
  } else if (topic === "travel") {
    const direction = input.travelDirection || "";
    const dirPalace = direction ? DIRECTION_PALACE[direction] : null;
    focuses.push(focus(board, dirPalace, direction ? `出行方向${direction}` : "出行方向", "未指定方向，先看出行总势。"));
    focuses.push(focus(board, kai, "开门", "开门未定位。"));
    focuses.push(focus(board, calendar.yiMaPalace, "驿马", "驿马未定位。"));
    const dirNote = dirPalace
      ? `${direction}方为${PALACES[dirPalace].name}，${doorTone(board.palaces[dirPalace].door)}，${flags(board, dirPalace)}。`
      : "未指定出行方向，先以开门与驿马判断能否成行。";
    core = `出行看方向宫、开门与时支驿马。${dirNote}开门${kai ? `落${PALACES[kai].name}` : "未定位"}，驿马在${calendar.yiMa}，落${PALACES[calendar.yiMaPalace].name}。`;
    advice.push(board.palaces[calendar.yiMaPalace].kongWang ? "驿马逢空，行程容易改期，先确认票务与对方接待。" : "马星已动，仍需核对开门是否给出实际通路。");
  } else if (topic === "study") {
    const jing = findDoorPalace(board, "景门");
    const fu = findStarPalace(board, "天辅");
    focuses.push(focus(board, jing, "景门", "景门未定位。"));
    focuses.push(focus(board, fu, "天辅", "天辅未定位。"));
    focuses.push(focus(board, day, "日干", "日干未定位。"));
    focuses.push(focus(board, hour, "时干", "时干未定位。"));
    core = `学业看景门为文书考试，天辅为辅导与理解，日干为自身，时干为考事。景门${jing ? `落${PALACES[jing].name}` : "未定位"}，天辅${fu ? `落${PALACES[fu].name}` : "未定位"}。${relation(calendar.pillars.dayStem, calendar.pillars.hourStem)}。`;
    advice.push(jing && board.palaces[jing].kongWang ? "景门逢空，成绩或通知可能延迟，先把已掌握的科目再核一遍。" : "先看景门是否门迫，再安排复习重点。");
  } else {
    focuses.push(focus(board, day, "日干", "日干未定位。"));
    focuses.push(focus(board, hour, "时干", "时干未定位。"));
    focuses.push(focus(board, zhiFu, "值符", "值符未定位。"));
    focuses.push(focus(board, board.zhi.zhiShiPalace, "值使", "值使未定位。"));
    core = `未归入专项主题时，以日干为问事人、时干为事体、值符为主导、值使为执行。${relation(calendar.pillars.dayStem, calendar.pillars.hourStem)}。值使${board.zhi.zhiShiDoor}落${PALACES[board.zhi.zhiShiPalace].name}。`;
    advice.push("先把问题收成一件可核对的事，再对照值使宫是否空亡或门迫。");
  }

  const obstacleNotes = patterns.map((item) => `${item.name}：${item.detail}`);
  if (day && board.palaces[day].kongWang) obstacleNotes.push(`日干宫${PALACES[day].name}逢旬空。`);
  if (board.palaces[hour].kongWang) obstacleNotes.push(`时干宫${PALACES[hour].name}逢旬空。`);
  if (board.palaces[calendar.yiMaPalace].yiMa) {
    obstacleNotes.push(`时支驿马在${calendar.yiMa}，落${PALACES[calendar.yiMaPalace].name}。`);
  }
  if (!obstacleNotes.length) obstacleNotes.push("本局未见已定义的特殊格局，空亡与马星亦未落到当前关键宫。");

  if (!input.question) {
    core = `未填写具体问题，按「${topicLabel(topic)}${subtype ? `·${careerSubtypeLabel(subtype)}` : ""}」取用。${core}`;
  } else {
    core = `所问「${input.question}」。${core}`;
  }

  return {
    topic,
    topicLabel: topicLabel(topic),
    subtypeLabel: careerSubtypeLabel(subtype),
    focuses,
    coreJudgement: core,
    obstacleNotes,
    advice,
    imageryNote
  };
}
