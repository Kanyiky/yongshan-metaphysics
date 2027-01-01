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

const { calculateZiwei, ZIWEI_HOUR_UNKNOWN_NOTICE } = await import("../src/lib/ziwei/calculator.ts");
const { buildZiweiReport, reportHasBannedPhrase, ZIWEI_BANNED_PHRASES } = await import("../src/lib/ziwei/report.ts");
const { ZIWEI_LOOKUP_BRANCHES, assertZiweiTableComplete, ziweiIndexByAlgorithm, ziweiIndexByTable } = await import("../src/lib/ziwei/data/ziwei-table.ts");
const { BRANCHES, PALACE_NAMES, mingIndexOf, shenIndexOf, palaceStemOf, palaceBranchOf } = await import("../src/lib/ziwei/data/palaces.ts");
const { MAJOR_STARS, LUCKY_STARS, SHA_STARS } = await import("../src/lib/ziwei/data/stars.ts");
const { SIHUA_TABLE } = await import("../src/lib/ziwei/data/sihua.ts");
const { nayinOf } = await import("../src/lib/nayin/data/nayin-table.ts");
const { liunianFingerprint } = await import("../src/lib/ziwei/liunian.ts");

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
    year: 1990,
    month: 5,
    day: 12,
    leapMonth: false,
    shichen: "wu",
    hourUnknown: false,
    location: null,
    currentYear: 2027,
    ...partial
  };
}

function chartOf(partial) {
  const result = calculateZiwei(input(partial));
  assert.equal(result.ok, true, result.ok ? "" : result.message);
  assert.equal(result.hourUnknown, false);
  return result;
}

check("命宫身宫公式与十二时辰", () => {
  assert.equal(mingIndexOf(1, 0), 2);
  assert.equal(shenIndexOf(1, 0), 2);
  assert.equal(mingIndexOf(1, 1), 1);
  assert.equal(shenIndexOf(1, 1), 3);
  assert.equal(mingIndexOf(2, 2), 1);
  assert.equal(shenIndexOf(2, 2), 5);
  const chart = chartOf({ calendar: "lunar", year: 1984, month: 1, day: 1, shichen: "zi" });
  console.log(`  正月子时 命宫预期寅/实际${chart.mingPalace.branch} 身宫预期寅/实际${chart.shenPalace.branch}`);
  assert.equal(chart.mingIndex, 2);
  assert.equal(chart.shenIndex, 2);
});

check("十二宫逆布顺序", () => {
  const chart = chartOf({ calendar: "lunar", year: 1984, month: 1, day: 1, shichen: "zi" });
  PALACE_NAMES.forEach((name, order) => {
    const expectedBranch = palaceBranchOf(chart.mingIndex, order);
    const palace = chart.palaces[order];
    console.log(`  ${name}: 预期${BRANCHES[expectedBranch]} / 实际${palace.branch} ${palace.name}`);
    assert.equal(palace.name, name);
    assert.equal(palace.branchIndex, expectedBranch);
  });
  assert.equal(chart.palaces[1].branch, "丑");
  assert.equal(chart.palaces[11].branch, "卯");
});

check("五虎遁宫干", () => {
  assert.equal(palaceStemOf("甲", 2), "丙");
  assert.equal(palaceStemOf("庚", 11), "丁");
  const chart = chartOf({ calendar: "lunar", year: 1984, month: 1, day: 1, shichen: "zi" });
  console.log(`  甲年寅宫预期丙寅 / 实际${chart.palacesByBranch[2].ganzhi}`);
  console.log(`  甲年亥宫预期乙亥 / 实际${chart.palacesByBranch[11].ganzhi}`);
  assert.equal(chart.palacesByBranch[2].ganzhi, "丙寅");
  assert.equal(chart.palacesByBranch[0].ganzhi, "丙子");
  assert.equal(chart.palacesByBranch[11].ganzhi, "乙亥");
});

check("命宫纳音五行局不按出生年", () => {
  const chart = chartOf({ calendar: "lunar", year: 1984, month: 1, day: 1, shichen: "zi" });
  const mingNayin = nayinOf(chart.mingPalace.stem, chart.mingPalace.branch);
  const yearNayin = nayinOf(chart.yearStem, chart.yearBranch);
  console.log(`  生年${chart.yearGanzhi}纳音${yearNayin.nayinName}；命宫${chart.mingPalace.ganzhi}纳音${mingNayin.nayinName}；局${chart.juName}`);
  assert.equal(chart.mingNayinName, "炉中火");
  assert.equal(chart.juName, "火六局");
  assert.equal(yearNayin.nayinName, "海中金");
  assert.notEqual(chart.juElement, yearNayin.nayinElement);
});

