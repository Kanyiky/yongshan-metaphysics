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

const {
  BRANCHES,
  STEMS,
  STEM_LODGING,
  ZHONGQI_TO_YUEJIANG,
  GUIREN_TABLE,
  TIAN_JIANG_ORDER,
  dayNightOfHour
} = await import("../src/lib/daliuren/data/constants.ts");
const { DALIUREN_CONVENTIONS } = await import("../src/lib/daliuren/data/conventions.ts");
const {
  resolveDaliurenCalendar,
  resolveYueJiang,
  listZhongqiAround,
  zonedCivilToUtcMs
} = await import("../src/lib/daliuren/calendar.ts");
const { buildTianDiPan, assertTianDiPanCycle } = await import("../src/lib/daliuren/tiandipan.ts");
const { buildSiKe } = await import("../src/lib/daliuren/sike.ts");
const { buildTianJiang } = await import("../src/lib/daliuren/tianjiang.ts");
const { castDaliuren, castManualKe } = await import("../src/lib/daliuren/engine.ts");
const {
  buildDaliurenReport,
  reportHasBannedPhrase,
  DALIUREN_BANNED_PHRASES
} = await import("../src/lib/daliuren/report.ts");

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

console.log("======== 大六壬引擎验收 ========");
console.log("口径：", DALIUREN_CONVENTIONS[0]);

check("配置写明六壬大全与御定六壬直指口径", () => {
  assert.ok(DALIUREN_CONVENTIONS.some((item) => item.includes("六壬大全") && item.includes("御定六壬直指")));
  assert.ok(DALIUREN_CONVENTIONS.some((item) => item.includes("雨水亥将") && item.includes("大寒子将")));
  assert.ok(DALIUREN_CONVENTIONS.some((item) => item.includes("卯酉")));
});

check("十天干寄宫 10/10", () => {
  const expected = {
    甲: "寅",
    乙: "辰",
    丙: "巳",
    丁: "未",
    戊: "巳",
    己: "未",
    庚: "申",
    辛: "戌",
    壬: "亥",
    癸: "丑"
  };
  for (const stem of STEMS) {
    console.log(`  寄宫 ${stem} → ${STEM_LODGING[stem]}`);
    assert.equal(STEM_LODGING[stem], expected[stem]);
  }
});

check("12月将 × 12占时 = 144 天地盘全量校验", () => {
  let count = 0;
  for (const yueJiang of BRANCHES) {
    for (const occupyHour of BRANCHES) {
      const pan = buildTianDiPan(yueJiang, occupyHour);
      assertTianDiPanCycle(pan);
      assert.equal(pan.earthToHeaven[occupyHour], yueJiang);
      if (yueJiang === occupyHour) assert.equal(pan.fuYin, true);
      else assert.equal(pan.fuYin, false);
      count += 1;
    }
  }
  assert.equal(count, 144);
  console.log("  144/144 天地盘组合通过，双向映射与固定旋转一致");
});

check("十二中气交节前后月将切换", () => {
  const list = listZhongqiAround(2026);
  for (const name of Object.keys(ZHONGQI_TO_YUEJIANG)) {
    const moment = list.find((item) => item.name === name && item.year === 2026) || list.find((item) => item.name === name);
    assert.ok(moment, `缺少中气 ${name}`);
    const before = resolveYueJiang(moment.utcMs - 60_000, moment.year);
    const after = resolveYueJiang(moment.utcMs, moment.year);
    console.log(`  ${name} ${moment.shanghaiText} 前将${before.branch}${before.name} 后将${after.branch}${after.name}`);
    assert.equal(after.branch, ZHONGQI_TO_YUEJIANG[name]);
    assert.equal(after.zhongqi, name);
    assert.notEqual(before.branch, after.branch);
  }
});

check("四课排布：甲子日亥将卯时", () => {
  const pan = buildTianDiPan("亥", "卯");
  const sike = buildSiKe(pan, "甲", "子");
  console.log("  四课", sike.items.map((item) => `${item.upper}/${item.lower}`).join(" "));
  assert.equal(sike.lodging, "寅");
  assert.equal(sike.ganShang, "戌");
  assert.equal(sike.ganYin, "午");
  assert.equal(sike.zhiShang, "申");
  assert.equal(sike.zhiYin, "辰");
  assert.equal(sike.items[0].lower, "甲");
  assert.equal(sike.items[0].relation, "下贼上");
});

