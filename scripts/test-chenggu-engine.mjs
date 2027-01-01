import assert from "node:assert/strict";
import { register } from "node:module";
import { pathToFileURL } from "node:url";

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

const { YEAR_WEIGHTS } = await import("../src/lib/chenggu/data/year-weights.ts");
const { MONTH_WEIGHTS } = await import("../src/lib/chenggu/data/month-weights.ts");
const { DAY_WEIGHTS } = await import("../src/lib/chenggu/data/day-weights.ts");
const { HOUR_WEIGHTS } = await import("../src/lib/chenggu/data/hour-weights.ts");
const { POEMS, poemOf } = await import("../src/lib/chenggu/data/poems.ts");
const { calculateChenggu } = await import("../src/lib/chenggu/calculator.ts");
const { buildChengguReport, reportHasBannedPhrase } = await import("../src/lib/chenggu/report.ts");
const { formatQian } = await import("../src/lib/chenggu/format.ts");
const { solarToLunar, lunarToSolar, validateLunarDate } = await import("../src/lib/bazi/lunar.ts");
const { CHENGGU_BANNED_PHRASES, CHENGGU_SOURCE } = await import("../src/lib/chenggu/version.ts");

const failures = [];
let passed = 0;

function check(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`ok  ${name}`);
  } catch (error) {
    failures.push({ name, error });
    console.error(`fail  ${name}`);
    console.error(error);
  }
}

function input(partial) {
  return {
    name: "",
    gender: "male",
    calendar: "solar",
    year: 1984,
    month: 2,
    day: 2,
    leapMonth: false,
    shichen: "zi",
    hourUnknown: false,
    ...partial
  };
}

function chartOf(partial) {
  const result = calculateChenggu(input(partial));
  assert.equal(result.ok, true, result.ok ? "" : result.message);
  return result;
}

const GANZHI = [
  "甲子", "乙丑", "丙寅", "丁卯", "戊辰", "己巳", "庚午", "辛未", "壬申", "癸酉",
  "甲戌", "乙亥", "丙子", "丁丑", "戊寅", "己卯", "庚辰", "辛巳", "壬午", "癸未",
  "甲申", "乙酉", "丙戌", "丁亥", "戊子", "己丑", "庚寅", "辛卯", "壬辰", "癸巳",
  "甲午", "乙未", "丙申", "丁酉", "戊戌", "己亥", "庚子", "辛丑", "壬寅", "癸卯",
  "甲辰", "乙巳", "丙午", "丁未", "戊申", "己酉", "庚戌", "辛亥", "壬子", "癸丑",
  "甲寅", "乙卯", "丙辰", "丁巳", "戊午", "己未", "庚申", "辛酉", "壬戌", "癸亥"
];

const EXPECTED_YEAR = {
  甲子: 12, 乙丑: 9, 丙寅: 6, 丁卯: 7, 戊辰: 12, 己巳: 5, 庚午: 9, 辛未: 8, 壬申: 7, 癸酉: 8,
  甲戌: 15, 乙亥: 9, 丙子: 16, 丁丑: 8, 戊寅: 8, 己卯: 19, 庚辰: 12, 辛巳: 6, 壬午: 8, 癸未: 7,
  甲申: 5, 乙酉: 15, 丙戌: 6, 丁亥: 16, 戊子: 15, 己丑: 7, 庚寅: 9, 辛卯: 12, 壬辰: 10, 癸巳: 7,
  甲午: 15, 乙未: 6, 丙申: 5, 丁酉: 14, 戊戌: 14, 己亥: 9, 庚子: 7, 辛丑: 7, 壬寅: 9, 癸卯: 12,
  甲辰: 8, 乙巳: 7, 丙午: 13, 丁未: 5, 戊申: 14, 己酉: 5, 庚戌: 9, 辛亥: 17, 壬子: 5, 癸丑: 7,
  甲寅: 12, 乙卯: 8, 丙辰: 8, 丁巳: 6, 戊午: 19, 己未: 6, 庚申: 8, 辛酉: 16, 壬戌: 10, 癸亥: 7
};

const EXPECTED_MONTH = [6, 7, 18, 9, 5, 16, 9, 15, 18, 8, 9, 5];
const EXPECTED_DAY = [5, 10, 8, 15, 16, 15, 8, 16, 8, 16, 9, 17, 8, 17, 10, 8, 9, 18, 5, 15, 10, 9, 8, 9, 15, 18, 7, 8, 16, 6];
const EXPECTED_HOUR = { zi: 16, chou: 6, yin: 7, mao: 10, chen: 9, si: 16, wu: 10, wei: 8, shen: 8, you: 9, xu: 6, hai: 6 };

check("六十甲子年份骨重表完整且为正整数钱", () => {
  assert.equal(YEAR_WEIGHTS.length, 60);
  GANZHI.forEach((ganzhi, index) => {
    const item = YEAR_WEIGHTS[index];
    assert.equal(item.ganzhi, ganzhi);
    assert.equal(item.qian, EXPECTED_YEAR[ganzhi]);
    assert.equal(Number.isInteger(item.qian) && item.qian > 0, true);
    assert.ok(item.source.includes("袁天罡称骨歌"));
    assert.ok(item.versionNote.length > 8);
    assert.ok(item.cycleNote.includes("六十甲子"));
  });
  assert.equal(YEAR_WEIGHTS.find((item) => item.ganzhi === "癸亥").qian, 7);
});