check("5局×30日安紫微星全量校验", () => {
  const mismatches = assertZiweiTableComplete();
  assert.equal(mismatches.length, 0, mismatches.join("; "));
  let count = 0;
  [2, 3, 4, 5, 6].forEach((ju) => {
    for (let day = 1; day <= 30; day += 1) {
      const table = ziweiIndexByTable(ju, day);
      const algo = ziweiIndexByAlgorithm(ju, day);
      const branch = ZIWEI_LOOKUP_BRANCHES[ju][day - 1];
      console.log(`  ${ju}局${String(day).padStart(2, "0")}日 表${branch} 算法${BRANCHES[algo]} ${table === algo ? "一致" : "不一致"}`);
      assert.equal(table, algo);
      assert.equal(BRANCHES[table], branch);
      count += 1;
    }
  });
  assert.equal(count, 150);
  assert.equal(ZIWEI_LOOKUP_BRANCHES[6][0], "酉");
  assert.equal(ZIWEI_LOOKUP_BRANCHES[2][0], "丑");
});

check("十四主星不重不漏与空宫", () => {
  const chart = chartOf({ calendar: "lunar", year: 1984, month: 1, day: 1, shichen: "zi" });
  const majors = chart.stars.filter((item) => item.kind === "major");
  const names = majors.map((item) => item.name);
  console.log(`  主星 ${names.join("、")} 共${names.length}颗`);
  assert.equal(majors.length, 14);
  assert.equal(new Set(names).size, 14);
  MAJOR_STARS.forEach((name) => assert.equal(names.includes(name), true, name));
  const empty = chart.palaces.filter((item) => item.borrowed);
  console.log(`  空宫 ${empty.map((item) => `${item.name}借${item.borrowedFrom}`).join("、")}`);
  assert.ok(empty.length >= 1);
  empty.forEach((palace) => {
    assert.equal(palace.majorStars.length, 0);
    assert.ok(palace.borrowedFrom);
  });
  assert.equal(chart.stars.find((item) => item.name === "紫微").branchIndex, 9);
  assert.equal(chart.tianfuIndex, 7);
});

check("六吉六煞安星", () => {
  const chart = chartOf({ calendar: "lunar", year: 1984, month: 1, day: 1, shichen: "zi" });
  const byName = Object.fromEntries(chart.stars.map((item) => [item.name, item.branchIndex]));
  const expected = {
    左辅: 4,
    右弼: 10,
    文昌: 10,
    文曲: 4,
    天魁: 1,
    天钺: 7,
    擎羊: 3,
    陀罗: 1,
    火星: 2,
    铃星: 10,
    地空: 11,
    地劫: 11,
    禄存: 2
  };
  Object.entries(expected).forEach(([name, index]) => {
    console.log(`  ${name}: 预期${BRANCHES[index]} / 实际${BRANCHES[byName[name]]}`);
    assert.equal(byName[name], index, name);
  });
  LUCKY_STARS.forEach((name) => assert.equal(chart.stars.some((item) => item.name === name), true));
  SHA_STARS.forEach((name) => assert.equal(chart.stars.some((item) => item.name === name), true));
});

check("生年四化全书中州表", () => {
  assert.equal(SIHUA_TABLE.庚.科, "太阴");
  assert.equal(SIHUA_TABLE.壬.科, "左辅");
  const chart = chartOf({ calendar: "lunar", year: 1984, month: 1, day: 1, shichen: "zi" });
  console.log(`  甲年四化 ${chart.natalSihua.items.map((item) => item.star + item.kind + "@" + item.palaceName).join(" ")}`);
  assert.equal(chart.natalSihua.lu.star, "廉贞");
  assert.equal(chart.natalSihua.quan.star, "破军");
  assert.equal(chart.natalSihua.ke.star, "武曲");
  assert.equal(chart.natalSihua.ji.star, "太阳");
  const geng = chartOf({ calendar: "solar", year: 1990, month: 5, day: 12, shichen: "wu" });
  assert.equal(geng.yearStem, "庚");
  assert.equal(geng.natalSihua.ke.star, "太阴");
});

