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

const { PALACE_ORDER, PALACE_RULES, palaceByIndex } = await import("../src/lib/xiaoliuren/data/palaces.ts");
const {
  countFromStart,
  countFromPalace,
  monthPalaceIndex,
  dayPalaceIndex,
  hourPalaceIndex,
  hourToShichen,
  parsePositiveInteger,
  castByTime,
  castByNumbers,
  divine
} = await import("../src/lib/xiaoliuren/calculator.ts");
const { TOPIC_PALACE_RULES, TOPICS, topicPalaceRule } = await import("../src/lib/xiaoliuren/rules/topics.ts");
const { validateQuestion } = await import("../src/lib/xiaoliuren/question-validator.ts");
const {
  buildXiaoliurenReport,
  reportHasBannedPhrase,
  reportHasExtremePhrase,
  reportCharCount,
  XIAOLIUREN_BANNED_PHRASES,
  XIAOLIUREN_EXTREME_PHRASES
} = await import("../src/lib/xiaoliuren/report.ts");
const { solarToLunar, lunarToSolar, lunarYearLeapMonth } = await import("../src/lib/bazi/lunar.ts");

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

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

function timeChart(partial) {
  const result = castByTime({
    method: "time",
    calendar: "solar",
    year: 2026,
    month: 2,
    day: 17,
    hour: 11,
    minute: 30,
    topic: "career",
    question: "",
    ...partial
  });
  assert.equal(result.ok, true, result.ok ? "" : result.message);
  return result;
}

function numberChart(partial) {
  const result = castByNumbers({
    method: "number",
    n1: 8,
    n2: 3,
    n3: 5,
    topic: "find",
    question: "",
    ...partial
  });
  assert.equal(result.ok, true, result.ok ? "" : result.message);
  return result;
}

check("六宫固定顺序与索引", () => {
  assert.deepEqual(PALACE_ORDER, ["大安", "留连", "速喜", "赤口", "小吉", "空亡"]);
  assert.equal(PALACE_RULES.length, 6);
  PALACE_RULES.forEach((palace, index) => {
    assert.equal(palace.index, index);
    assert.equal(palace.order, index + 1);
    assert.equal(palace.name, PALACE_ORDER[index]);
    assert.ok(palace.element);
    assert.ok(palace.elementNote.includes("口径") || palace.elementNote.includes("取象"));
    assert.ok(palace.spirit);
    assert.ok(palace.spiritNote.includes("口径"));
    assert.ok(palace.imagery);
    assert.ok(palace.favorable);
    assert.ok(palace.unfavorable);
    assert.ok(palace.suitableFocus);
    assert.ok(palace.unsuitableConclusion);
  });
});

check("循环取模边界含 1、6、7、8、12、30、100", () => {
  const expected = {
    1: "大安",
    6: "空亡",
    7: "大安",
    8: "留连",
    12: "空亡",
    30: "空亡",
    100: "赤口"
  };
  Object.entries(expected).forEach(([count, name]) => {
    const index = countFromStart(Number(count));
    assert.equal(palaceByIndex(index).name, name, `起点计数 ${count}`);
  });
  assert.equal(countFromPalace(1, 8), 2);
  assert.equal(palaceByIndex(countFromPalace(0, 7)).name, "大安");
  assert.equal(palaceByIndex(countFromPalace(5, 2)).name, "大安");
});

check("农历 1–12 月月宫", () => {
  const names = [];
  for (let month = 1; month <= 12; month += 1) {
    names.push(palaceByIndex(monthPalaceIndex(month)).name);
  }
  assert.deepEqual(names, ["大安", "留连", "速喜", "赤口", "小吉", "空亡", "大安", "留连", "速喜", "赤口", "小吉", "空亡"]);
});

check("初一至三十日宫循环", () => {
  for (let day = 1; day <= 30; day += 1) {
    const index = dayPalaceIndex(0, day);
    assert.equal(index, (day - 1) % 6);
  }
  assert.equal(palaceByIndex(dayPalaceIndex(0, 1)).name, "大安");
  assert.equal(palaceByIndex(dayPalaceIndex(0, 6)).name, "空亡");
  assert.equal(palaceByIndex(dayPalaceIndex(0, 7)).name, "大安");
  assert.equal(palaceByIndex(dayPalaceIndex(0, 30)).name, "空亡");
});

