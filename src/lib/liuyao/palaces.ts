/**
 * 京房八宫完整映射。每宫按本宫、一世至五世、游魂、归魂排列。
 * 世爻位置按宫内次序，应爻与世爻隔三位：(shi + 2) % 6 + 1。
 */
import { hexagramByKingWen } from "./hexagrams";
import { trigramById } from "./trigrams";
import type { PalaceId, PalaceInfo, PalaceRank, WuXing } from "./types";

export const PALACE_ELEMENT: Record<PalaceId, WuXing> = {
  qian: "金",
  dui: "金",
  li: "火",
  zhen: "木",
  xun: "木",
  kan: "水",
  gen: "土",
  kun: "土"
};

export const PALACE_RANKS: PalaceRank[] = ["本宫", "一世", "二世", "三世", "四世", "五世", "游魂", "归魂"];

/** 世爻：本宫上爻、一世初爻、二世二爻、三世三爻、四世四爻、五世五爻、游魂四爻、归魂三爻 */
export const SHI_BY_RANK: Record<PalaceRank, 1 | 2 | 3 | 4 | 5 | 6> = {
  本宫: 6,
  一世: 1,
  二世: 2,
  三世: 3,
  四世: 4,
  五世: 5,
  游魂: 4,
  归魂: 3
};

export function yingFromShi(shi: number): 1 | 2 | 3 | 4 | 5 | 6 {
  if (!Number.isInteger(shi) || shi < 1 || shi > 6) throw new Error(`世爻必须是 1 至 6：${shi}`);
  return (((shi + 2) % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6;
}

type PalaceSeed = { palace: PalaceId; kingWen: number[] };

const PALACE_SEEDS: PalaceSeed[] = [
  { palace: "qian", kingWen: [1, 44, 33, 12, 20, 23, 35, 14] },
  { palace: "dui", kingWen: [58, 47, 45, 31, 39, 15, 62, 54] },
  { palace: "li", kingWen: [30, 56, 50, 64, 4, 59, 6, 13] },
  { palace: "zhen", kingWen: [51, 16, 40, 32, 46, 48, 28, 17] },
  { palace: "xun", kingWen: [57, 9, 37, 42, 25, 21, 27, 18] },
  { palace: "kan", kingWen: [29, 60, 3, 63, 49, 55, 36, 7] },
  { palace: "gen", kingWen: [52, 22, 26, 41, 38, 10, 61, 53] },
  { palace: "kun", kingWen: [2, 24, 19, 11, 34, 43, 5, 8] }
];

const BY_KINGWEN = new Map<number, PalaceInfo>();

for (const seed of PALACE_SEEDS) {
  if (seed.kingWen.length !== 8) throw new Error(`八宫数据不完整：${seed.palace}`);
  seed.kingWen.forEach((kingWen, index) => {
    const rank = PALACE_RANKS[index];
    const shi = SHI_BY_RANK[rank];
    const palaceName = `${trigramById(seed.palace).name}宫`;
    BY_KINGWEN.set(kingWen, {
      palace: seed.palace,
      palaceName,
      palaceElement: PALACE_ELEMENT[seed.palace],
      rank,
      shi,
      ying: yingFromShi(shi)
    });
  });
}

if (BY_KINGWEN.size !== 64) {
  throw new Error(`京房八宫映射必须覆盖 64 卦，当前 ${BY_KINGWEN.size}`);
}

export function palaceOfKingWen(kingWen: number): PalaceInfo {
  const found = BY_KINGWEN.get(kingWen);
  if (!found) throw new Error(`缺少八宫归属：${kingWen}`);
  return found;
}

export function palaceOfHexagram(hexagram: { kingWen: number }): PalaceInfo {
  return palaceOfKingWen(hexagram.kingWen);
}

export function pureHexagramOfPalace(palace: PalaceId) {
  const seed = PALACE_SEEDS.find((item) => item.palace === palace);
  if (!seed) throw new Error(`未知卦宫：${palace}`);
  return hexagramByKingWen(seed.kingWen[0]);
}

export const PALACE_TABLE = PALACE_SEEDS.map((seed) => ({
  palace: seed.palace,
  palaceName: `${trigramById(seed.palace).name}宫`,
  element: PALACE_ELEMENT[seed.palace],
  hexagrams: seed.kingWen.map((kingWen, index) => ({
    kingWen,
    fullName: hexagramByKingWen(kingWen).fullName,
    rank: PALACE_RANKS[index],
    shi: SHI_BY_RANK[PALACE_RANKS[index]],
    ying: yingFromShi(SHI_BY_RANK[PALACE_RANKS[index]])
  }))
}));
