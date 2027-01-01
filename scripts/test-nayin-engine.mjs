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

const { NAYIN_TABLE, NAYIN_NAMES_30, nayinOf } = await import("../src/lib/nayin/data/nayin-table.ts");
const { NAYIN_IMAGERY_RULES, imageryOf } = await import("../src/lib/nayin/data/imagery-rules.ts");
const { calculateNayin } = await import("../src/lib/nayin/calculator.ts");
const { buildNayinReport, reportHasBannedPhrase, NAYIN_BANNED_PHRASES, NAYIN_BOUNDARY_NOTE } = await import("../src/lib/nayin/report.ts");
const {
  analyzePairRelations,
  relationKind,
  relationDirection,
  generates,
  restrains
} = await import("../src/lib/nayin/relations.ts");
const { BaziEngine, createEmptyProfile } = await import("../src/lib/bazi/engine.ts");
const { getNayin, NAYIN_TABLE: BAZI_NAYIN_TABLE } = await import("../src/lib/bazi/core.ts");
const { lunarToSolar } = await import("../src/lib/bazi/lunar.ts");

const failures = [];
let passed = 0;
const baziEngine = new BaziEngine();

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
    year: 1990,
    month: 5,
    day: 12,
    leapMonth: false,
    shichen: "wu",
    hourUnknown: false,
    location: null,
    ...partial
  };
}

function chartOf(partial) {
  const result = calculateNayin(input(partial));
  assert.equal(result.ok, true, result.ok ? "" : result.message);
  return result;
}

function baziOf(partial) {
  return baziEngine.assembleChart({
    ...createEmptyProfile(),
    gender: "male",
    calendar: "solar",
    year: 1990,
    month: 5,
    day: 12,
    leapMonth: false,
    shichen: "wu",
    hourUnknown: false,
    ...partial
  });
}

const EXPECTED_TABLE = {
  甲子: ["海中金", "金"], 乙丑: ["海中金", "金"],
  丙寅: ["炉中火", "火"], 丁卯: ["炉中火", "火"],
  戊辰: ["大林木", "木"], 己巳: ["大林木", "木"],
  庚午: ["路旁土", "土"], 辛未: ["路旁土", "土"],
  壬申: ["剑锋金", "金"], 癸酉: ["剑锋金", "金"],
  甲戌: ["山头火", "火"], 乙亥: ["山头火", "火"],
  丙子: ["涧下水", "水"], 丁丑: ["涧下水", "水"],
  戊寅: ["城头土", "土"], 己卯: ["城头土", "土"],
  庚辰: ["白蜡金", "金"], 辛巳: ["白蜡金", "金"],
  壬午: ["杨柳木", "木"], 癸未: ["杨柳木", "木"],
  甲申: ["泉中水", "水"], 乙酉: ["泉中水", "水"],
  丙戌: ["屋上土", "土"], 丁亥: ["屋上土", "土"],
  戊子: ["霹雳火", "火"], 己丑: ["霹雳火", "火"],
  庚寅: ["松柏木", "木"], 辛卯: ["松柏木", "木"],
  壬辰: ["长流水", "水"], 癸巳: ["长流水", "水"],
  甲午: ["砂中金", "金"], 乙未: ["砂中金", "金"],
  丙申: ["山下火", "火"], 丁酉: ["山下火", "火"],
  戊戌: ["平地木", "木"], 己亥: ["平地木", "木"],
  庚子: ["壁上土", "土"], 辛丑: ["壁上土", "土"],
  壬寅: ["金箔金", "金"], 癸卯: ["金箔金", "金"],
  甲辰: ["覆灯火", "火"], 乙巳: ["覆灯火", "火"],
  丙午: ["天河水", "水"], 丁未: ["天河水", "水"],
  戊申: ["大驿土", "土"], 己酉: ["大驿土", "土"],
  庚戌: ["钗钏金", "金"], 辛亥: ["钗钏金", "金"],
  壬子: ["桑柘木", "木"], 癸丑: ["桑柘木", "木"],
  甲寅: ["大溪水", "水"], 乙卯: ["大溪水", "水"],
  丙辰: ["沙中土", "土"], 丁巳: ["沙中土", "土"],
  戊午: ["天上火", "火"], 己未: ["天上火", "火"],
  庚申: ["石榴木", "木"], 辛酉: ["石榴木", "木"],
  壬戌: ["大海水", "水"], 癸亥: ["大海水", "水"]
};

const GANZHI = Object.keys(EXPECTED_TABLE);

