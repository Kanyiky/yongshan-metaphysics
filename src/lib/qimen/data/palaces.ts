/**
 * 洛书九宫、转盘环与原位星门神。转盘环不含中五宫。
 */
import type { OuterPalaceId, PalaceConfig, PalaceId, WuXing } from "../types";

export const PALACE_IDS: PalaceId[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const OUTER_RING: OuterPalaceId[] = [1, 8, 3, 4, 9, 2, 7, 6];
export const LUOSHU_FLY: PalaceId[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
export const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;
export const SANQI_LIUYI = ["戊", "己", "庚", "辛", "壬", "癸", "丁", "丙", "乙"] as const;
export const GODS = ["值符", "螣蛇", "太阴", "六合", "白虎", "玄武", "九地", "九天"] as const;

export const PALACES: Record<PalaceId, PalaceConfig> = {
  1: { id: 1, name: "坎一宫", gua: "坎", direction: "北", element: "水", star: "天蓬", door: "休门", branches: ["子"] },
  2: { id: 2, name: "坤二宫", gua: "坤", direction: "西南", element: "土", star: "天芮", door: "死门", branches: ["未", "申"] },
  3: { id: 3, name: "震三宫", gua: "震", direction: "东", element: "木", star: "天冲", door: "伤门", branches: ["卯"] },
  4: { id: 4, name: "巽四宫", gua: "巽", direction: "东南", element: "木", star: "天辅", door: "杜门", branches: ["辰", "巳"] },
  5: { id: 5, name: "中五宫", gua: "中", direction: "中", element: "土", star: "天禽", door: null, branches: [] },
  6: { id: 6, name: "乾六宫", gua: "乾", direction: "西北", element: "金", star: "天心", door: "开门", branches: ["戌", "亥"] },
  7: { id: 7, name: "兑七宫", gua: "兑", direction: "西", element: "金", star: "天柱", door: "惊门", branches: ["酉"] },
  8: { id: 8, name: "艮八宫", gua: "艮", direction: "东北", element: "土", star: "天任", door: "生门", branches: ["丑", "寅"] },
  9: { id: 9, name: "离九宫", gua: "离", direction: "南", element: "火", star: "天英", door: "景门", branches: ["午"] }
};

export const DOOR_ELEMENT: Record<string, WuXing> = {
  休门: "水",
  生门: "土",
  伤门: "木",
  杜门: "木",
  景门: "火",
  死门: "土",
  惊门: "金",
  开门: "金"
};

export const STEM_ELEMENT: Record<string, WuXing> = {
  甲: "木",
  乙: "木",
  丙: "火",
  丁: "火",
  戊: "土",
  己: "土",
  庚: "金",
  辛: "金",
  壬: "水",
  癸: "水"
};

export const XUN_YI: Record<string, string> = {
  甲子: "戊",
  甲戌: "己",
  甲申: "庚",
  甲午: "辛",
  甲辰: "壬",
  甲寅: "癸"
};

export const XUN_KONG: Record<string, [string, string]> = {
  甲子: ["戌", "亥"],
  甲戌: ["申", "酉"],
  甲申: ["午", "未"],
  甲午: ["辰", "巳"],
  甲辰: ["寅", "卯"],
  甲寅: ["子", "丑"]
};

export const OPPOSITE_PALACE: Record<OuterPalaceId, OuterPalaceId> = {
  1: 9,
  9: 1,
  2: 8,
  8: 2,
  3: 7,
  7: 3,
  4: 6,
  6: 4
};

export const BOARD_GRID: PalaceId[][] = [
  [4, 9, 2],
  [3, 5, 7],
  [8, 1, 6]
];

export const DIRECTION_PALACE: Record<string, OuterPalaceId> = {
  北: 1,
  西南: 2,
  东: 3,
  东南: 4,
  西北: 6,
  西: 7,
  东北: 8,
  南: 9
};

export function hostPalace(palace: PalaceId): OuterPalaceId {
  return palace === 5 ? 2 : palace;
}

export function palaceOfBranch(branch: string): OuterPalaceId {
  for (const id of OUTER_RING) {
    if (PALACES[id].branches.includes(branch)) return id;
  }
  throw new Error(`地支无法落宫：${branch}`);
}

export function originalStar(palace: PalaceId): string {
  return PALACES[palace].star;
}

export function originalDoor(palace: PalaceId): string {
  if (palace === 5) return "死门";
  const door = PALACES[palace].door;
  if (!door) throw new Error(`宫位无原位门：${palace}`);
  return door;
}

export function ringIndex(palace: PalaceId): number {
  const hosted = hostPalace(palace);
  const index = OUTER_RING.indexOf(hosted);
  if (index < 0) throw new Error(`转盘环不含宫位：${palace}`);
  return index;
}

export function rotateRing(from: PalaceId, to: PalaceId): Record<OuterPalaceId, OuterPalaceId> {
  const offset = (ringIndex(to) - ringIndex(from) + 8) % 8;
  const mapped = {} as Record<OuterPalaceId, OuterPalaceId>;
  OUTER_RING.forEach((src, index) => {
    mapped[OUTER_RING[(index + offset) % 8]] = src;
  });
  return mapped;
}

export function flyPalace(start: PalaceId, steps: number, yang: boolean): PalaceId {
  let palace = start;
  for (let i = 0; i < steps; i += 1) {
    palace = yang ? (((palace % 9) + 1) as PalaceId) : (((palace + 7) % 9) + 1 as PalaceId);
  }
  return palace;
}

export function overcomes(attacker: WuXing, target: WuXing): boolean {
  return (
    (attacker === "木" && target === "土") ||
    (attacker === "土" && target === "水") ||
    (attacker === "水" && target === "火") ||
    (attacker === "火" && target === "金") ||
    (attacker === "金" && target === "木")
  );
}

export function yiMaOf(branch: string): string {
  if (["寅", "午", "戌"].includes(branch)) return "申";
  if (["申", "子", "辰"].includes(branch)) return "寅";
  if (["巳", "酉", "丑"].includes(branch)) return "亥";
  if (["亥", "卯", "未"].includes(branch)) return "巳";
  throw new Error(`无法取驿马：${branch}`);
}

export function xunOf(ganZhi: string): string {
  const gan = ganZhi[0];
  const zhi = ganZhi[1];
  const ganIndex = STEMS.indexOf(gan as (typeof STEMS)[number]);
  const zhiIndex = BRANCHES.indexOf(zhi as (typeof BRANCHES)[number]);
  if (ganIndex < 0 || zhiIndex < 0) throw new Error(`干支无法识别：${ganZhi}`);
  const startZhi = BRANCHES[(zhiIndex - ganIndex + 12) % 12];
  return `甲${startZhi}`;
}

export function hourIndexInXun(hourGanZhi: string): number {
  const ganIndex = STEMS.indexOf(hourGanZhi[0] as (typeof STEMS)[number]);
  if (ganIndex < 0) throw new Error(`时干无法识别：${hourGanZhi}`);
  return ganIndex;
}
