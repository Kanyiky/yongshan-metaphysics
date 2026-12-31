/**
 * 六十四卦模块。本卦由上下卦阴阳结构识别；互卦只从本卦六爻独立推导；
 * 变卦只翻转指定动爻后再重新识别。禁止用卦名拼接代替爻结构。
 */
import { HEXAGRAM_JUDGMENTS } from "./hexagram-texts";
import { linesKey, trigramById, trigramFromLines } from "./trigrams";
import type { Hexagram, HexagramChange, TrigramId, Yao, YaoSix } from "./types";

type HexagramSeed = {
  kingWen: number;
  name: string;
  fullName: string;
  upper: TrigramId;
  lower: TrigramId;
};

const SEEDS: HexagramSeed[] = [
  { kingWen: 1, name: "乾", fullName: "乾为天", upper: "qian", lower: "qian" },
  { kingWen: 2, name: "坤", fullName: "坤为地", upper: "kun", lower: "kun" },
  { kingWen: 3, name: "屯", fullName: "水雷屯", upper: "kan", lower: "zhen" },
  { kingWen: 4, name: "蒙", fullName: "山水蒙", upper: "gen", lower: "kan" },
  { kingWen: 5, name: "需", fullName: "水天需", upper: "kan", lower: "qian" },
  { kingWen: 6, name: "讼", fullName: "天水讼", upper: "qian", lower: "kan" },
  { kingWen: 7, name: "师", fullName: "地水师", upper: "kun", lower: "kan" },
  { kingWen: 8, name: "比", fullName: "水地比", upper: "kan", lower: "kun" },
  { kingWen: 9, name: "小畜", fullName: "风天小畜", upper: "xun", lower: "qian" },
  { kingWen: 10, name: "履", fullName: "天泽履", upper: "qian", lower: "dui" },
  { kingWen: 11, name: "泰", fullName: "地天泰", upper: "kun", lower: "qian" },
  { kingWen: 12, name: "否", fullName: "天地否", upper: "qian", lower: "kun" },
  { kingWen: 13, name: "同人", fullName: "天火同人", upper: "qian", lower: "li" },
  { kingWen: 14, name: "大有", fullName: "火天大有", upper: "li", lower: "qian" },
  { kingWen: 15, name: "谦", fullName: "地山谦", upper: "kun", lower: "gen" },
  { kingWen: 16, name: "豫", fullName: "雷地豫", upper: "zhen", lower: "kun" },
  { kingWen: 17, name: "随", fullName: "泽雷随", upper: "dui", lower: "zhen" },
  { kingWen: 18, name: "蛊", fullName: "山风蛊", upper: "gen", lower: "xun" },
  { kingWen: 19, name: "临", fullName: "地泽临", upper: "kun", lower: "dui" },
  { kingWen: 20, name: "观", fullName: "风地观", upper: "xun", lower: "kun" },
  { kingWen: 21, name: "噬嗑", fullName: "火雷噬嗑", upper: "li", lower: "zhen" },
  { kingWen: 22, name: "贲", fullName: "山火贲", upper: "gen", lower: "li" },
  { kingWen: 23, name: "剥", fullName: "山地剥", upper: "gen", lower: "kun" },
  { kingWen: 24, name: "复", fullName: "地雷复", upper: "kun", lower: "zhen" },
  { kingWen: 25, name: "无妄", fullName: "天雷无妄", upper: "qian", lower: "zhen" },
  { kingWen: 26, name: "大畜", fullName: "山天大畜", upper: "gen", lower: "qian" },
  { kingWen: 27, name: "颐", fullName: "山雷颐", upper: "gen", lower: "zhen" },
  { kingWen: 28, name: "大过", fullName: "泽风大过", upper: "dui", lower: "xun" },
  { kingWen: 29, name: "坎", fullName: "坎为水", upper: "kan", lower: "kan" },
  { kingWen: 30, name: "离", fullName: "离为火", upper: "li", lower: "li" },
  { kingWen: 31, name: "咸", fullName: "泽山咸", upper: "dui", lower: "gen" },
  { kingWen: 32, name: "恒", fullName: "雷风恒", upper: "zhen", lower: "xun" },
  { kingWen: 33, name: "遁", fullName: "天山遁", upper: "qian", lower: "gen" },
  { kingWen: 34, name: "大壮", fullName: "雷天大壮", upper: "zhen", lower: "qian" },
  { kingWen: 35, name: "晋", fullName: "火地晋", upper: "li", lower: "kun" },
  { kingWen: 36, name: "明夷", fullName: "地火明夷", upper: "kun", lower: "li" },
  { kingWen: 37, name: "家人", fullName: "风火家人", upper: "xun", lower: "li" },
  { kingWen: 38, name: "睽", fullName: "火泽睽", upper: "li", lower: "dui" },
  { kingWen: 39, name: "蹇", fullName: "水山蹇", upper: "kan", lower: "gen" },
  { kingWen: 40, name: "解", fullName: "雷水解", upper: "zhen", lower: "kan" },
  { kingWen: 41, name: "损", fullName: "山泽损", upper: "gen", lower: "dui" },
  { kingWen: 42, name: "益", fullName: "风雷益", upper: "xun", lower: "zhen" },
  { kingWen: 43, name: "夬", fullName: "泽天夬", upper: "dui", lower: "qian" },
  { kingWen: 44, name: "姤", fullName: "天风姤", upper: "qian", lower: "xun" },
  { kingWen: 45, name: "萃", fullName: "泽地萃", upper: "dui", lower: "kun" },
  { kingWen: 46, name: "升", fullName: "地风升", upper: "kun", lower: "xun" },
  { kingWen: 47, name: "困", fullName: "泽水困", upper: "dui", lower: "kan" },
  { kingWen: 48, name: "井", fullName: "水风井", upper: "kan", lower: "xun" },
  { kingWen: 49, name: "革", fullName: "泽火革", upper: "dui", lower: "li" },
  { kingWen: 50, name: "鼎", fullName: "火风鼎", upper: "li", lower: "xun" },
  { kingWen: 51, name: "震", fullName: "震为雷", upper: "zhen", lower: "zhen" },
  { kingWen: 52, name: "艮", fullName: "艮为山", upper: "gen", lower: "gen" },
  { kingWen: 53, name: "渐", fullName: "风山渐", upper: "xun", lower: "gen" },
  { kingWen: 54, name: "归妹", fullName: "雷泽归妹", upper: "zhen", lower: "dui" },
  { kingWen: 55, name: "丰", fullName: "雷火丰", upper: "zhen", lower: "li" },
  { kingWen: 56, name: "旅", fullName: "火山旅", upper: "li", lower: "gen" },
  { kingWen: 57, name: "巽", fullName: "巽为风", upper: "xun", lower: "xun" },
  { kingWen: 58, name: "兑", fullName: "兑为泽", upper: "dui", lower: "dui" },
  { kingWen: 59, name: "涣", fullName: "风水涣", upper: "xun", lower: "kan" },
  { kingWen: 60, name: "节", fullName: "水泽节", upper: "kan", lower: "dui" },
  { kingWen: 61, name: "中孚", fullName: "风泽中孚", upper: "xun", lower: "dui" },
  { kingWen: 62, name: "小过", fullName: "雷山小过", upper: "zhen", lower: "gen" },
  { kingWen: 63, name: "既济", fullName: "水火既济", upper: "kan", lower: "li" },
  { kingWen: 64, name: "未济", fullName: "火水未济", upper: "li", lower: "kan" }
];