check("十二月、三十日、十二时辰骨重表完整", () => {
  assert.equal(MONTH_WEIGHTS.length, 12);
  assert.equal(DAY_WEIGHTS.length, 30);
  assert.equal(HOUR_WEIGHTS.length, 12);
  MONTH_WEIGHTS.forEach((item, index) => {
    assert.equal(item.qian, EXPECTED_MONTH[index]);
    assert.equal(Number.isInteger(item.qian) && item.qian > 0, true);
    assert.ok(item.source.includes(CHENGGU_SOURCE.slice(1, 8)));
  });
  DAY_WEIGHTS.forEach((item, index) => {
    assert.equal(item.qian, EXPECTED_DAY[index]);
    assert.equal(Number.isInteger(item.qian) && item.qian > 0, true);
    assert.ok(item.source);
  });
  assert.equal(DAY_WEIGHTS[19].qian, 15);
  HOUR_WEIGHTS.forEach((item) => {
    assert.equal(item.qian, EXPECTED_HOUR[item.shichen]);
    assert.equal(Number.isInteger(item.qian) && item.qian > 0, true);
    assert.ok(item.source);
  });
});

check("全部可达总骨重都有核对过的歌诀", () => {
  const reachable = new Set();
  for (const year of YEAR_WEIGHTS) {
    for (const month of MONTH_WEIGHTS) {
      for (const day of DAY_WEIGHTS) {
        for (const hour of HOUR_WEIGHTS) {
          reachable.add(year.qian + month.qian + day.qian + hour.qian);
        }
      }
    }
  }
  const weights = [...reachable].sort((a, b) => a - b);
  assert.equal(weights[0], 21);
  assert.equal(weights[weights.length - 1], 71);
  assert.equal(reachable.has(72), false);
  for (let qian = 21; qian <= 71; qian += 1) {
    assert.equal(reachable.has(qian), true, `缺少可达骨重 ${qian}`);
    const poem = poemOf(qian);
    assert.ok(poem, `缺少歌诀 ${qian}`);
    assert.equal(poem.weightQian, qian);
    assert.equal(poem.weightLabel, formatQian(qian));
    ["originalText", "source", "plainExplanation", "traditionalMeaning", "modernReference", "scope"].forEach((key) => {
      assert.equal(typeof poem[key], "string");
      assert.ok(poem[key].trim().length > 0, `${qian} ${key} 为空`);
    });
    assert.ok(poem.source.includes("袁天罡称骨歌"));
  }
  assert.equal(POEMS.length, 52);
  assert.ok(poemOf(72)?.originalText.includes("此格世界罕有生"));
});

check("公历转农历与正月初一换年", () => {
  const lunar = solarToLunar(1984, 2, 2);
  assert.deepEqual(lunar, { year: 1984, month: 1, day: 1, leapMonth: false });
  const chart = chartOf({ calendar: "solar", year: 1984, month: 2, day: 2, shichen: "zi" });
  assert.equal(chart.yearGanzhi, "甲子");
  assert.equal(chart.lunarText, "农历1984年正月初一");

  const beforeNewYear = chartOf({ calendar: "solar", year: 1990, month: 1, day: 26, shichen: "wu" });
  assert.equal(beforeNewYear.lunar.year, 1989);
  assert.equal(beforeNewYear.yearGanzhi, "己巳");

  const afterNewYear = chartOf({ calendar: "solar", year: 1990, month: 1, day: 27, shichen: "wu" });
  assert.equal(afterNewYear.lunar.year, 1990);
  assert.equal(afterNewYear.yearGanzhi, "庚午");
});

check("农历闰月按当月本月份计重", () => {
  const solar = lunarToSolar(2020, 4, 1, true);
  assert.deepEqual(solar, { year: 2020, month: 5, day: 23 });
  const leap = chartOf({
    calendar: "lunar",
    year: 2020,
    month: 4,
    day: 1,
    leapMonth: true,
    shichen: "si"
  });
  const normal = chartOf({
    calendar: "lunar",
    year: 2020,
    month: 4,
    day: 1,
    leapMonth: false,
    shichen: "si"
  });
  assert.equal(leap.lunar.leapMonth, true);
  assert.equal(leap.monthWeight.qian, 9);
  assert.equal(leap.monthWeight.qian, normal.monthWeight.qian);
  assert.match(leap.leapMonthNote, /闰月按当月本月份计重/);
  const invalid = validateLunarDate(2021, 4, 1, true);
  assert.equal(invalid.ok, false);
});