const ZONGMEN_CASES = [
  {
    name: "1.贼克",
    dayStem: "甲",
    dayBranch: "子",
    yueJiang: "亥",
    occupyHour: "卯",
    zongMen: "贼克",
    chu: "戌",
    zhong: "午",
    mo: "寅"
  },
  {
    name: "2.比用",
    dayStem: "甲",
    dayBranch: "子",
    yueJiang: "亥",
    occupyHour: "子",
    zongMen: "比用",
    chu: "子",
    zhong: "亥",
    mo: "戌"
  },
  {
    name: "3.涉害",
    dayStem: "丁",
    dayBranch: "卯",
    yueJiang: "亥",
    occupyHour: "丑",
    zongMen: "涉害",
    chu: "亥",
    zhong: "酉",
    mo: "未"
  },
  {
    name: "4.遥克",
    dayStem: "丙",
    dayBranch: "戌",
    yueJiang: "申",
    occupyHour: "亥",
    zongMen: "遥克",
    chu: "亥",
    zhong: "申",
    mo: "巳"
  },
  {
    name: "5.昴星",
    dayStem: "戊",
    dayBranch: "寅",
    yueJiang: "申",
    occupyHour: "辰",
    zongMen: "昴星",
    chu: "丑",
    zhong: "午",
    mo: "酉"
  },
  {
    name: "6.别责",
    dayStem: "丙",
    dayBranch: "辰",
    yueJiang: "酉",
    occupyHour: "申",
    zongMen: "别责",
    chu: "亥",
    zhong: "午",
    mo: "午"
  },
  {
    name: "7.八专",
    dayStem: "甲",
    dayBranch: "寅",
    yueJiang: "子",
    occupyHour: "卯",
    zongMen: "八专",
    chu: "丑",
    zhong: "亥",
    mo: "亥"
  },
  {
    name: "8.伏吟",
    dayStem: "癸",
    dayBranch: "丑",
    yueJiang: "丑",
    occupyHour: "丑",
    zongMen: "伏吟",
    chu: "丑",
    zhong: "戌",
    mo: "未"
  },
  {
    name: "9.返吟",
    dayStem: "丁",
    dayBranch: "丑",
    yueJiang: "未",
    occupyHour: "丑",
    zongMen: "返吟",
    chu: "亥",
    zhong: "未",
    mo: "丑"
  }
];

for (const item of ZONGMEN_CASES) {
  check(`九宗门 ${item.name}`, () => {
    const result = castManualKe(item);
    const actual = `${result.sanchuan.zongMen} ${result.sanchuan.chu}${result.sanchuan.zhong}${result.sanchuan.mo}`;
    const expected = `${item.zongMen} ${item.chu}${item.zhong}${item.mo}`;
    console.log(`  预期 ${expected}`);
    console.log(`  实际 ${actual} 课体${result.sanchuan.keTi}`);
    console.log(`  四课 ${result.sike.items.map((ke) => `${ke.upper}/${ke.lower}`).join(" ")}`);
    console.log(`  理由 ${result.sanchuan.reason}`);
    assert.equal(result.sanchuan.zongMen, item.zongMen);
    assert.equal(result.sanchuan.chu, item.chu);
    assert.equal(result.sanchuan.zhong, item.zhong);
    assert.equal(result.sanchuan.mo, item.mo);
  });
}

