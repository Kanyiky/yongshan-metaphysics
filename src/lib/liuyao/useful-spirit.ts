/**
 * 用神选择。多候选时按动静、世应、是否旬空比较；无法唯一确定则如实保留。
 */
import { topicRule } from "./rules-db/topics";
import type {
  ChartLine,
  GenderHint,
  HiddenSpirit,
  LineStrength,
  RelativeName,
  TopicId,
  UsefulCandidate,
  UsefulSpiritResult
} from "./types";

function positionsOf(chart: ChartLine[], relative: RelativeName) {
  return chart.filter((line) => line.relative === relative).map((line) => line.position);
}

function candidate(
  relative: RelativeName,
  chart: ChartLine[],
  hidden: HiddenSpirit[],
  reason: string,
  role: UsefulCandidate["role"]
): UsefulCandidate {
  const positions = positionsOf(chart, relative);
  return {
    relative,
    positions,
    hidden: positions.length === 0 && hidden.some((item) => item.relative === relative),
    reason,
    role
  };
}

function scoreCandidate(item: UsefulCandidate, chart: ChartLine[], strengths: LineStrength[]) {
  let score = 0;
  const lines = chart.filter((line) => item.positions.includes(line.position));
  if (lines.some((line) => line.moving)) score += 4;
  if (lines.some((line) => line.shi || line.ying)) score += 2;
  if (lines.some((line) => strengths.find((row) => row.position === line.position)?.void)) score -= 2;
  if (item.hidden) score -= 1;
  if (!item.positions.length && !item.hidden) score -= 5;
  return score;
}

export function selectUsefulSpirit(options: {
  topic: TopicId;
  gender?: GenderHint;
  question: string;
  chart: ChartLine[];
  hidden: HiddenSpirit[];
  strengths: LineStrength[];
}): UsefulSpiritResult {
  const rule = topicRule(options.topic);
  const notes = [...rule.notes];
  let primaryNames = [...rule.primary];

  if (options.topic === "love" || options.topic === "marriage") {
    if (options.gender === "male") {
      primaryNames = ["妻财"];
      notes.push("已按男问取妻财为用。");
    } else if (options.gender === "female") {
      primaryNames = ["官鬼"];
      notes.push("已按女问取官鬼为用。");
    } else {
      notes.push("未提供性别，妻财与官鬼都保留为候选。");
    }
  }

  if (options.topic === "find") {
    if (/证件|文书|合同|钥匙？|信件|护照/.test(options.question)) {
      primaryNames = ["父母"];
      notes.push("问题偏向文书证件，取父母为用。");
    } else if (/钱|物|包|手机|失物/.test(options.question)) {
      primaryNames = ["妻财"];
      notes.push("问题偏向财物，取妻财为用。");
    }
  }

  if (options.topic === "other" || primaryNames.length === 0) {
    const shi = options.chart.find((line) => line.shi);
    notes.push("本主题不强行指定六亲用神，先以世爻为自身。");
    return {
      topic: options.topic,
      primary: shi
        ? {
            relative: shi.relative,
            positions: [shi.position],
            hidden: false,
            reason: "其他事项以世爻为自身",
            role: "主用神"
          }
        : null,
      candidates: [],
      assistants: [],
      unresolved: false,
      notes
    };
  }

  const candidates = primaryNames.map((relative) =>
    candidate(relative, options.chart, options.hidden, `${relative}为该主题候选`, "候选")
  );
  const assistants = rule.assistants.map((relative) =>
    candidate(relative, options.chart, options.hidden, `${relative}为兼看`, "兼看")
  );

  const ranked = [...candidates].sort(
    (a, b) => scoreCandidate(b, options.chart, options.strengths) - scoreCandidate(a, options.chart, options.strengths)
  );
  const top = ranked[0];
  const second = ranked[1];
  const unresolved =
    ranked.length > 1 &&
    top &&
    second &&
    scoreCandidate(top, options.chart, options.strengths) === scoreCandidate(second, options.chart, options.strengths);

  if (unresolved) {
    notes.push("多个用神候选条件接近，暂不指定唯一主用神。");
  }

  const primary = unresolved || !top ? null : { ...top, role: "主用神" as const };
  if (primary?.hidden) {
    const hidden = options.hidden.filter((item) => item.relative === primary.relative);
    notes.push(
      `本卦不现${primary.relative}，已查伏神：${hidden
        .map((item) => `${item.positionName}伏${item.ganZhi}${item.relative}，飞神${item.flyingGanZhi}${item.flyingRelative}，${item.relation}`)
        .join("；")}`
    );
    notes.push("出伏条件本版只记录伏神是否逢冲、逢值或得生，不作唯一应期。");
  }

  return {
    topic: options.topic,
    primary,
    candidates: unresolved ? ranked : ranked.map((item) => (item === top ? { ...item, role: "主用神" } : item)),
    assistants,
    unresolved: Boolean(unresolved),
    notes
  };
}