check("十二时辰与子时边界 23:00–00:59", () => {
  const expected = [
    [23, "zi", 1],
    [0, "zi", 1],
    [1, "chou", 2],
    [2, "chou", 2],
    [3, "yin", 3],
    [11, "wu", 7],
    [13, "wei", 8],
    [21, "hai", 12],
    [22, "hai", 12]
  ];
  expected.forEach(([hour, id, number]) => {
    const shichen = hourToShichen(hour);
    assert.equal(shichen.id, id);
    assert.equal(shichen.number, number);
  });
  const night = timeChart({ year: 2026, month: 2, day: 17, hour: 23, minute: 10, shichen: "" });
  const early = timeChart({ year: 2026, month: 2, day: 18, hour: 0, minute: 20, shichen: "" });
  assert.equal(night.cast.shichen.number, 1);
  assert.equal(early.cast.shichen.number, 1);
  assert.equal(night.cast.ziHour, true);
  assert.equal(night.cast.lunar.day, solarToLunar(2026, 2, 17).day);
  assert.equal(early.cast.lunar.day, solarToLunar(2026, 2, 18).day);
  assert.notEqual(night.cast.lunar.day, early.cast.lunar.day);
});

check("闰月按当月本月份计课", () => {
  assert.equal(lunarYearLeapMonth(2025), 6);
  const leapSolar = lunarToSolar(2025, 6, 8, true);
  assert.ok(leapSolar);
  const leapLunar = solarToLunar(leapSolar.year, leapSolar.month, leapSolar.day);
  assert.equal(leapLunar.leapMonth, true);
  assert.equal(leapLunar.month, 6);
  const leapChart = timeChart({
    calendar: "lunar",
    year: 2025,
    month: 6,
    day: 8,
    leapMonth: true,
    shichen: "si",
    hour: undefined
  });
  const regularChart = timeChart({
    calendar: "lunar",
    year: 2025,
    month: 6,
    day: 8,
    leapMonth: false,
    shichen: "si",
    hour: undefined
  });
  assert.equal(leapChart.cast.leapMonthUsed, true);
  assert.equal(leapChart.steps[0].index, monthPalaceIndex(6));
  assert.equal(leapChart.steps[0].name, regularChart.steps[0].name);
  assert.equal(leapChart.steps[1].name, regularChart.steps[1].name);
  assert.equal(leapChart.steps[2].name, regularChart.steps[2].name);
  assert.notEqual(leapChart.cast.solarText, regularChart.cast.solarText);
});

check("数字起课拒绝 0、负数、小数、空值与非整数", () => {
  ["", "0", "-3", "1.5", "2a", "01.0"].forEach((value) => {
    const parsed = parsePositiveInteger(value);
    assert.equal(parsed.ok, false, value);
  });
  const zero = castByNumbers({ method: "number", n1: 0, n2: 3, n3: 5, topic: "other", question: "" });
  assert.equal(zero.ok, false);
  const empty = castByNumbers({ method: "number", n1: "", n2: 3, n3: 5, topic: "other", question: "" });
  assert.equal(empty.ok, false);
});

check("三数连续起课与时间起课相互独立", () => {
  const numbers = numberChart({ n1: 8, n2: 3, n3: 5, topic: "find" });
  assert.equal(numbers.method, "number");
  assert.equal(numbers.cast.method, "number");
  assert.deepEqual(numbers.steps.map((item) => item.role), ["第一次落宫", "第二次落宫", "第三次落宫（最终落点）"]);
  assert.equal(numbers.steps[0].name, "留连");
  assert.equal(numbers.steps[1].name, "赤口");
  assert.equal(numbers.steps[2].name, "留连");
  assert.equal(numbers.processSummary.includes("月宫"), false);
  assert.equal(numbers.processSummary.includes("日宫"), false);
  assert.equal(numbers.processSummary.includes("时宫"), false);
  const report = buildXiaoliurenReport(numbers);
  assert.equal(report.plainText.includes("月宫"), false);
  assert.equal(report.plainText.includes("第一次落宫"), true);

  const time = timeChart({ year: 2027, month: 1, day: 1, hour: 14, minute: 20, topic: "wealth" });
  assert.equal(time.method, "time");
  assert.equal(time.steps[0].role, "月宫（背景）");
  assert.equal(time.steps[1].role, "日宫（过程）");
  assert.equal(time.steps[2].role, "时宫（最终落点）");
  assert.equal(time.processSummary.includes("第一次"), false);
});