function composeLines(upper: TrigramId, lower: TrigramId): YaoSix {
  const low = trigramById(lower).lines;
  const up = trigramById(upper).lines;
  return [low[0], low[1], low[2], up[0], up[1], up[2]];
}

function buildHexagram(seed: HexagramSeed): Hexagram {
  const judgment = HEXAGRAM_JUDGMENTS[seed.kingWen];
  if (!judgment) throw new Error(`缺少卦辞：${seed.kingWen}`);
  return {
    kingWen: seed.kingWen,
    name: seed.name,
    fullName: seed.fullName,
    upper: trigramById(seed.upper),
    lower: trigramById(seed.lower),
    lines: composeLines(seed.upper, seed.lower),
    judgment
  };
}

export const HEXAGRAMS: readonly Hexagram[] = SEEDS.map(buildHexagram);

const BY_PAIR = new Map(HEXAGRAMS.map((item) => [`${item.upper.id}-${item.lower.id}`, item]));
const BY_LINES = new Map(HEXAGRAMS.map((item) => [linesKey(item.lines), item]));
const BY_KINGWEN = new Map(HEXAGRAMS.map((item) => [item.kingWen, item]));

export const MOVING_LINE_NAMES = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"] as const;

export function hexagramByKingWen(kingWen: number): Hexagram {
  const found = BY_KINGWEN.get(kingWen);
  if (!found) throw new Error(`未知文王卦序：${kingWen}`);
  return found;
}

