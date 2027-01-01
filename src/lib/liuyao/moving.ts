/**
 * 动爻与变爻分析。支持无动、单动、多动与六爻全动。
 */
import { isClash, isCombine } from "./branches";
import { TOMB_OF, generates, overcomes, positionName } from "./wuxing";
import type { CalendarSnapshot, ChartLine, MovingAnalysis } from "./types";

const ADVANCE: Record<string, string> = {
  亥: "子",
  寅: "卯",
  巳: "午",
  申: "酉",
  丑: "辰",
  辰: "未",
  未: "戌",
  戌: "丑"
};

const RETREAT: Record<string, string> = Object.fromEntries(Object.entries(ADVANCE).map(([from, to]) => [to, from]));

export function isAdvance(from: string, to: string) {
  return ADVANCE[from] === to;
}

export function isRetreat(from: string, to: string) {
  return RETREAT[from] === to;
}

export function analyzeMovingLines(chart: ChartLine[], calendar: CalendarSnapshot): MovingAnalysis[] {
  return chart
    .filter((line) => line.moving)
    .map((line) => {
      const tags: string[] = [];
      const notes: string[] = [];
      const changedBranch = line.changedBranch || line.branch;
      const changedElement = line.changedElement || line.element;
      const changedRelative = line.changedRelative || line.relative;

      if (generates(changedElement, line.element)) {
        tags.push("回头生");
        notes.push(`变爻${changedBranch}${changedElement}回头生本爻${line.element}`);
      } else if (overcomes(changedElement, line.element)) {
        tags.push("回头克");
        notes.push(`变爻${changedBranch}${changedElement}回头克本爻${line.element}`);
      } else if (changedElement === line.element) {
        tags.push("变爻比和");
        notes.push(`变爻与本爻同属${line.element}`);
      } else if (generates(line.element, changedElement)) {
        tags.push("化泄");
        notes.push(`本爻${line.element}化去生变爻${changedElement}`);
      } else if (overcomes(line.element, changedElement)) {
        tags.push("化耗");
        notes.push(`本爻${line.element}化去克变爻${changedElement}`);
      }

      if (isAdvance(line.branch, changedBranch)) {
        tags.push("化进神");
        notes.push(`${line.branch}化${changedBranch}为进神`);
      }
      if (isRetreat(line.branch, changedBranch)) {
        tags.push("化退神");
        notes.push(`${line.branch}化${changedBranch}为退神`);
      }
      if (calendar.voidBranches.includes(changedBranch)) {
        tags.push("化空");
        notes.push(`变爻${changedBranch}值旬空`);
      }
      if (changedBranch === calendar.monthBreak) {
        tags.push("化破");
        notes.push(`变爻${changedBranch}为月破`);
      }
      if (isCombine(line.branch, changedBranch)) {
        tags.push("化合");
        notes.push(`${line.branch}与变爻${changedBranch}相合`);
      }
      if (isClash(line.branch, changedBranch)) {
        tags.push("化冲");
        notes.push(`${line.branch}与变爻${changedBranch}相冲`);
      }
      if (TOMB_OF[line.element] === changedBranch) {
        tags.push("化墓");
        notes.push(`${line.element}化入墓库${changedBranch}`);
      }

      notes.push(`本爻六亲${line.relative}，变爻六亲仍按本卦宫记为${changedRelative}`);
      return {
        position: line.position,
        positionName: positionName(line.position),
        originalBranch: line.branch,
        changedBranch,
        originalRelative: line.relative,
        changedRelative,
        tags,
        notes
      };
    });
}