check("9 大主题 × 6 宫共 54 条文案且无跨主题复制", () => {
  assert.equal(TOPICS.length, 9);
  assert.equal(TOPIC_PALACE_RULES.length, 54);
  const interpretations = new Set();
  const advices = new Set();
  TOPICS.forEach((topic) => {
    for (let palaceIndex = 0; palaceIndex < 6; palaceIndex += 1) {
      const rule = topicPalaceRule(topic.id, palaceIndex);
      assert.ok(rule.interpretation.length >= 20);
      assert.ok(rule.advice.length >= 12);
      assert.equal(interpretations.has(rule.interpretation), false, `解释重复：${rule.interpretation}`);
      assert.equal(advices.has(rule.advice), false, `建议重复：${rule.advice}`);
      interpretations.add(rule.interpretation);
      advices.add(rule.advice);
    }
  });
  const career = topicPalaceRule("career", 0).interpretation;
  ["wealth", "love", "find"].forEach((topic) => {
    assert.notEqual(topicPalaceRule(topic, 0).interpretation, career);
  });
});

check("问题留空可通过，乱码被拦截", () => {
  const empty = validateQuestion("", "career");
  assert.equal(empty.ok, true);
  assert.equal(empty.topicOnlyMode, true);
  const gibberish = validateQuestion("asdfgh", "career");
  assert.equal(gibberish.ok, false);
  const ok = validateQuestion("这批货款这周能否收回？", "wealth");
  assert.equal(ok.ok, true);
});

check("报告五节精炼、禁词与极端词过滤", () => {
  const samples = [
    timeChart({ year: 2027, month: 1, day: 1, hour: 14, minute: 20, topic: "career", question: "这次岗位调整能否落实？" }),
    timeChart({ calendar: "lunar", year: 2025, month: 6, day: 8, leapMonth: true, shichen: "si", hour: undefined, topic: "travel", question: "" }),
    numberChart({ n1: 8, n2: 3, n3: 5, topic: "find", question: "钥匙还能找到吗？" })
  ];
  samples.forEach((chart) => {
    const report = buildXiaoliurenReport(chart);
    assert.equal(report.sections.length, 5);
    assert.deepEqual(report.sections.map((item) => item.id), ["01", "02", "03", "04", "05"]);
    assert.deepEqual(report.sections.map((item) => item.title), ["起课信息", "落宫结果", "过程变化", "事项解读", "参考建议"]);
    assert.equal(reportHasBannedPhrase(report), false);
    assert.equal(reportHasExtremePhrase(report), false);
    XIAOLIUREN_BANNED_PHRASES.forEach((phrase) => assert.equal(report.plainText.includes(phrase), false, phrase));
    XIAOLIUREN_EXTREME_PHRASES.forEach((phrase) => assert.equal(report.plainText.includes(phrase), false, phrase));
    assert.ok(reportCharCount(report) < 1200, `报告过长：${reportCharCount(report)}`);
    report.sections.forEach((section) => {
      assert.ok(section.paragraphs.length <= 6);
    });
  });
});

check("全部主题落宫报告均无极端恐吓词", () => {
  TOPICS.forEach((topic) => {
    for (let n = 1; n <= 6; n += 1) {
      const chart = numberChart({ n1: n, n2: 1, n3: 1, topic: topic.id, question: "" });
      const report = buildXiaoliurenReport(chart);
      XIAOLIUREN_EXTREME_PHRASES.forEach((phrase) => {
        assert.equal(report.plainText.includes(phrase), false, `${topic.label}/${chart.finalPalace.name}/${phrase}`);
      });
    }
  });
});

