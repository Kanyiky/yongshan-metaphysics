/**
 * 六十甲子纳音全表。甲子至癸亥共 60 组，每组同时保存纳音名称与纳音五行。
 * 名称口径与本地八字模块 NAYIN_TABLE 一致，便于对照，但不从八字模块抄写排盘。
 */
import type { NayinElementKey, NayinElementName, NayinTableEntry } from "../types";

const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;

export const NAYIN_ELEMENT_BY_NAME: Record<string, { element: NayinElementName; key: NayinElementKey }> = {
  海中金: { element: "金", key: "metal" },
  炉中火: { element: "火", key: "fire" },
  大林木: { element: "木", key: "wood" },
  路旁土: { element: "土", key: "earth" },
  剑锋金: { element: "金", key: "metal" },
  山头火: { element: "火", key: "fire" },
  涧下水: { element: "水", key: "water" },
  城头土: { element: "土", key: "earth" },
  白蜡金: { element: "金", key: "metal" },
  杨柳木: { element: "木", key: "wood" },
  泉中水: { element: "水", key: "water" },
  屋上土: { element: "土", key: "earth" },
  霹雳火: { element: "火", key: "fire" },
  松柏木: { element: "木", key: "wood" },
  长流水: { element: "水", key: "water" },
  砂中金: { element: "金", key: "metal" },
  山下火: { element: "火", key: "fire" },
  平地木: { element: "木", key: "wood" },
  壁上土: { element: "土", key: "earth" },
  金箔金: { element: "金", key: "metal" },
  覆灯火: { element: "火", key: "fire" },
  天河水: { element: "水", key: "water" },
  大驿土: { element: "土", key: "earth" },
  钗钏金: { element: "金", key: "metal" },
  桑柘木: { element: "木", key: "wood" },
  大溪水: { element: "水", key: "water" },
  沙中土: { element: "土", key: "earth" },
  天上火: { element: "火", key: "fire" },
  石榴木: { element: "木", key: "wood" },
  大海水: { element: "水", key: "water" }
};

const NAYIN_NAMES: Record<string, string> = {
  甲子: "海中金", 乙丑: "海中金",
  丙寅: "炉中火", 丁卯: "炉中火",
  戊辰: "大林木", 己巳: "大林木",
  庚午: "路旁土", 辛未: "路旁土",
  壬申: "剑锋金", 癸酉: "剑锋金",
  甲戌: "山头火", 乙亥: "山头火",
  丙子: "涧下水", 丁丑: "涧下水",
  戊寅: "城头土", 己卯: "城头土",
  庚辰: "白蜡金", 辛巳: "白蜡金",
  壬午: "杨柳木", 癸未: "杨柳木",
  甲申: "泉中水", 乙酉: "泉中水",
  丙戌: "屋上土", 丁亥: "屋上土",
  戊子: "霹雳火", 己丑: "霹雳火",
  庚寅: "松柏木", 辛卯: "松柏木",
  壬辰: "长流水", 癸巳: "长流水",
  甲午: "砂中金", 乙未: "砂中金",
  丙申: "山下火", 丁酉: "山下火",
  戊戌: "平地木", 己亥: "平地木",
  庚子: "壁上土", 辛丑: "壁上土",
  壬寅: "金箔金", 癸卯: "金箔金",
  甲辰: "覆灯火", 乙巳: "覆灯火",
  丙午: "天河水", 丁未: "天河水",
  戊申: "大驿土", 己酉: "大驿土",
  庚戌: "钗钏金", 辛亥: "钗钏金",
  壬子: "桑柘木", 癸丑: "桑柘木",
  甲寅: "大溪水", 乙卯: "大溪水",
  丙辰: "沙中土", 丁巳: "沙中土",
  戊午: "天上火", 己未: "天上火",
  庚申: "石榴木", 辛酉: "石榴木",
  壬戌: "大海水", 癸亥: "大海水"
};

function buildTable(): NayinTableEntry[] {
  return Array.from({ length: 60 }, (_, index) => {
    const stem = STEMS[index % 10];
    const branch = BRANCHES[index % 12];
    const ganzhi = `${stem}${branch}`;
    const nayinName = NAYIN_NAMES[ganzhi];
    const meta = NAYIN_ELEMENT_BY_NAME[nayinName];
    if (!nayinName || !meta) {
      throw new Error(`纳音表缺少 ${ganzhi}`);
    }
    return {
      index,
      stem,
      branch,
      ganzhi,
      nayinName,
      nayinElement: meta.element,
      nayinElementKey: meta.key
    };
  });
}

export const NAYIN_TABLE: NayinTableEntry[] = buildTable();

const NAYIN_BY_GANZHI = new Map(NAYIN_TABLE.map((item) => [item.ganzhi, item]));

export const NAYIN_NAMES_30 = Object.keys(NAYIN_ELEMENT_BY_NAME);

export function nayinOfGanzhi(ganzhi: string): NayinTableEntry | null {
  return NAYIN_BY_GANZHI.get(ganzhi) || null;
}

export function nayinOf(stem: string, branch: string): NayinTableEntry | null {
  return nayinOfGanzhi(`${stem}${branch}`);
}

export function nayinElementOfName(name: string) {
  return NAYIN_ELEMENT_BY_NAME[name] || null;
}