check("六十甲子 60 组纳音名称与五行全部准确", () => {
  assert.equal(NAYIN_TABLE.length, 60);
  assert.equal(GANZHI.length, 60);
  NAYIN_TABLE.forEach((item, index) => {
    const expected = EXPECTED_TABLE[item.ganzhi];
    assert.ok(expected, `缺少预期 ${item.ganzhi}`);
    assert.equal(item.index, index);
    assert.equal(item.ganzhi, GANZHI[index]);
    assert.equal(item.nayinName, expected[0], item.ganzhi);
    assert.equal(item.nayinElement, expected[1], item.ganzhi);
    assert.equal(item.nayinName, BAZI_NAYIN_TABLE[item.ganzhi]);
    assert.equal(getNayin(item.stem, item.branch), item.nayinName);
    const lookup = nayinOf(item.stem, item.branch);
    assert.equal(lookup?.nayinName, expected[0]);
    assert.equal(lookup?.nayinElement, expected[1]);
  });
  assert.equal(NAYIN_NAMES_30.length, 30);
  assert.equal(new Set(NAYIN_TABLE.map((item) => item.nayinName)).size, 30);
});

check("三十种纳音象意规则库完整覆盖六十甲子", () => {
  assert.equal(NAYIN_IMAGERY_RULES.length, 30);
  const names = new Set(NAYIN_IMAGERY_RULES.map((item) => item.name));
  NAYIN_NAMES_30.forEach((name) => {
    assert.equal(names.has(name), true, `缺少象意 ${name}`);
  });
  NAYIN_TABLE.forEach((entry) => {
    const rule = imageryOf(entry.nayinName);
    assert.ok(rule, entry.nayinName);
    assert.equal(rule.element, entry.nayinElement);
    ["name", "element", "traditionalImagery", "imagerySource", "plainExplanation"].forEach((key) => {
      assert.equal(typeof rule[key], "string");
      assert.ok(rule[key].trim().length > 0, `${entry.nayinName} ${key} 为空`);
    });
    assert.match(rule.imagerySource, /三命通会/);
    assert.equal(/注定|必然发财|一定富贵/.test(rule.plainExplanation + rule.traditionalImagery), false);
  });
});

const CONSISTENCY_CASES = [
  { name: "公历 1990-05-12 午时", partial: { year: 1990, month: 5, day: 12, shichen: "wu" } },
  { name: "立春前 2024-02-04 巳时", partial: { year: 2024, month: 2, day: 4, shichen: "si" } },
  { name: "立春后 2024-02-04 酉时", partial: { year: 2024, month: 2, day: 4, shichen: "you" } },
  { name: "公历 1984-02-02 子时", partial: { year: 1984, month: 2, day: 2, shichen: "zi" } },
  {
    name: "农历 2023 闰二月初一 巳时",
    partial: { calendar: "lunar", year: 2023, month: 2, day: 1, leapMonth: true, shichen: "si" }
  },
  {
    name: "农历 2023 二月初一 巳时",
    partial: { calendar: "lunar", year: 2023, month: 2, day: 1, leapMonth: false, shichen: "si" }
  },
  { name: "女命 1992-08-08 午时", partial: { gender: "female", year: 1992, month: 8, day: 8, shichen: "wu" } },
  { name: "公历 2000-01-01 亥时", partial: { year: 2000, month: 1, day: 1, shichen: "hai" } }
];

check("与现有八字引擎四柱输出一致", () => {
  CONSISTENCY_CASES.forEach((item) => {
    const nayin = chartOf(item.partial);
    const bazi = baziOf(item.partial);
    assert.equal(nayin.yearPillar.ganzhi, `${bazi.pillars.year.stem}${bazi.pillars.year.branch}`, item.name);
    assert.equal(nayin.monthPillar.ganzhi, `${bazi.pillars.month.stem}${bazi.pillars.month.branch}`, item.name);
    assert.equal(nayin.dayPillar.ganzhi, `${bazi.pillars.day.stem}${bazi.pillars.day.branch}`, item.name);
    assert.equal(nayin.hourPillar?.ganzhi, `${bazi.pillars.hour.stem}${bazi.pillars.hour.branch}`, item.name);
    assert.equal(nayin.yearPillar.nayinName, bazi.pillars.year.nayin, item.name);
    assert.equal(nayin.monthPillar.nayinName, bazi.pillars.month.nayin, item.name);
    assert.equal(nayin.dayPillar.nayinName, bazi.pillars.day.nayin, item.name);
    assert.equal(nayin.hourPillar?.nayinName, bazi.pillars.hour.nayin, item.name);
    assert.equal(nayin.solarText, bazi.solarText, item.name);
    assert.equal(nayin.lunarText, bazi.lunarText, item.name);
  });
  const leapSolar = lunarToSolar(2023, 2, 1, true);
  assert.deepEqual(leapSolar, { year: 2023, month: 3, day: 22 });
});