check("年份边界 1901–2099", () => {
  const start = chartOf({ calendar: "solar", year: 1901, month: 2, day: 19, shichen: "chou" });
  assert.equal(start.lunarText, "农历1901年正月初一");
  assert.equal(start.yearGanzhi, "辛丑");
  const end = calculateChenggu(input({ calendar: "solar", year: 2099, month: 12, day: 31, shichen: "hai" }));
  assert.equal(end.ok, true);
  const tooEarly = calculateChenggu(input({ calendar: "solar", year: 1900, month: 12, day: 31, shichen: "zi" }));
  const tooLate = calculateChenggu(input({ calendar: "solar", year: 2100, month: 1, day: 1, shichen: "zi" }));
  assert.equal(tooEarly.ok, false);
  assert.equal(tooLate.ok, false);
});

check("出生时辰不详不生成伪造歌诀", () => {
  const chart = chartOf({ hourUnknown: true, shichen: "" });
  assert.equal(chart.hourUnknown, true);
  assert.equal(chart.totalQian, null);
  assert.equal(chart.poem, null);
  assert.equal(chart.hourWeight, null);
  assert.ok(chart.hourRange);
  assert.equal(chart.hourRange.items.length, 12);
  assert.equal(chart.baseQian, chart.yearWeight.qian + chart.monthWeight.qian + chart.dayWeight.qian);
  const report = buildChengguReport(chart);
  assert.equal(report.hourUnknown, true);
  assert.match(report.headlinePoem, /时辰不详/);
  assert.equal(report.plainText.includes("此命终身运不通"), false);
  assert.equal(reportHasBannedPhrase(report), false);
});

const CASES = [
  {
    name: "案例1 公历1984-02-02 子时 男",
    input: { calendar: "solar", year: 1984, month: 2, day: 2, shichen: "zi", gender: "male" },
    expected: {
      lunarText: "农历1984年正月初一",
      yearGanzhi: "甲子",
      yearQian: 12,
      monthQian: 6,
      dayQian: 5,
      hourQian: 16,
      totalQian: 39,
      totalLabel: "三两九钱",
      poemStart: "此命终身运不通"
    }
  },
  {
    name: "案例2 公历1990-01-26 午时 女 春节前仍属己巳",
    input: { calendar: "solar", year: 1990, month: 1, day: 26, shichen: "wu", gender: "female" },
    expected: {
      lunarText: "农历1989年腊月三十",
      yearGanzhi: "己巳",
      yearQian: 5,
      monthQian: 5,
      dayQian: 6,
      hourQian: 10,
      totalQian: 26,
      totalLabel: "二两六钱",
      poemStart: "平生衣禄苦中求"
    }
  },
  {
    name: "案例3 农历2020闰四月初一 巳时",
    input: { calendar: "lunar", year: 2020, month: 4, day: 1, leapMonth: true, shichen: "si", gender: "male" },
    expected: {
      lunarText: "农历2020年闰四月初一",
      yearGanzhi: "庚子",
      yearQian: 7,
      monthQian: 9,
      dayQian: 5,
      hourQian: 16,
      totalQian: 37,
      totalLabel: "三两七钱",
      poemStart: "此命般般事不成"
    }
  }
];

check("三组实测案例逐项对照", () => {
  CASES.forEach((item) => {
    const chart = chartOf(item.input);
    const report = buildChengguReport(chart);
    const actual = {
      lunarText: chart.lunarText,
      yearGanzhi: chart.yearGanzhi,
      yearQian: chart.yearWeight.qian,
      monthQian: chart.monthWeight.qian,
      dayQian: chart.dayWeight.qian,
      hourQian: chart.hourWeight.qian,
      totalQian: chart.totalQian,
      totalLabel: chart.totalLabel,
      poemStart: chart.poem.originalText.slice(0, item.expected.poemStart.length)
    };
    console.log(`\n对照 ${item.name}`);
    Object.keys(item.expected).forEach((key) => {
      const same = actual[key] === item.expected[key];
      console.log(`  ${key}: 预期 ${item.expected[key]} | 实际 ${actual[key]} | ${same ? "一致" : "不一致"}`);
      assert.equal(actual[key], item.expected[key], `${item.name} ${key}`);
    });
    assert.equal(report.sections.length, 5);
    assert.deepEqual(report.sections.map((section) => section.id), ["01", "02", "03", "04", "05"]);
    assert.equal(report.sections[0].title, "出生信息");
    assert.equal(report.sections[1].title, "骨重计算");
    assert.equal(report.sections[2].title, "称骨歌诀");
    assert.equal(report.sections[3].title, "白话解读");
    assert.equal(report.sections[4].title, "综合解读");
    assert.equal(reportHasBannedPhrase(report), false);
    CHENGGU_BANNED_PHRASES.forEach((phrase) => {
      assert.equal(report.plainText.includes(phrase), false, phrase);
    });
    assert.equal(chart.yearWeight.qian + chart.monthWeight.qian + chart.dayWeight.qian + chart.hourWeight.qian, chart.totalQian);
    console.log(`  报告五节: 完整`);
    console.log(`  禁词过滤: 通过`);
  });
});

if (failures.length) {
  console.error(`\n${failures.length} 项测试失败，通过 ${passed} 项`);
  process.exit(1);
}

console.log(`\n全部称骨引擎测试通过，共 ${passed} 项`);
