/**
 * 特殊格局。只按完整条件判定，条件不足不标记。
 *
 * 三奇得使：天盘乙加地盘己或辛，天盘丙加地盘戊或庚，天盘丁加地盘壬或癸。
 * 青龙返首：天盘戊加地盘丙。飞鸟跌穴：天盘丙加地盘戊。
 * 玉女守门：值使门落宫地盘为丁。
 * 门迫：门五行克宫五行。
 * 击刑：天盘六仪落入相刑之宫。
 * 入墓：天盘干落入墓库宫。
 * 伏吟、反吟：外八宫星或门归本位、落对冲宫。
 */
import { DOOR_ELEMENT, OUTER_RING, PALACES, overcomes } from "./data/palaces";
import { palaceHeavenStems } from "./board";
import type { OuterPalaceId, PalaceId, PatternHit, QimenBoard } from "./types";

export const JIXING_PALACE: Record<string, OuterPalaceId> = {
  戊: 3,
  己: 2,
  庚: 8,
  辛: 9,
  壬: 4,
  癸: 4
};

export const RUMU_PALACE: Record<string, OuterPalaceId> = {
  乙: 2,
  丙: 6,
  丁: 8,
  戊: 6,
  己: 8,
  庚: 8,
  辛: 4,
  壬: 4,
  癸: 2
};

const SANQI_DESHI: Record<string, string[]> = {
  乙: ["己", "辛"],
  丙: ["戊", "庚"],
  丁: ["壬", "癸"]
};

function hit(
  id: string,
  name: string,
  palace: PalaceId | null,
  detail: string,
  polarity: PatternHit["polarity"]
): PatternHit {
  return { id, name, palace, detail, polarity };
}

export function detectPatterns(board: QimenBoard): PatternHit[] {
  const hits: PatternHit[] = [];

  OUTER_RING.forEach((id) => {
    const palace = board.palaces[id];
    palaceHeavenStems(palace).forEach((heaven) => {
      const earth = palace.earthStem;
      if (SANQI_DESHI[heaven]?.includes(earth) || (palace.hostedStem && SANQI_DESHI[heaven]?.includes(palace.hostedStem))) {
        const matchedEarth = SANQI_DESHI[heaven].includes(earth) ? earth : palace.hostedStem;
        hits.push(hit("sanqi-deshi", "三奇得使", id, `${PALACES[id].name}天盘${heaven}加地盘${matchedEarth}。`, "auspicious"));
      }
      if (heaven === "戊" && (earth === "丙" || palace.hostedStem === "丙")) {
        hits.push(hit("qinglong-fanshou", "青龙返首", id, `${PALACES[id].name}天盘戊加地盘丙。`, "auspicious"));
      }
      if (heaven === "丙" && (earth === "戊" || palace.hostedStem === "戊")) {
        hits.push(hit("feiniao-diexue", "飞鸟跌穴", id, `${PALACES[id].name}天盘丙加地盘戊。`, "auspicious"));
      }
      if (JIXING_PALACE[heaven] === id) {
        hits.push(hit("jixing", "击刑", id, `${PALACES[id].name}天盘${heaven}落入相刑之宫。`, "inauspicious"));
      }
      if (RUMU_PALACE[heaven] === id) {
        hits.push(hit("rumu", "入墓", id, `${PALACES[id].name}天盘${heaven}入墓。`, "inauspicious"));
      }
    });

    if (palace.door) {
      const doorElement = DOOR_ELEMENT[palace.door];
      if (doorElement && overcomes(doorElement, palace.element)) {
        hits.push(hit("menpo", "门迫", id, `${PALACES[id].name}${palace.door}属${doorElement}，克宫五行${palace.element}。`, "inauspicious"));
      }
    }
  });

  const zhiShiPalace = board.zhi.zhiShiPalace;
  if (board.palaces[zhiShiPalace].earthStem === "丁" || board.palaces[zhiShiPalace].hostedStem === "丁") {
    hits.push(hit("yunv-shoumen", "玉女守门", zhiShiPalace, `值使${board.zhi.zhiShiDoor}落${PALACES[zhiShiPalace].name}，地盘见丁。`, "auspicious"));
  }

  if (board.starFuYin) hits.push(hit("fuyin-star", "伏吟", null, "外八宫九星回归本位，为星伏吟。", "neutral"));
  if (board.doorFuYin) hits.push(hit("fuyin-door", "伏吟", null, "外八宫八门回归本位，为门伏吟。", "neutral"));
  if (board.starFanYin) hits.push(hit("fanyin-star", "反吟", null, "外八宫九星落入对冲宫，为星反吟。", "inauspicious"));
  if (board.doorFanYin) hits.push(hit("fanyin-door", "反吟", null, "外八宫八门落入对冲宫，为门反吟。", "inauspicious"));

  const unique = new Map<string, PatternHit>();
  hits.forEach((item) => unique.set(`${item.id}-${item.palace ?? "all"}-${item.detail}`, item));
  const result = Array.from(unique.values());

  OUTER_RING.forEach((id) => {
    board.palaces[id].patternMarks = result
      .filter((item) => item.palace === id)
      .map((item) => item.name);
  });
  const ruiPalace = OUTER_RING.find((id) => board.palaces[id].star === "天芮") || 2;
  board.palaces[5].patternMarks = board.palaces[ruiPalace].patternMarks;

  return result;
}

export function hasPattern(patterns: PatternHit[], name: string) {
  return patterns.some((item) => item.name === name);
}
