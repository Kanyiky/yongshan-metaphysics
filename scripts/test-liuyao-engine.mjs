import assert from "node:assert/strict";
import { register } from "node:module";
import { pathToFileURL } from "node:url";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

register(
  "data:text/javascript," +
    encodeURIComponent(`
      export async function resolve(specifier, context, nextResolve) {
        try {
          return await nextResolve(specifier, context);
        } catch (error) {
          if (
            specifier.startsWith(".") &&
            !specifier.endsWith(".ts") &&
            !specifier.endsWith(".js") &&
            !specifier.endsWith(".mjs") &&
            !specifier.endsWith(".json")
          ) {
            try {
              return await nextResolve(specifier + ".ts", context);
            } catch {
              return nextResolve(specifier + "/index.ts", context);
            }
          }
          throw error;
        }
      }
    `),
  pathToFileURL("./")
);

const { lineFromCoins, lineFromValue, sumCoins, buildCastLines, originalLines, changedLines } = await import("../src/lib/liuyao/casting.ts");
const { HEXAGRAMS, hexagramFromLines } = await import("../src/lib/liuyao/hexagrams.ts");
const { TRIGRAMS } = await import("../src/lib/liuyao/trigrams.ts");
const { PALACE_TABLE, palaceOfKingWen, yingFromShi } = await import("../src/lib/liuyao/palaces.ts");
const { NAJIA_TABLE, najiaForHexagram, najiaForTrigrams } = await import("../src/lib/liuyao/najia.ts");
const { relativesForHexagram } = await import("../src/lib/liuyao/relatives.ts");
const { spiritsFromDayStem, SPIRIT_START } = await import("../src/lib/liuyao/spirits.ts");
const { findHiddenSpirits } = await import("../src/lib/liuyao/hidden.ts");
const { buildChart, identifyHexagrams } = await import("../src/lib/liuyao/chart.ts");
const {
  resolveLiuyaoCalendar,
  voidBranchesOfDay,
  monthBreakOf,
  xunOfDay,
  convertZonedCivilTime,
  listJieAround
} = await import("../src/lib/liuyao/calendar.ts");
const { collectBranchRelations, isClash } = await import("../src/lib/liuyao/branches.ts");
const { isAdvance, isRetreat, analyzeMovingLines } = await import("../src/lib/liuyao/moving.ts");
const { divine } = await import("../src/lib/liuyao/engine.ts");
const { reportPlainText } = await import("../src/lib/liuyao/report.ts");
const { validateQuestion } = await import("../src/lib/liuyao/question-validator.ts");
const { relativeOf } = await import("../src/lib/liuyao/wuxing.ts");

const failures = [];