check("昼夜贵人卯酉分界与十二天将顺逆不重不漏", () => {
  assert.equal(dayNightOfHour("卯"), "昼");
  assert.equal(dayNightOfHour("申"), "昼");
  assert.equal(dayNightOfHour("酉"), "夜");
  assert.equal(dayNightOfHour("寅"), "夜");
  assert.equal(GUIREN_TABLE.甲.day, "丑");
  assert.equal(GUIREN_TABLE.甲.night, "未");
  assert.equal(GUIREN_TABLE.辛.day, "午");
  assert.equal(GUIREN_TABLE.壬.day, "巳");

  for (const occupyHour of BRANCHES) {
    const pan = buildTianDiPan("亥", occupyHour);
    const chart = buildTianJiang(pan, "甲", occupyHour);
    const generals = chart.placements.map((item) => item.general);
    const heavens = chart.placements.map((item) => item.heaven);
    assert.equal(new Set(generals).size, 12);
    assert.equal(new Set(heavens).size, 12);
    assert.deepEqual(generals, TIAN_JIANG_ORDER);
    const expectedDir = ["亥", "子", "丑", "寅", "卯", "辰"].includes(chart.guiRenEarth) ? "顺" : "逆";
    assert.equal(chart.direction, expectedDir);
    console.log(`  甲日 ${occupyHour}时 ${chart.dayNight}贵${chart.guiRenBranch} 临${chart.guiRenEarth} ${chart.direction}布`);
  }
});

check("旬空、驿马、桃花、七节报告与禁词", () => {
  const chart = castDaliuren({
    year: 2026,
    month: 3,
    day: 20,
    hour: 10,
    minute: 0,
    timeZone: "Asia/Shanghai",
    customTime: true,
    topic: "career",
    question: "这次求职能否顺利通过面试",
    gender: "",
    natalYear: "",
    natalNote: ""
  });
  assert.equal(chart.ok, true);
  const report = buildDaliurenReport(chart);
  console.log(`  日柱 ${chart.calendar.pillars.day} 旬空 ${chart.calendar.xunKong.join("")} 驿马 ${chart.shensha.yiMa} 桃花 ${chart.shensha.taoHua}`);
  console.log(`  月将 ${chart.calendar.yueJiang.zhongqi}${chart.calendar.yueJiang.branch}将 三传 ${chart.sanchuan.chu}${chart.sanchuan.zhong}${chart.sanchuan.mo} ${chart.sanchuan.zongMen}`);
  assert.equal(chart.calendar.xunKong.length, 2);
  assert.ok(BRANCHES.includes(chart.shensha.yiMa));
  assert.ok(BRANCHES.includes(chart.shensha.taoHua));
  assert.equal(report.sections.length, 7);
  assert.deepEqual(
    report.sections.map((item) => item.title),
    ["起课信息", "天地盘", "四课", "三传", "课体分析", "事项判断", "综合结论"]
  );
  assert.equal(reportHasBannedPhrase(report), false);
  for (const phrase of DALIUREN_BANNED_PHRASES) {
    assert.equal(JSON.stringify(report).includes(phrase), false);
  }
  assert.ok(report.sections[0].paragraphs.join("").includes("卯酉"));
  assert.ok(report.sections[3].paragraphs.join("").includes("不把初传、中传、末传机械写成过去、现在、未来"));
});

check("历法层按中气取月将，不用农历月", () => {
  const beforeYushui = resolveDaliurenCalendar(
    { year: 2026, month: 2, day: 10, hour: 12, minute: 0 },
    "Asia/Shanghai"
  );
  const afterYushui = resolveDaliurenCalendar(
    { year: 2026, month: 2, day: 20, hour: 12, minute: 0 },
    "Asia/Shanghai"
  );
  console.log(`  2026-02-10 中气${beforeYushui.yueJiang.zhongqi} 月将${beforeYushui.yueJiang.branch}`);
  console.log(`  2026-02-20 中气${afterYushui.yueJiang.zhongqi} 月将${afterYushui.yueJiang.branch}`);
  assert.equal(beforeYushui.yueJiang.branch, "子");
  assert.equal(afterYushui.yueJiang.branch, "亥");
});

check("源码不含外部测算接口", () => {
  const files = walk("src/lib/daliuren").concat([
    "src/scripts/daliuren-app.ts",
    "src/pages/divination/daliuren/index.astro"
  ]);
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    assert.equal(/openai|anthropic|x\.ai|grok|claude|gemini|chatgpt/i.test(text), false, file);
  }
});

console.log(`\n通过 ${passed} 项，失败 ${failures.length} 项`);
if (failures.length) {
  process.exitCode = 1;
}