check("大限顺逆与精确年龄区间", () => {
  const yangMale = chartOf({ calendar: "lunar", year: 1984, month: 1, day: 1, shichen: "zi", gender: "male" });
  const yinFemale = chartOf({ calendar: "lunar", year: 2023, month: 2, day: 1, leapMonth: true, shichen: "si", gender: "female" });
  const yinMale = chartOf({ calendar: "lunar", year: 1985, month: 3, day: 8, shichen: "mao", gender: "male" });
  const yangFemale = chartOf({ calendar: "solar", year: 1990, month: 5, day: 12, shichen: "wu", gender: "female" });
  console.log(`  阳男 ${yangMale.yearGanzhi} ${yangMale.daxianDirection} ${yangMale.daxian[0].startAge}-${yangMale.daxian[0].endAge} ${yangMale.daxian[1].palaceName}`);
  console.log(`  阴女 ${yinFemale.yearGanzhi} ${yinFemale.daxianDirection} ${yinFemale.daxian[0].startAge}-${yinFemale.daxian[0].endAge}`);
  console.log(`  阴男 ${yinMale.yearGanzhi} ${yinMale.daxianDirection} 次限${yinMale.daxian[1].palaceName}`);
  console.log(`  阳女 ${yangFemale.yearGanzhi} ${yangFemale.daxianDirection} 次限${yangFemale.daxian[1].palaceName}`);
  assert.equal(yangMale.daxianDirection, "顺行");
  assert.equal(yangMale.daxian[0].startAge, 6);
  assert.equal(yangMale.daxian[0].endAge, 15);
  assert.equal(yangMale.daxian[1].palaceName, "父母");
  assert.equal(yinFemale.daxianDirection, "顺行");
  assert.equal(yinFemale.juNumber, 2);
  assert.equal(yinFemale.daxian[0].startAge, 2);
  assert.equal(yinFemale.daxian[0].endAge, 11);
  assert.equal(yinMale.yearYinYang, "阴");
  assert.equal(yinMale.daxianDirection, "逆行");
  assert.equal(yinMale.daxian[1].palaceName, "兄弟");
  assert.equal(yangFemale.yearYinYang, "阳");
  assert.equal(yangFemale.daxianDirection, "逆行");
  assert.equal(yangFemale.daxian.length, 12);
  yangMale.daxian.forEach((period, index) => {
    assert.equal(period.startAge, 6 + index * 10);
    assert.equal(period.endAge, period.startAge + 9);
  });
});

check("流年五年独立计算", () => {
  const chart = chartOf({ calendar: "lunar", year: 1984, month: 1, day: 1, shichen: "zi" });
  assert.equal(chart.liunian.length, 5);
  const prints = chart.liunian.map((item) => liunianFingerprint(item));
  chart.liunian.forEach((item, index) => {
    console.log(`  ${item.year} ${item.yearGanzhi} 流年命宫本命${item.mingNatalPalace} 四化${item.sihua.lu.star}禄 ${item.sihua.ji.star}忌`);
    assert.equal(item.year, 2027 + index);
    assert.equal(item.palaces.length, 12);
    if (index > 0) {
      assert.notEqual(item.mingNatalPalace + item.sihua.lu.star + item.summary, chart.liunian[index - 1].mingNatalPalace + chart.liunian[index - 1].sihua.lu.star + chart.liunian[index - 1].summary);
      assert.notEqual(prints[index], prints[index - 1]);
    }
  });
  assert.equal(new Set(chart.liunian.map((item) => item.mingNatalPalace)).size > 1, true);
  assert.equal(new Set(chart.liunian.map((item) => item.sihua.stem)).size, 5);
});

check("闰月按当月本月份计", () => {
  const leap = chartOf({ calendar: "lunar", year: 2023, month: 2, day: 1, leapMonth: true, shichen: "si", gender: "female" });
  const normal = chartOf({ calendar: "lunar", year: 2023, month: 2, day: 1, leapMonth: false, shichen: "si", gender: "female" });
  console.log(`  闰二月命宫${leap.mingPalace.branch} 二月命宫${normal.mingPalace.branch} 说明:${leap.leapMonthNote}`);
  assert.equal(leap.lunar.leapMonth, true);
  assert.equal(leap.mingIndex, normal.mingIndex);
  assert.equal(leap.mingPalace.branch, "戌");
  assert.match(leap.leapMonthNote, /闰月按当月本月份计/);
});

check("不同出生时辰改变命宫", () => {
  const zi = chartOf({ calendar: "lunar", year: 1984, month: 1, day: 1, shichen: "zi" });
  const chou = chartOf({ calendar: "lunar", year: 1984, month: 1, day: 1, shichen: "chou" });
  const yin = chartOf({ calendar: "lunar", year: 1984, month: 1, day: 1, shichen: "yin" });
  console.log(`  子时命${zi.mingPalace.branch} 丑时命${chou.mingPalace.branch} 寅时命${yin.mingPalace.branch}`);
  assert.equal(zi.mingPalace.branch, "寅");
  assert.equal(chou.mingPalace.branch, "丑");
  assert.equal(yin.mingPalace.branch, "子");
  assert.notEqual(zi.stars.find((item) => item.name === "文昌").branchIndex, chou.stars.find((item) => item.name === "文昌").branchIndex);
});