export function hexagramFromTrigrams(upper: TrigramId, lower: TrigramId): Hexagram {
  const found = BY_PAIR.get(`${upper}-${lower}`);
  if (!found) throw new Error(`无法识别上下卦：${upper}/${lower}`);
  return found;
}

export function hexagramFromLines(lines: readonly Yao[]): Hexagram {
  if (lines.length !== 6 || lines.some((yao) => yao !== 0 && yao !== 1)) {
    throw new Error("六爻数组必须是长度为 6 的阴阳值。");
  }
  const found = BY_LINES.get(linesKey(lines));
  if (!found) throw new Error(`无法识别六爻结构：${linesKey(lines)}`);
  return found;
}

export function cloneSix(lines: YaoSix): YaoSix {
  return [lines[0], lines[1], lines[2], lines[3], lines[4], lines[5]];
}

export function flipYao(yao: Yao): Yao {
  return yao === 1 ? 0 : 1;
}

/**
 * 互卦：下互取本卦第 2、3、4 爻，上互取第 3、4、5 爻。索引按自下而上，初爻为第 1 爻。
 */
export function deriveHuGua(benLines: YaoSix): { lower: ReturnType<typeof trigramFromLines>; upper: ReturnType<typeof trigramFromLines>; hexagram: Hexagram } {
  const huLowerLines: [Yao, Yao, Yao] = [benLines[1], benLines[2], benLines[3]];
  const huUpperLines: [Yao, Yao, Yao] = [benLines[2], benLines[3], benLines[4]];
  const lower = trigramFromLines(huLowerLines);
  const upper = trigramFromLines(huUpperLines);
  return { lower, upper, hexagram: hexagramFromTrigrams(upper.id, lower.id) };
}

export function deriveBianGua(benLines: YaoSix, movingLine: number): { lines: YaoSix; hexagram: Hexagram } {
  if (!Number.isInteger(movingLine) || movingLine < 1 || movingLine > 6) {
    throw new Error(`动爻必须是 1 至 6：${movingLine}`);
  }
  const next = cloneSix(benLines);
  const index = movingLine - 1;
  next[index] = flipYao(next[index]);
  return { lines: next, hexagram: hexagramFromLines(next) };
}

export function buildHexagramChange(upperId: TrigramId, lowerId: TrigramId, movingLine: number): HexagramChange {
  const ben = hexagramFromTrigrams(upperId, lowerId);
  const hu = deriveHuGua(ben.lines);
  const bian = deriveBianGua(ben.lines, movingLine);
  return {
    huLower: hu.lower,
    huUpper: hu.upper,
    hu: hu.hexagram,
    bian: bian.hexagram,
    bianLines: bian.lines
  };
}

export function movingLineName(movingLine: number): string {
  const name = MOVING_LINE_NAMES[movingLine - 1];
  if (!name) throw new Error(`动爻必须是 1 至 6：${movingLine}`);
  return name;
}