check("出生时辰不详不生成伪造时柱纳音", () => {
  const chart = chartOf({ hourUnknown: true, shichen: "" });
  const bazi = baziOf({ hourUnknown: true, shichen: "" });
  assert.equal(chart.hourUnknown, true);
  assert.equal(chart.hourPillar, null);
  assert.equal(chart.hourNayin, null);
  assert.equal(bazi.pillars.hour, null);
  assert.equal(chart.pillars.length, 3);
  assert.equal(chart.pairRelations.length, 3);
  assert.equal(chart.dayLinks.length, 2);
  assert.equal(chart.pairRelations.some((item) => item.leftKey === "hour" || item.rightKey === "hour"), false);
  assert.match(chart.hourUnknownNotice, /时辰不详/);
  const report = buildNayinReport(chart);
  assert.equal(report.hourUnknown, true);
  assert.match(report.plainText, /时柱干支和时柱纳音都没有排出|时柱 未提供|时辰不详/);
  assert.equal(report.plainText.includes("时柱丙午"), false);
  assert.equal(reportHasBannedPhrase(report), false);
});

check("四柱纳音五行生克比和全覆盖", () => {
  const elements = ["金", "木", "水", "火", "土"];
  const seen = new Set();
  elements.forEach((left) => {
    elements.forEach((right) => {
      const kind = relationKind(left, right);
      seen.add(kind);
      if (left === right) assert.equal(kind, "比和");
      else if (generates(left, right) || generates(right, left)) assert.equal(kind, "相生");
      else if (restrains(left, right) || restrains(right, left)) assert.equal(kind, "相克");
      const direction = relationDirection("左", left, "右", right);
      assert.ok(direction.includes(kind === "比和" ? "比和" : kind === "相生" ? "生" : "克"));
    });
  });
  assert.deepEqual([...seen].sort(), ["比和", "相克", "相生"]);
  assert.equal(generates("金", "水"), true);
  assert.equal(generates("水", "木"), true);
  assert.equal(generates("木", "火"), true);
  assert.equal(generates("火", "土"), true);
  assert.equal(generates("土", "金"), true);
  assert.equal(restrains("金", "木"), true);
  assert.equal(restrains("木", "土"), true);
  assert.equal(restrains("土", "水"), true);
  assert.equal(restrains("水", "火"), true);
  assert.equal(restrains("火", "金"), true);

  const sample = chartOf({});
  assert.equal(sample.pairRelations.length, 6);
  assert.deepEqual(sample.pairRelations.map((item) => item.id), ["year-month", "year-day", "year-hour", "month-day", "month-hour", "day-hour"]);
  sample.pairRelations.forEach((item) => {
    assert.equal(["相生", "相克", "比和"].includes(item.kind), true);
    assert.equal(item.kind, relationKind(item.leftElement, item.rightElement));
  });
  const rebuilt = analyzePairRelations(sample.pillars);
  assert.equal(rebuilt.length, 6);
});

check("报告六节结构、禁词与不混同八字旺衰", () => {
  const chart = chartOf({});
  const report = buildNayinReport(chart);
  assert.equal(report.sections.length, 6);
  assert.deepEqual(report.sections.map((item) => item.id), ["01", "02", "03", "04", "05", "06"]);
  assert.equal(report.sections[0].title, "四柱纳音总览");
  assert.equal(report.sections[1].title, "纳音五行分布");
  assert.equal(report.sections[2].title, "核心纳音解析");
  assert.equal(report.sections[3].title, "四柱关系");
  assert.equal(report.sections[4].title, "传统象意解读");
  assert.equal(report.sections[5].title, "综合总结");
  assert.equal(reportHasBannedPhrase(report), false);
  NAYIN_BANNED_PHRASES.forEach((phrase) => {
    assert.equal(report.plainText.includes(phrase), false, phrase);
  });
  assert.equal(report.plainText.includes(NAYIN_BOUNDARY_NOTE), true);
  assert.match(report.plainText, /不等同于完整八字旺衰判断/);
  assert.equal(/%|百分之|力量值\d/.test(report.plainText), false);
  assert.match(report.sections[0].paragraphs.join(""), /普通干支五行/);
  assert.match(report.sections[2].paragraphs.join(""), /年柱/);
  assert.match(report.sections[2].paragraphs.join(""), /月柱/);
});