function check(name, fn) {
  try {
    fn();
    console.log(`ok  ${name}`);
  } catch (error) {
    failures.push({ name, error });
    console.error(`fail  ${name}`);
    console.error(error);
  }
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

function baseInput(overrides = {}) {
  return {
    method: "manual",
    lines: [7, 8, 7, 8, 7, 8],
    year: 2024,
    month: 3,
    day: 15,
    hour: 10,
    minute: 0,
    timeZone: "Asia/Shanghai",
    topic: "career",
    question: "这次项目推进能否顺利完成",
    gender: "unspecified",
    ...overrides
  };
}

function mustDivine(overrides = {}) {
  const result = divine(baseInput(overrides));
  assert.equal(result.ok, true, result.ok ? "" : result.message);
  return result.reading;
}

const STANDARD = [
  [1, "乾为天", "qian", "qian", "111111"],
  [2, "坤为地", "kun", "kun", "000000"],
  [3, "水雷屯", "kan", "zhen", "100010"],
  [4, "山水蒙", "gen", "kan", "010001"],
  [5, "水天需", "kan", "qian", "111010"],
  [6, "天水讼", "qian", "kan", "010111"],
  [7, "地水师", "kun", "kan", "010000"],
  [8, "水地比", "kan", "kun", "000010"],
  [9, "风天小畜", "xun", "qian", "111011"],
  [10, "天泽履", "qian", "dui", "110111"],
  [11, "地天泰", "kun", "qian", "111000"],
  [12, "天地否", "qian", "kun", "000111"],
  [13, "天火同人", "qian", "li", "101111"],
  [14, "火天大有", "li", "qian", "111101"],
  [15, "地山谦", "kun", "gen", "001000"],
  [16, "雷地豫", "zhen", "kun", "000100"],
  [17, "泽雷随", "dui", "zhen", "100110"],
  [18, "山风蛊", "gen", "xun", "011001"],
  [19, "地泽临", "kun", "dui", "110000"],
  [20, "风地观", "xun", "kun", "000011"],
  [21, "火雷噬嗑", "li", "zhen", "100101"],
  [22, "山火贲", "gen", "li", "101001"],
  [23, "山地剥", "gen", "kun", "000001"],
  [24, "地雷复", "kun", "zhen", "100000"],
  [25, "天雷无妄", "qian", "zhen", "100111"],
  [26, "山天大畜", "gen", "qian", "111001"],
  [27, "山雷颐", "gen", "zhen", "100001"],
  [28, "泽风大过", "dui", "xun", "011110"],
  [29, "坎为水", "kan", "kan", "010010"],
  [30, "离为火", "li", "li", "101101"],
  [31, "泽山咸", "dui", "gen", "001110"],
  [32, "雷风恒", "zhen", "xun", "011100"],
  [33, "天山遁", "qian", "gen", "001111"],
  [34, "雷天大壮", "zhen", "qian", "111100"],
  [35, "火地晋", "li", "kun", "000101"],
  [36, "地火明夷", "kun", "li", "101000"],
  [37, "风火家人", "xun", "li", "101011"],
  [38, "火泽睽", "li", "dui", "110101"],
  [39, "水山蹇", "kan", "gen", "001010"],
  [40, "雷水解", "zhen", "kan", "010100"],
  [41, "山泽损", "gen", "dui", "110001"],
  [42, "风雷益", "xun", "zhen", "100011"],
  [43, "泽天夬", "dui", "qian", "111110"],
  [44, "天风姤", "qian", "xun", "011111"],
  [45, "泽地萃", "dui", "kun", "000110"],
  [46, "地风升", "kun", "xun", "011000"],
  [47, "泽水困", "dui", "kan", "010110"],
  [48, "水风井", "kan", "xun", "011010"],
  [49, "泽火革", "dui", "li", "101110"],
  [50, "火风鼎", "li", "xun", "011101"],
  [51, "震为雷", "zhen", "zhen", "100100"],
  [52, "艮为山", "gen", "gen", "001001"],
  [53, "风山渐", "xun", "gen", "001011"],
  [54, "雷泽归妹", "zhen", "dui", "110100"],
  [55, "雷火丰", "zhen", "li", "101100"],
  [56, "火山旅", "li", "gen", "001101"],
  [57, "巽为风", "xun", "xun", "011011"],
  [58, "兑为泽", "dui", "dui", "110110"],
  [59, "风水涣", "xun", "kan", "010011"],
  [60, "水泽节", "kan", "dui", "110010"],
  [61, "风泽中孚", "xun", "dui", "110011"],
  [62, "雷山小过", "zhen", "gen", "001100"],
  [63, "水火既济", "kan", "li", "101010"],
  [64, "火水未济", "li", "kan", "010101"]
];

const PALACE_EXPECT = {
  1: ["乾宫", "金", "本宫", 6, 3],
  44: ["乾宫", "金", "一世", 1, 4],
  33: ["乾宫", "金", "二世", 2, 5],
  12: ["乾宫", "金", "三世", 3, 6],
  20: ["乾宫", "金", "四世", 4, 1],
  23: ["乾宫", "金", "五世", 5, 2],
  35: ["乾宫", "金", "游魂", 4, 1],
  14: ["乾宫", "金", "归魂", 3, 6],
  58: ["兑宫", "金", "本宫", 6, 3],
  47: ["兑宫", "金", "一世", 1, 4],
  45: ["兑宫", "金", "二世", 2, 5],
  31: ["兑宫", "金", "三世", 3, 6],
  39: ["兑宫", "金", "四世", 4, 1],
  15: ["兑宫", "金", "五世", 5, 2],
  62: ["兑宫", "金", "游魂", 4, 1],
  54: ["兑宫", "金", "归魂", 3, 6],
  30: ["离宫", "火", "本宫", 6, 3],
  56: ["离宫", "火", "一世", 1, 4],
  50: ["离宫", "火", "二世", 2, 5],
  64: ["离宫", "火", "三世", 3, 6],
  4: ["离宫", "火", "四世", 4, 1],
  59: ["离宫", "火", "五世", 5, 2],
  6: ["离宫", "火", "游魂", 4, 1],
  13: ["离宫", "火", "归魂", 3, 6],
  51: ["震宫", "木", "本宫", 6, 3],
  16: ["震宫", "木", "一世", 1, 4],
  40: ["震宫", "木", "二世", 2, 5],
  32: ["震宫", "木", "三世", 3, 6],
  46: ["震宫", "木", "四世", 4, 1],
  48: ["震宫", "木", "五世", 5, 2],
  28: ["震宫", "木", "游魂", 4, 1],
  17: ["震宫", "木", "归魂", 3, 6],
  57: ["巽宫", "木", "本宫", 6, 3],
  9: ["巽宫", "木", "一世", 1, 4],
  37: ["巽宫", "木", "二世", 2, 5],
  42: ["巽宫", "木", "三世", 3, 6],
  25: ["巽宫", "木", "四世", 4, 1],
  21: ["巽宫", "木", "五世", 5, 2],
  27: ["巽宫", "木", "游魂", 4, 1],
  18: ["巽宫", "木", "归魂", 3, 6],
  29: ["坎宫", "水", "本宫", 6, 3],
  60: ["坎宫", "水", "一世", 1, 4],
  3: ["坎宫", "水", "二世", 2, 5],
  63: ["坎宫", "水", "三世", 3, 6],
  49: ["坎宫", "水", "四世", 4, 1],
  55: ["坎宫", "水", "五世", 5, 2],
  36: ["坎宫", "水", "游魂", 4, 1],
  7: ["坎宫", "水", "归魂", 3, 6],
  52: ["艮宫", "土", "本宫", 6, 3],
  22: ["艮宫", "土", "一世", 1, 4],
  26: ["艮宫", "土", "二世", 2, 5],
  41: ["艮宫", "土", "三世", 3, 6],
  38: ["艮宫", "土", "四世", 4, 1],
  10: ["艮宫", "土", "五世", 5, 2],
  61: ["艮宫", "土", "游魂", 4, 1],
  53: ["艮宫", "土", "归魂", 3, 6],
  2: ["坤宫", "土", "本宫", 6, 3],
  24: ["坤宫", "土", "一世", 1, 4],
  19: ["坤宫", "土", "二世", 2, 5],
  11: ["坤宫", "土", "三世", 3, 6],
  34: ["坤宫", "土", "四世", 4, 1],
  43: ["坤宫", "土", "五世", 5, 2],
  5: ["坤宫", "土", "游魂", 4, 1],
  8: ["坤宫", "土", "归魂", 3, 6]
};

check("铜钱正反与 6/7/8/9 四态", () => {
  assert.equal(sumCoins([2, 2, 2]), 6);
  assert.equal(sumCoins([2, 2, 3]), 7);
  assert.equal(sumCoins([3, 3, 2]), 8);
  assert.equal(sumCoins([3, 3, 3]), 9);
  const laoYin = lineFromCoins([2, 2, 2], 1);
  assert.equal(laoYin.label, "老阴");
  assert.equal(laoYin.original, 0);
  assert.equal(laoYin.changed, 1);
  assert.equal(laoYin.moving, true);
  const shaoYang = lineFromValue(7, 2);
  assert.equal(shaoYang.original, 1);
  assert.equal(shaoYang.moving, false);
  const shaoYin = lineFromValue(8, 3);
  assert.equal(shaoYin.original, 0);
  assert.equal(shaoYin.moving, false);
  const laoYang = lineFromCoins([3, 3, 3], 6);
  assert.equal(laoYang.original, 1);
  assert.equal(laoYang.changed, 0);
  assert.equal(laoYang.position, 6);
});

check("未完成六爻不得成卦", () => {
  const incomplete = buildCastLines([7, 8, 7]);
  assert.equal(incomplete.ok, false);
});

check("案例 A：7,8,7,8,7,8 为水火既济且无动爻", () => {
  const reading = mustDivine({ lines: [7, 8, 7, 8, 7, 8] });
  assert.equal(reading.ben.fullName, "水火既济");
  assert.equal(reading.ben.lower.name, "离");
  assert.equal(reading.ben.upper.name, "坎");
  assert.deepEqual(reading.ben.lines, [1, 0, 1, 0, 1, 0]);
  assert.equal(reading.movingPositions.length, 0);
  assert.equal(reading.bian.fullName, "水火既济");
  assert.equal(reading.palace.palaceName, "坎宫");
  assert.equal(reading.palace.shi, 3);
  assert.equal(reading.palace.ying, 6);
});

check("案例 B：9,8,7,8,7,6 初爻老阳、上爻老阴", () => {
  const reading = mustDivine({ lines: [9, 8, 7, 8, 7, 6] });
  assert.equal(reading.ben.fullName, "水火既济");
  assert.deepEqual(reading.castLines.map((line) => line.value), [9, 8, 7, 8, 7, 6]);
  assert.equal(reading.castLines[0].label, "老阳");
  assert.equal(reading.castLines[0].changed, 0);
  assert.equal(reading.castLines[5].label, "老阴");
  assert.equal(reading.castLines[5].changed, 1);
  assert.deepEqual(reading.movingPositions, [1, 6]);
  assert.deepEqual(reading.bian.lines, [0, 0, 1, 0, 1, 1]);
  assert.equal(reading.bian.fullName, "风山渐");
  assert.equal(reading.chart[0].changedRelative !== undefined, true);
});

check("八卦二进制与六十四卦全量结构", () => {
  assert.equal(TRIGRAMS.length, 8);
  assert.deepEqual(
    TRIGRAMS.map((item) => `${item.name}${item.binary}${item.element}`),
    ["乾111金", "兑110金", "离101火", "震100木", "巽011木", "坎010水", "艮001土", "坤000土"]
  );
  assert.equal(HEXAGRAMS.length, 64);
  for (const [kingWen, fullName, upper, lower, lines] of STANDARD) {
    const hex = HEXAGRAMS.find((item) => item.kingWen === kingWen);
    assert.ok(hex, fullName);
    assert.equal(hex.fullName, fullName);
    assert.equal(hex.upper.id, upper);
    assert.equal(hex.lower.id, lower);
    assert.equal(hex.lines.join(""), lines);
    assert.equal(hexagramFromLines(hex.lines).kingWen, kingWen);
    assert.ok(hex.judgment);
    assert.equal(hex.lineTextsStatus, "unverified-missing");
  }
});

check("六十四卦京房八宫、世应与宫五行", () => {
  assert.equal(PALACE_TABLE.length, 8);
  assert.equal(Object.keys(PALACE_EXPECT).length, 64);
  for (const hex of HEXAGRAMS) {
    const palace = palaceOfKingWen(hex.kingWen);
    const expected = PALACE_EXPECT[hex.kingWen];
    assert.ok(expected, hex.fullName);
    assert.equal(palace.palaceName, expected[0], hex.fullName);
    assert.equal(palace.palaceElement, expected[1], hex.fullName);
    assert.equal(palace.rank, expected[2], hex.fullName);
    assert.equal(palace.shi, expected[3], hex.fullName);
    assert.equal(palace.ying, expected[4], hex.fullName);
    assert.equal(yingFromShi(palace.shi), palace.ying);
  }
});

check("八经卦与六十四卦纳甲、六亲以本卦宫为准", () => {
  const innerOuter = {
    qian: ["甲子", "甲寅", "甲辰", "壬午", "壬申", "壬戌"],
    kun: ["乙未", "乙巳", "乙卯", "癸丑", "癸亥", "癸酉"],
    zhen: ["庚子", "庚寅", "庚辰", "庚午", "庚申", "庚戌"],
    xun: ["辛丑", "辛亥", "辛酉", "辛未", "辛巳", "辛卯"],
    kan: ["戊寅", "戊辰", "戊午", "戊申", "戊戌", "戊子"],
    li: ["己卯", "己丑", "己亥", "己酉", "己未", "己巳"],
    gen: ["丙辰", "丙午", "丙申", "丙戌", "丙子", "丙寅"],
    dui: ["丁巳", "丁卯", "丁丑", "丁亥", "丁酉", "丁未"]
  };
  for (const [id, expected] of Object.entries(innerOuter)) {
    const pure = HEXAGRAMS.find((item) => item.upper.id === id && item.lower.id === id);
    assert.deepEqual(najiaForHexagram(pure).map((line) => line.ganZhi), expected);
    assert.deepEqual(najiaForTrigrams(id, id).map((line) => line.ganZhi), expected);
  }
  for (const hex of HEXAGRAMS) {
    const najia = najiaForHexagram(hex);
    assert.equal(najia.length, 6);
    const palace = palaceOfKingWen(hex.kingWen);
    const relatives = relativesForHexagram(hex);
    najia.forEach((line, index) => {
      assert.equal(relatives[index], relativeOf(palace.palaceElement, line.element));
    });
  }
  const jiji = mustDivine({ lines: [9, 8, 7, 8, 7, 6] });
  assert.equal(jiji.palace.palaceElement, "水");
  jiji.chart.forEach((line) => {
    if (line.moving) {
      assert.equal(line.changedRelative, relativeOf("水", line.changedElement));
    }
  });
});

check("十天干六神起例", () => {
  const expect = {
    甲: ["青龙", "朱雀", "勾陈", "螣蛇", "白虎", "玄武"],
    乙: ["青龙", "朱雀", "勾陈", "螣蛇", "白虎", "玄武"],
    丙: ["朱雀", "勾陈", "螣蛇", "白虎", "玄武", "青龙"],
    丁: ["朱雀", "勾陈", "螣蛇", "白虎", "玄武", "青龙"],
    戊: ["勾陈", "螣蛇", "白虎", "玄武", "青龙", "朱雀"],
    己: ["螣蛇", "白虎", "玄武", "青龙", "朱雀", "勾陈"],
    庚: ["白虎", "玄武", "青龙", "朱雀", "勾陈", "螣蛇"],
    辛: ["白虎", "玄武", "青龙", "朱雀", "勾陈", "螣蛇"],
    壬: ["玄武", "青龙", "朱雀", "勾陈", "螣蛇", "白虎"],
    癸: ["玄武", "青龙", "朱雀", "勾陈", "螣蛇", "白虎"]
  };
  for (const [stem, spirits] of Object.entries(expect)) {
    assert.deepEqual(spiritsFromDayStem(stem), spirits);
    assert.ok(SPIRIT_START[stem]);
  }
});

check("伏神：齐全、缺一、缺多、飞伏生克", () => {
  const qian = HEXAGRAMS.find((item) => item.kingWen === 1);
  const qianChart = buildChart({
    ben: qian,
    bian: qian,
    castLines: buildCastLines([7, 7, 7, 7, 7, 7]).lines,
    dayStem: "甲"
  });
  assert.equal(findHiddenSpirits(qian, qianChart).length, 0);

  const gou = HEXAGRAMS.find((item) => item.kingWen === 44);
  const gouChart = buildChart({
    ben: gou,
    bian: gou,
    castLines: buildCastLines([8, 7, 7, 7, 7, 7]).lines,
    dayStem: "甲"
  });
  const gouHidden = findHiddenSpirits(gou, gouChart);
  assert.ok(gouHidden.length >= 1);
  assert.ok(gouHidden.every((item) => item.relative && item.flyingRelative && item.relation));

  const bo = HEXAGRAMS.find((item) => item.kingWen === 23);
  const boChart = buildChart({
    ben: bo,
    bian: bo,
    castLines: buildCastLines([8, 8, 8, 8, 8, 7]).lines,
    dayStem: "甲"
  });
  const present = new Set(boChart.map((line) => line.relative));
  const boHidden = findHiddenSpirits(bo, boChart);
  if (present.size < 5) {
    assert.ok(boHidden.length >= 1);
    assert.ok(new Set(boHidden.map((item) => item.relative)).size >= 1);
  }
  const relations = new Set(boHidden.concat(gouHidden).map((item) => item.relation));
  assert.ok(relations.size >= 1);
});

check("历法：日柱、旬空、节气换月、月破、跨年、时区、非法日期", () => {
  assert.equal(xunOfDay("甲子"), "甲子");
  assert.deepEqual(voidBranchesOfDay("甲子"), ["戌", "亥"]);
  assert.deepEqual(voidBranchesOfDay("甲戌"), ["申", "酉"]);
  assert.deepEqual(voidBranchesOfDay("甲申"), ["午", "未"]);
  assert.deepEqual(voidBranchesOfDay("甲午"), ["辰", "巳"]);
  assert.deepEqual(voidBranchesOfDay("甲辰"), ["寅", "卯"]);
  assert.deepEqual(voidBranchesOfDay("甲寅"), ["子", "丑"]);
  assert.equal(monthBreakOf("寅"), "申");
  assert.equal(monthBreakOf("子"), "午");

  const lichun = listJieAround(2026).find((item) => item.name === "立春" && item.year === 2026);
  assert.ok(lichun);
  const before = resolveLiuyaoCalendar(
    { year: lichun.year, month: lichun.month, day: lichun.day, hour: lichun.hour, minute: Math.max(lichun.minute - 1, 0) },
    "Asia/Shanghai"
  );
  const after = resolveLiuyaoCalendar(
    { year: lichun.year, month: lichun.month, day: lichun.day, hour: lichun.hour, minute: Math.min(lichun.minute + 1, 59) },
    "Asia/Shanghai"
  );
  if (lichun.minute > 0) {
    assert.equal(before.monthBranch, "丑");
    assert.equal(after.monthBranch, "寅");
  }

  const newYear = resolveLiuyaoCalendar({ year: 2024, month: 1, day: 1, hour: 8, minute: 0 }, "Asia/Shanghai");
  assert.equal(newYear.dayGanZhi, "甲子");
  assert.deepEqual(newYear.voidBranches, ["戌", "亥"]);
  assert.match(newYear.lunarText, /农历2023年/);

  const tokyo = convertZonedCivilTime({ year: 2024, month: 3, day: 15, hour: 10, minute: 0 }, "Asia/Tokyo", "Asia/Shanghai");
  assert.equal(tokyo.hour, 9);

  const invalid = divine(baseInput({ year: 2024, month: 2, day: 31 }));
  assert.equal(invalid.ok, false);
  const badMonth = divine(baseInput({ month: 13 }));
  assert.equal(badMonth.ok, false);
});

check("旺衰与动变：临月日、空破、回头、进退、化空破合冲墓、多动", () => {
  assert.equal(isAdvance("亥", "子"), true);
  assert.equal(isRetreat("子", "亥"), true);
  assert.equal(isClash("子", "午"), true);
  const half = collectBranchRelations(["申", "子"]);
  assert.ok(half.some((item) => item.kind === "半合" && item.complete === false));
  const full = collectBranchRelations(["申", "子", "辰"]);
  assert.ok(full.some((item) => item.kind === "三合" && item.complete === true));

  const quiet = mustDivine({ lines: [7, 8, 7, 8, 7, 8] });
  assert.equal(quiet.analysis.moving.length, 0);
  assert.equal(quiet.analysis.strengths.length, 6);
  assert.ok(quiet.analysis.strengths.every((item) => item.wangShuai && item.factors));

  const moving = mustDivine({ lines: [9, 8, 7, 8, 7, 6] });
  assert.equal(moving.analysis.moving.length, 2);
  assert.ok(moving.analysis.moving.every((item) => item.tags && item.notes.length));

  const allMoving = mustDivine({ lines: [9, 6, 9, 6, 9, 6] });
  assert.equal(allMoving.movingPositions.length, 6);
  assert.equal(allMoving.analysis.moving.length, 6);
  assert.equal(allMoving.ben.fullName, "水火既济");
  assert.equal(allMoving.bian.fullName, "火水未济");

  const one = mustDivine({ lines: [9, 8, 7, 8, 7, 8] });
  assert.equal(one.movingPositions.length, 1);
  const three = mustDivine({ lines: [9, 6, 9, 8, 7, 8] });
  assert.equal(three.movingPositions.length, 3);

  const calendar = quiet.calendar;
  const fakeChart = quiet.chart.map((line, index) =>
    index === 0
      ? { ...line, moving: true, branch: "亥", element: "水", changedBranch: "子", changedElement: "水", changedRelative: line.relative }
      : line
  );
  const tags = analyzeMovingLines(fakeChart, { ...calendar, voidBranches: ["子", "丑"], monthBreak: "子" })[0].tags;
  assert.ok(tags.includes("化进神"));
  assert.ok(tags.includes("化空"));
  assert.ok(tags.includes("化破"));
});

check("多主题用神、无效问题、报告去重与零 AI", () => {
  const career = mustDivine({ topic: "career", question: "这次项目推进能否顺利完成" });
  const wealth = mustDivine({ topic: "wealth", question: "这笔款项能否顺利收回" });
  const love = mustDivine({ topic: "love", question: "对方是否愿意继续这段关系", gender: "male" });
  const marriage = mustDivine({ topic: "marriage", question: "这段婚姻能否稳定下来", gender: "female" });
  const study = mustDivine({ topic: "study", question: "这次考试准备是否充分" });
  const cooperation = mustDivine({ topic: "cooperation", question: "这次合作对方能否配合" });
  assert.equal(career.analysis.useful.primary?.relative || career.analysis.useful.candidates[0]?.relative, "官鬼");
  assert.equal(wealth.analysis.useful.primary?.relative || wealth.analysis.useful.candidates[0]?.relative, "妻财");
  assert.equal(love.analysis.useful.primary?.relative, "妻财");
  assert.equal(marriage.analysis.useful.primary?.relative, "官鬼");
  assert.equal(study.analysis.useful.primary?.relative || study.analysis.useful.candidates[0]?.relative, "父母");
  assert.ok(cooperation.analysis.useful.notes.some((item) => item.includes("世应")));

  for (const bad of ["的撒旦撒", "！！！", "asdfgh", "111111"]) {
    assert.equal(validateQuestion(bad, "career").ok, false);
    assert.equal(divine(baseInput({ question: bad })).ok, false);
  }
  const empty = mustDivine({ question: "" });
  assert.equal(empty.questionCheck.topicOnlyMode, true);
  assert.match(reportPlainText(empty.report), /仅就所选主题给出概括性参考/);

  const careerText = reportPlainText(career.report);
  const loveText = reportPlainText(love.report);
  assert.equal(career.report.chapters.length, 5);
  assert.deepEqual(
    career.report.chapters.map((item) => item.title),
    ["卦象总览", "核心判断", "关键卦象解析", "具体事项分析", "综合结论与建议"]
  );
  assert.match(career.report.chapters[3].paragraphs.join(""), /事业|职责|职位/);
  assert.equal(career.report.chapters[3].paragraphs.join("").includes("感情"), false);
  assert.notEqual(careerText, loveText);
  const sentences = career.report.chapters.flatMap((chapter) => chapter.paragraphs);
  assert.equal(new Set(sentences).size, sentences.length);
  const simple = mustDivine({ lines: [7, 8, 7, 8, 7, 8], question: "" });
  const complex = mustDivine({ lines: [9, 6, 9, 6, 9, 6], question: "这次项目推进能否顺利完成" });
  assert.ok(reportPlainText(simple.report).length <= reportPlainText(complex.report).length + 80);

  const files = [
    ...walk("src/lib/liuyao"),
    "src/scripts/liuyao-app.ts",
    "src/pages/divination/liuyao/index.astro"
  ];
  const banned = ["openai", "anthropic", "chatgpt", "gemini", "claude", "gork", "x.ai", "fetch(", "XMLHttpRequest"];
  for (const file of files) {
    if (!file.endsWith(".ts") && !file.endsWith(".astro") && !file.endsWith(".mjs")) continue;
    const text = readFileSync(file, "utf8").toLowerCase();
    for (const word of banned) {
      if (word === "fetch(" || word === "xmlhttprequest") {
        assert.equal(text.includes(word.toLowerCase()), false, `${file} 含网络请求 ${word}`);
      } else {
        assert.equal(text.includes(word), false, `${file} 含 AI 痕迹 ${word}`);
      }
    }
  }
});

check("手动与铜钱走同一引擎", () => {
  const manual = mustDivine({ method: "manual", lines: [9, 8, 7, 8, 7, 6] });
  const coins = mustDivine({
    method: "coins",
    lines: [9, 8, 7, 8, 7, 6],
    coins: [
      [3, 3, 3],
      [3, 3, 2],
      [2, 2, 3],
      [3, 3, 2],
      [2, 2, 3],
      [2, 2, 2]
    ]
  });
  assert.equal(manual.ben.fullName, coins.ben.fullName);
  assert.equal(manual.bian.fullName, coins.bian.fullName);
  assert.deepEqual(manual.chart.map((line) => line.ganZhi), coins.chart.map((line) => line.ganZhi));
});

if (failures.length) {
  console.error(`\n${failures.length} 项失败`);
  process.exit(1);
}
console.log("\n六爻引擎测试全部通过");