check("出生时辰不详不伪造命盘", () => {
  const result = calculateZiwei(input({ hourUnknown: true, shichen: "" }));
  assert.equal(result.ok, true);
  assert.equal(result.hourUnknown, true);
  assert.equal(result.hourUnknownNotice, ZIWEI_HOUR_UNKNOWN_NOTICE);
  assert.equal("palaces" in result, false);
  assert.equal("mingPalace" in result, false);
  assert.equal("stars" in result, false);
  console.log(`  提示：${result.hourUnknownNotice}`);
});

const CASES = [
  {
    name: "案例1 农历1984正月初一子时男 全书火六局例",
    input: { calendar: "lunar", year: 1984, month: 1, day: 1, shichen: "zi", gender: "male" },
    expected: {
      yearGanzhi: "甲子",
      mingGanzhi: "丙寅",
      shenGanzhi: "丙寅",
      juName: "火六局",
      mingNayin: "炉中火",
      ziweiBranch: "酉",
      tianfuBranch: "未",
      mingZhu: "禄存",
      shenZhu: "火星",
      daxianDirection: "顺行",
      firstDaxian: "6-15",
      sihua: "廉贞禄、破军权、武曲科、太阳忌"
    }
  },
  {
    name: "案例2 公历1990-05-12午时男",
    input: { calendar: "solar", year: 1990, month: 5, day: 12, shichen: "wu", gender: "male" },
    expected: {
      yearGanzhi: "庚午",
      mingGanzhi: "丁亥",
      shenGanzhi: "丁亥",
      juName: "土五局",
      mingNayin: "屋上土",
      ziweiBranch: "未",
      tianfuBranch: "酉",
      mingZhu: "巨门",
      shenZhu: "火星",
      daxianDirection: "顺行",
      firstDaxian: "5-14",
      sihua: "太阳禄、武曲权、太阴科、天同忌"
    }
  },
  {
    name: "案例3 农历2023闰二月初一巳时女",
    input: { calendar: "lunar", year: 2023, month: 2, day: 1, leapMonth: true, shichen: "si", gender: "female" },
    expected: {
      yearGanzhi: "癸卯",
      mingGanzhi: "壬戌",
      shenGanzhi: "庚申",
      juName: "水二局",
      mingNayin: "大海水",
      ziweiBranch: "丑",
      tianfuBranch: "卯",
      mingZhu: "禄存",
      shenZhu: "天同",
      daxianDirection: "顺行",
      firstDaxian: "2-11",
      sihua: "破军禄、巨门权、太阴科、贪狼忌"
    }
  }
];

check("三组已知标准排盘案例逐项对照", () => {
  CASES.forEach((item) => {
    const chart = chartOf(item.input);
    const report = buildZiweiReport(chart);
    const actual = {
      yearGanzhi: chart.yearGanzhi,
      mingGanzhi: chart.mingPalace.ganzhi,
      shenGanzhi: chart.shenPalace.ganzhi,
      juName: chart.juName,
      mingNayin: chart.mingNayinName,
      ziweiBranch: BRANCHES[chart.ziweiIndex],
      tianfuBranch: BRANCHES[chart.tianfuIndex],
      mingZhu: chart.mingZhu,
      shenZhu: chart.shenZhu,
      daxianDirection: chart.daxianDirection,
      firstDaxian: `${chart.daxian[0].startAge}-${chart.daxian[0].endAge}`,
      sihua: `${chart.natalSihua.lu.star}禄、${chart.natalSihua.quan.star}权、${chart.natalSihua.ke.star}科、${chart.natalSihua.ji.star}忌`
    };
    console.log(`\n对照 ${item.name}`);
    Object.keys(item.expected).forEach((key) => {
      const same = actual[key] === item.expected[key];
      console.log(`  ${key}: 预期 ${item.expected[key]} | 实际 ${actual[key]} | ${same ? "一致" : "不一致"}`);
      assert.equal(actual[key], item.expected[key], `${item.name} ${key}`);
    });
    assert.equal(report.sections.length, 7);
    assert.deepEqual(report.sections.map((section) => section.id), ["01", "02", "03", "04", "05", "06", "07"]);
    assert.equal(reportHasBannedPhrase(report), false);
    ZIWEI_BANNED_PHRASES.forEach((phrase) => assert.equal(report.plainText.includes(phrase), false));
    const palaceLens = report.sections[2].paragraphs.map((text) => text.length);
    assert.equal(new Set(palaceLens).size > 1, true);
    console.log("  报告七章: 完整");
    console.log("  禁词过滤: 通过");
  });
});

if (failures.length) {
  console.error(`\n${failures.length} 项测试失败，通过 ${passed} 项`);
  process.exit(1);
}

console.log(`\n全部紫微引擎测试通过，共 ${passed} 项`);