const CASES = [
  {
    name: "案例1 公历1990-05-12 午时 男",
    input: { calendar: "solar", year: 1990, month: 5, day: 12, shichen: "wu", gender: "male" },
    expected: {
      yearGanzhi: "庚午",
      monthGanzhi: "辛巳",
      dayGanzhi: "丁丑",
      hourGanzhi: "丙午",
      yearNayin: "路旁土",
      monthNayin: "白蜡金",
      dayNayin: "涧下水",
      hourNayin: "天河水",
      yearElement: "土",
      monthElement: "金",
      dayElement: "水",
      hourElement: "水",
      yearMonth: "土生金",
      dayHour: "比和"
    }
  },
  {
    name: "案例2 公历2024-02-04 酉时 立春后换年换月",
    input: { calendar: "solar", year: 2024, month: 2, day: 4, shichen: "you", gender: "male" },
    expected: {
      yearGanzhi: "甲辰",
      monthGanzhi: "丙寅",
      dayGanzhi: "戊戌",
      hourGanzhi: "辛酉",
      yearNayin: "覆灯火",
      monthNayin: "炉中火",
      dayNayin: "平地木",
      hourNayin: "石榴木",
      yearElement: "火",
      monthElement: "火",
      dayElement: "木",
      hourElement: "木",
      yearMonth: "比和",
      dayHour: "比和"
    }
  },
  {
    name: "案例3 农历2023闰二月初一 巳时",
    input: { calendar: "lunar", year: 2023, month: 2, day: 1, leapMonth: true, shichen: "si", gender: "female" },
    expected: {
      yearGanzhi: "癸卯",
      monthGanzhi: "乙卯",
      dayGanzhi: "己卯",
      hourGanzhi: "己巳",
      yearNayin: "金箔金",
      monthNayin: "大溪水",
      dayNayin: "城头土",
      hourNayin: "大林木",
      yearElement: "金",
      monthElement: "水",
      dayElement: "土",
      hourElement: "木",
      yearMonth: "金生水",
      dayHour: "木克土"
    }
  }
];

check("三组实测案例逐项对照", () => {
  CASES.forEach((item) => {
    const chart = chartOf(item.input);
    const report = buildNayinReport(chart);
    const yearMonth = chart.pairRelations.find((rel) => rel.id === "year-month");
    const dayHour = chart.pairRelations.find((rel) => rel.id === "day-hour");
    const actual = {
      yearGanzhi: chart.yearPillar.ganzhi,
      monthGanzhi: chart.monthPillar.ganzhi,
      dayGanzhi: chart.dayPillar.ganzhi,
      hourGanzhi: chart.hourPillar.ganzhi,
      yearNayin: chart.yearPillar.nayinName,
      monthNayin: chart.monthPillar.nayinName,
      dayNayin: chart.dayPillar.nayinName,
      hourNayin: chart.hourPillar.nayinName,
      yearElement: chart.yearPillar.nayinElement,
      monthElement: chart.monthPillar.nayinElement,
      dayElement: chart.dayPillar.nayinElement,
      hourElement: chart.hourPillar.nayinElement,
      yearMonth: yearMonth.kind === "比和" ? "比和" : yearMonth.direction.replace("年柱", "").replace("月柱", ""),
      dayHour: dayHour.kind === "比和" ? "比和" : dayHour.direction.replace("日柱", "").replace("时柱", "")
    };
    console.log(`\n对照 ${item.name}`);
    Object.keys(item.expected).forEach((key) => {
      const same = actual[key] === item.expected[key];
      console.log(`  ${key}: 预期 ${item.expected[key]} | 实际 ${actual[key]} | ${same ? "一致" : "不一致"}`);
      assert.equal(actual[key], item.expected[key], `${item.name} ${key}`);
    });
    assert.equal(chart.hourUnknown, false);
    assert.equal(report.sections.length, 6);
    assert.equal(reportHasBannedPhrase(report), false);
    assert.equal(chart.yearPillar.ordinaryWuXingNote.includes("普通干支五行"), true);
    console.log("  报告六节: 完整");
    console.log("  禁词过滤: 通过");
  });
});

if (failures.length) {
  console.error(`\n${failures.length} 项测试失败，通过 ${passed} 项`);
  process.exit(1);
}

console.log(`\n全部纳音引擎测试通过，共 ${passed} 项`);