check("引擎源码不接入外部测算接口", () => {
  const files = walk("src/lib/xiaoliuren").concat(["src/scripts/xiaoliuren-app.ts", "src/pages/divination/xiaoliuren/index.astro"]);
  files.forEach((file) => {
    const text = readFileSync(file, "utf8");
    assert.equal(/openai|anthropic|llm|chatgpt|http[s]?:\/\//i.test(text), false, file);
  });
});

const CASES = [
  {
    name: "案例1 时间起课 公历2027-01-01 14:20 未时",
    run: () => timeChart({ year: 2027, month: 1, day: 1, hour: 14, minute: 20, topic: "wealth", question: "" }),
    expected: {
      method: "time",
      lunarText: "农历2026年冬月廿四",
      shichen: "未时",
      monthPalace: "小吉",
      dayPalace: "赤口",
      hourPalace: "小吉",
      finalPalace: "小吉",
      processSummary: "月宫小吉 → 日宫赤口 → 时宫小吉"
    }
  },
  {
    name: "案例2 闰月时间起课 农历2025闰六月初八 巳时",
    run: () =>
      timeChart({
        calendar: "lunar",
        year: 2025,
        month: 6,
        day: 8,
        leapMonth: true,
        shichen: "si",
        hour: undefined,
        topic: "travel",
        question: ""
      }),
    expected: {
      method: "time",
      lunarText: "农历2025年闰六月初八",
      shichen: "巳时",
      monthPalace: "空亡",
      dayPalace: "大安",
      hourPalace: "空亡",
      finalPalace: "空亡",
      processSummary: "月宫空亡 → 日宫大安 → 时宫空亡"
    }
  },
  {
    name: "案例3 数字起课 8、3、5",
    run: () => numberChart({ n1: 8, n2: 3, n3: 5, topic: "find", question: "" }),
    expected: {
      method: "number",
      firstPalace: "留连",
      secondPalace: "赤口",
      thirdPalace: "留连",
      finalPalace: "留连",
      processSummary: "第一次留连 → 第二次赤口 → 第三次留连"
    }
  }
];

check("三组实测案例预期 vs 实际逐项对照", () => {
  CASES.forEach((item) => {
    const chart = item.run();
    const report = buildXiaoliurenReport(chart);
    const actual =
      chart.method === "time"
        ? {
            method: chart.method,
            lunarText: chart.cast.lunarText,
            shichen: chart.cast.shichen.name,
            monthPalace: chart.steps[0].name,
            dayPalace: chart.steps[1].name,
            hourPalace: chart.steps[2].name,
            finalPalace: chart.finalPalace.name,
            processSummary: chart.processSummary
          }
        : {
            method: chart.method,
            firstPalace: chart.steps[0].name,
            secondPalace: chart.steps[1].name,
            thirdPalace: chart.steps[2].name,
            finalPalace: chart.finalPalace.name,
            processSummary: chart.processSummary
          };
    console.log(`\n对照 ${item.name}`);
    Object.keys(item.expected).forEach((key) => {
      const same = actual[key] === item.expected[key];
      console.log(`  ${key}: 预期 ${item.expected[key]} | 实际 ${actual[key]} | ${same ? "一致" : "不一致"}`);
      assert.equal(actual[key], item.expected[key], `${item.name} ${key}`);
    });
    assert.equal(report.sections.length, 5);
    console.log("  报告五节: 完整");
  });
});

check("divine 分流两种起课", () => {
  const time = divine({
    method: "time",
    calendar: "solar",
    year: 2026,
    month: 2,
    day: 17,
    hour: 11,
    minute: 0,
    topic: "study",
    question: ""
  });
  const numbers = divine({ method: "number", n1: 1, n2: 6, n3: 7, topic: "study", question: "" });
  assert.equal(time.ok, true);
  assert.equal(numbers.ok, true);
  assert.equal(time.method, "time");
  assert.equal(numbers.method, "number");
  assert.equal(time.steps[2].name, "大安");
  assert.equal(numbers.steps[0].name, "大安");
  assert.equal(numbers.steps[1].name, "空亡");
  assert.equal(numbers.steps[2].name, "空亡");
});

if (failures.length) {
  console.error(`\n${failures.length} 项测试失败，通过 ${passed} 项`);
  process.exit(1);
}

console.log(`\n全部通过：${passed} 项`);
