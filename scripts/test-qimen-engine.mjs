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

const { JU_TABLE, assertJuTableComplete, juOf } = await import("../src/lib/qimen/data/ju-table.ts");
const {
  OUTER_RING,
  PALACES,
  GODS,
  SANQI_LIUYI,
  hostPalace,
  originalDoor,
  originalStar
} = await import("../src/lib/qimen/data/palaces.ts");
const { resolveQimenCalendar, resolveDun, listJieqiAround } = await import("../src/lib/qimen/calendar.ts");
const { findFuTou, resolveChaibu } = await import("../src/lib/qimen/chaibu.ts");
const { buildEarthPlate, buildQimenBoard, findStemPalace } = await import("../src/lib/qimen/board.ts");
const { detectPatterns, JIXING_PALACE, RUMU_PALACE } = await import("../src/lib/qimen/patterns.ts");
const { castQimen } = await import("../src/lib/qimen/engine.ts");
const {
  buildQimenReport,
  reportHasBannedPhrase,
  reportHasExtremePhrase,
  QIMEN_BANNED_PHRASES
} = await import("../src/lib/qimen/report.ts");
const { validateQuestion } = await import("../src/lib/qimen/question-validator.ts");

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

function shanghaiParts(utcMs) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date(utcMs));
  const read = (type) => Number(parts.find((part) => part.type === type)?.value);
  return { year: read("year"), month: read("month"), day: read("day"), hour: read("hour"), minute: read("minute") };
}

function castAt(year, month, day, hour, minute, extra = {}) {
  const chart = castQimen({
    year,
    month,
    day,
    hour,
    minute,
    timeZone: "Asia/Shanghai",
    customTime: true,
    topic: extra.topic || "other",
    careerSubtype: extra.careerSubtype || "",
    travelDirection: extra.travelDirection || "",
    question: extra.question ?? "这次安排能否按计划推进"
  });
  assert.equal(chart.ok, true, chart.ok ? "" : chart.message);
  return chart;
}

function uniqueCount(values) {
  return new Set(values).size;
}

check("局表覆盖二十四节气且十八局可达", () => {
  assertJuTableComplete();
  assert.equal(JU_TABLE.length, 24);
  assert.deepEqual(juOf("冬至", "upper"), { dun: "yang", ju: 1 });
  assert.deepEqual(juOf("夏至", "upper"), { dun: "yin", ju: 9 });
});

check("转盘环不含中五宫", () => {
  assert.deepEqual(OUTER_RING, [1, 8, 3, 4, 9, 2, 7, 6]);
  assert.equal(OUTER_RING.includes(5), false);
  assert.equal(hostPalace(5), 2);
});

check("冬至交节前后阴阳遁切换", () => {
  const dongzhi = listJieqiAround(2026).find((item) => item.name === "冬至" && item.year === 2026);
  assert.ok(dongzhi, "缺少 2026 冬至");
  console.log(`    冬至交节 ${dongzhi.shanghaiText}`);
  const before = shanghaiParts(dongzhi.utcMs - 60_000);
  const after = shanghaiParts(dongzhi.utcMs + 60_000);
  const beforeCal = resolveQimenCalendar(before, "Asia/Shanghai");
  const afterCal = resolveQimenCalendar(after, "Asia/Shanghai");
  console.log(`    交节前 ${beforeCal.dun} ${beforeCal.jieqi.name} / 交节后 ${afterCal.dun} ${afterCal.jieqi.name}`);
  assert.equal(beforeCal.dun, "yin");
  assert.equal(afterCal.dun, "yang");
  assert.equal(afterCal.jieqi.name, "冬至");
  assert.equal(resolveDun(dongzhi.utcMs - 60_000, 2026).dun, "yin");
  assert.equal(resolveDun(dongzhi.utcMs, 2026).dun, "yang");
});

check("夏至交节前后阴阳遁切换", () => {
  const xiazhi = listJieqiAround(2026).find((item) => item.name === "夏至" && item.year === 2026);
  assert.ok(xiazhi, "缺少 2026 夏至");
  console.log(`    夏至交节 ${xiazhi.shanghaiText}`);
  const before = shanghaiParts(xiazhi.utcMs - 60_000);
  const after = shanghaiParts(xiazhi.utcMs + 60_000);
  const beforeCal = resolveQimenCalendar(before, "Asia/Shanghai");
  const afterCal = resolveQimenCalendar(after, "Asia/Shanghai");
  console.log(`    交节前 ${beforeCal.dun} ${beforeCal.jieqi.name} / 交节后 ${afterCal.dun} ${afterCal.jieqi.name}`);
  assert.equal(beforeCal.dun, "yang");
  assert.equal(afterCal.dun, "yin");
  assert.equal(afterCal.jieqi.name, "夏至");
});

check("拆补法符头与上中下三元", () => {
  assert.deepEqual(findFuTou("壬午"), { fuTouGanZhi: "己卯", steps: 3 });
  assert.deepEqual(findFuTou("甲子"), { fuTouGanZhi: "甲子", steps: 0 });
  assert.deepEqual(findFuTou("戊辰"), { fuTouGanZhi: "甲子", steps: 4 });
  const chart = castAt(2020, 6, 8, 10, 25);
  console.log(`    2020-06-08 符头 ${chart.chaibu.fuTouGanZhi} ${chart.chaibu.yuanLabel} ${chart.chaibu.juLabel}`);
  assert.equal(chart.chaibu.fuTouGanZhi, "己卯");
  assert.equal(chart.chaibu.yuan, "upper");
  assert.equal(chart.calendar.pillars.day, "壬午");
});

check("十八局全部可达且中间字段完整", () => {
  const seen = { yang: new Set(), yin: new Set() };
  for (let day = 0; day < 800; day += 1) {
    const utc = Date.UTC(2024, 0, 1, 4, 0, 0) + day * 86400000;
    const civil = shanghaiParts(utc);
    const chart = castQimen({
      ...civil,
      timeZone: "Asia/Shanghai",
      customTime: true,
      topic: "other",
      question: ""
    });
    if (!chart.ok) continue;
    seen[chart.chaibu.dun].add(chart.chaibu.ju);
    assert.ok(chart.chaibu.jieqiName);
    assert.ok(chart.chaibu.jieqiShanghaiText);
    assert.ok(chart.chaibu.fuTouGanZhi);
    assert.ok(chart.chaibu.yuanLabel);
    assert.ok(chart.chaibu.juLabel);
    if (seen.yang.size === 9 && seen.yin.size === 9) break;
  }
  console.log(`    阳遁可达 ${[...seen.yang].sort((a, b) => a - b).join(",")}`);
  console.log(`    阴遁可达 ${[...seen.yin].sort((a, b) => a - b).join(",")}`);
  assert.equal(seen.yang.size, 9);
  assert.equal(seen.yin.size, 9);
});

check("地盘三奇六仪阳顺阴逆", () => {
  const yang1 = buildEarthPlate("yang", 1);
  assert.deepEqual(SANQI_LIUYI.map((_, index) => yang1[index + 1]), [...SANQI_LIUYI]);
  const yin9 = buildEarthPlate("yin", 9);
  assert.equal(yin9[9], "戊");
  assert.equal(yin9[8], "己");
  assert.equal(yin9[1], "乙");
  const yang6 = buildEarthPlate("yang", 6);
  assert.equal(yang6[6], "戊");
  assert.equal(yang6[5], "乙");
});

check("旬首值符值使与转盘不重不漏", () => {
  const chart = castAt(2020, 6, 8, 10, 25);
  const board = chart.board;
  assert.equal(board.zhi.xunShou, "甲辰");
  assert.equal(board.zhi.zhiFuStar, "天蓬");
  assert.equal(board.zhi.zhiShiDoor, "休门");
  assert.equal(board.zhi.zhiFuPalace, 2);
  assert.equal(board.zhi.zhiShiPalace, 2);
  const stars = OUTER_RING.map((id) => board.palaces[id].star);
  const doors = OUTER_RING.map((id) => board.palaces[id].door);
  const gods = OUTER_RING.map((id) => board.palaces[id].god);
  const heaven = OUTER_RING.map((id) => board.palaces[id].heavenStem);
  assert.equal(uniqueCount(stars), 8);
  assert.equal(uniqueCount(doors), 8);
  assert.equal(uniqueCount(gods), 8);
  assert.equal(uniqueCount(heaven), 8);
  assert.deepEqual([...gods].sort(), [...GODS].sort());
  console.log(`    2020-06-08 星 ${stars.join("")} 门 ${doors.join("")} 神 ${gods.join("")}`);
});

check("中五宫寄坤二宫与天禽寄宫", () => {
  const chart = castAt(2020, 6, 8, 10, 25);
  const rui = OUTER_RING.find((id) => chart.board.palaces[id].star === "天芮");
  assert.ok(rui);
  assert.equal(chart.board.palaces[rui].hostedStar, "天禽");
  assert.equal(chart.board.palaces[rui].hostedStem, chart.board.earth[5]);
  assert.equal(chart.board.palaces[5].star, "天禽");
  assert.equal(chart.board.earth[5], "乙");
  const hostedHour = castAt(2020, 6, 8, 10, 25);
  assert.equal(hostedHour.board.zhi.hourStemPalace, 5);
  assert.equal(hostedHour.board.zhi.hourStemPalaceHosted, 2);
  console.log(`    天芮落 ${rui} 宫，寄干 ${chart.board.palaces[rui].hostedStem}，时干乙寄 ${hostedHour.board.zhi.hourStemPalaceHosted}`);
});

function fakeBoard(overrides) {
  const palaces = {};
  for (const id of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    palaces[id] = {
      id,
      name: PALACES[id].name,
      gua: PALACES[id].gua,
      direction: PALACES[id].direction,
      element: PALACES[id].element,
      earthStem: "戊",
      heavenStem: id === 5 ? "戊" : "戊",
      hostedStem: null,
      star: id === 5 ? "天禽" : originalStar(id),
      hostedStar: id === 2 ? "天禽" : null,
      door: id === 5 ? "死门" : originalDoor(id),
      god: id === 5 ? "值符" : "值符",
      isCenterHost: id === 5,
      kongWang: false,
      yiMa: false,
      patternMarks: []
    };
  }
  Object.assign(palaces, overrides.palaces || {});
  return {
    earth: { 1: "戊", 2: "己", 3: "庚", 4: "辛", 5: "壬", 6: "癸", 7: "丁", 8: "丙", 9: "乙" },
    palaces,
    zhi: {
      xunShou: "甲子",
      xunYi: "戊",
      xunPalace: 1,
      xunPalaceHosted: 1,
      zhiFuStar: "天蓬",
      zhiFuPalace: 1,
      zhiShiDoor: "休门",
      zhiShiPalace: overrides.zhiShiPalace || 1,
      hourStemPalace: 1,
      hourStemPalaceHosted: 1,
      zhiShiSteps: 0
    },
    starFuYin: Boolean(overrides.starFuYin),
    doorFuYin: Boolean(overrides.doorFuYin),
    starFanYin: Boolean(overrides.starFanYin),
    doorFanYin: Boolean(overrides.doorFanYin)
  };
}

check("九种特殊格局正例触发", () => {
  const sanqi = fakeBoard({ palaces: { 1: { ...fakeBoard({}).palaces[1], heavenStem: "乙", earthStem: "己" } } });
  assert.ok(detectPatterns(sanqi).some((item) => item.name === "三奇得使"));

  const fanshou = fakeBoard({ palaces: { 8: { ...fakeBoard({}).palaces[8], heavenStem: "戊", earthStem: "丙" } } });
  assert.ok(detectPatterns(fanshou).some((item) => item.name === "青龙返首"));

  const diexue = fakeBoard({ palaces: { 6: { ...fakeBoard({}).palaces[6], heavenStem: "丙", earthStem: "戊" } } });
  assert.ok(detectPatterns(diexue).some((item) => item.name === "飞鸟跌穴"));

  const yunv = fakeBoard({
    zhiShiPalace: 7,
    palaces: { 7: { ...fakeBoard({}).palaces[7], earthStem: "丁", door: "休门" } }
  });
  assert.ok(detectPatterns(yunv).some((item) => item.name === "玉女守门"));

  const menpo = fakeBoard({ palaces: { 3: { ...fakeBoard({}).palaces[3], door: "开门" } } });
  assert.ok(detectPatterns(menpo).some((item) => item.name === "门迫"));

  const jixing = fakeBoard({ palaces: { 3: { ...fakeBoard({}).palaces[3], heavenStem: "戊" } } });
  assert.ok(detectPatterns(jixing).some((item) => item.name === "击刑"));
  assert.equal(JIXING_PALACE.戊, 3);

  const rumu = fakeBoard({ palaces: { 2: { ...fakeBoard({}).palaces[2], heavenStem: "乙" } } });
  assert.ok(detectPatterns(rumu).some((item) => item.name === "入墓"));
  assert.equal(RUMU_PALACE.乙, 2);

  const fuyin = fakeBoard({ starFuYin: true, doorFuYin: true });
  assert.ok(detectPatterns(fuyin).some((item) => item.name === "伏吟"));

  const fanyin = fakeBoard({ starFanYin: true, doorFanYin: true });
  assert.ok(detectPatterns(fanyin).some((item) => item.name === "反吟"));
});

check("九种特殊格局反例不误判", () => {
  const clean = fakeBoard({
    palaces: {
      1: { ...fakeBoard({}).palaces[1], heavenStem: "乙", earthStem: "戊", door: "休门" },
      2: { ...fakeBoard({}).palaces[2], heavenStem: "壬", earthStem: "己", door: "死门" },
      3: { ...fakeBoard({}).palaces[3], heavenStem: "庚", earthStem: "庚", door: "伤门" },
      4: { ...fakeBoard({}).palaces[4], heavenStem: "庚", earthStem: "壬", door: "杜门" },
      6: { ...fakeBoard({}).palaces[6], heavenStem: "癸", earthStem: "癸", door: "开门" },
      7: { ...fakeBoard({}).palaces[7], heavenStem: "丁", earthStem: "辛", door: "惊门" },
      8: { ...fakeBoard({}).palaces[8], heavenStem: "丙", earthStem: "乙", door: "生门" },
      9: { ...fakeBoard({}).palaces[9], heavenStem: "壬", earthStem: "丁", door: "景门" }
    }
  });
  const names = detectPatterns(clean).map((item) => item.name);
  console.log(`    反例格局 ${names.join("、") || "无"}`);
  for (const name of ["三奇得使", "青龙返首", "飞鸟跌穴", "玉女守门", "门迫", "击刑", "入墓", "伏吟", "反吟"]) {
    assert.equal(names.includes(name), false, `反例误判 ${name}`);
  }
});

const STANDARD_CASES = [
  {
    name: "2020-06-08 10:25 阳遁6局",
    input: { year: 2020, month: 6, day: 8, hour: 10, minute: 25 },
    expect: {
      pillars: { year: "庚子", month: "壬午", day: "壬午", hour: "乙巳" },
      jieqi: "芒种",
      fuTou: "己卯",
      yuan: "上元",
      juLabel: "阳遁6局",
      xunShou: "甲辰",
      zhiFuStar: "天蓬",
      zhiFuPalace: 2,
      zhiShiDoor: "休门",
      zhiShiPalace: 2,
      stars: { 2: "天蓬", 7: "天任", 6: "天冲", 1: "天辅", 8: "天英", 3: "天芮", 4: "天柱", 9: "天心" },
      doors: { 2: "休门", 7: "生门", 6: "伤门", 1: "杜门", 8: "景门", 3: "死门", 4: "惊门", 9: "开门" },
      gods: { 2: "值符", 7: "螣蛇", 6: "太阴", 1: "六合", 8: "白虎", 3: "玄武", 4: "九地", 9: "九天" },
      earth: { 1: "壬", 2: "癸", 3: "丁", 4: "丙", 5: "乙", 6: "戊", 7: "己", 8: "庚", 9: "辛" },
      heaven: { 2: "壬", 7: "庚", 6: "丁", 1: "丙", 8: "辛", 3: "癸", 4: "己", 9: "戊" }
    }
  },
  {
    name: "2027-01-01 15:30 阳遁1局伏吟",
    input: { year: 2027, month: 1, day: 1, hour: 15, minute: 30 },
    expect: {
      pillars: { year: "丙午", month: "庚子", day: "庚辰", hour: "甲申" },
      jieqi: "冬至",
      fuTou: "己卯",
      yuan: "上元",
      juLabel: "阳遁1局",
      xunShou: "甲申",
      zhiFuStar: "天冲",
      zhiFuPalace: 3,
      zhiShiDoor: "伤门",
      zhiShiPalace: 3,
      stars: { 1: "天蓬", 8: "天任", 3: "天冲", 4: "天辅", 9: "天英", 2: "天芮", 7: "天柱", 6: "天心" },
      doors: { 1: "休门", 8: "生门", 3: "伤门", 4: "杜门", 9: "景门", 2: "死门", 7: "惊门", 6: "开门" },
      gods: { 3: "值符", 4: "螣蛇", 9: "太阴", 2: "六合", 7: "白虎", 6: "玄武", 1: "九地", 8: "九天" },
      earth: { 1: "戊", 2: "己", 3: "庚", 4: "辛", 5: "壬", 6: "癸", 7: "丁", 8: "丙", 9: "乙" },
      heaven: { 1: "戊", 2: "己", 3: "庚", 4: "辛", 9: "乙", 7: "丁", 6: "癸", 8: "丙" },
      patterns: ["伏吟"]
    }
  },
  {
    name: "2026-07-15 10:00 阴遁5局",
    input: { year: 2026, month: 7, day: 15, hour: 10, minute: 0 },
    expect: {
      pillars: { year: "丙午", month: "乙未", day: "庚寅", hour: "辛巳" },
      jieqi: "小暑",
      fuTou: "己丑",
      yuan: "下元",
      juLabel: "阴遁5局",
      xunShou: "甲戌",
      zhiFuStar: "天辅",
      zhiFuPalace: 2,
      zhiShiDoor: "杜门",
      zhiShiPalace: 6,
      earth: { 1: "壬", 2: "辛", 3: "庚", 4: "己", 5: "戊", 6: "乙", 7: "丙", 8: "丁", 9: "癸" },
      stars: { 1: "天柱", 8: "天心", 3: "天蓬", 4: "天任", 9: "天冲", 2: "天辅", 7: "天英", 6: "天芮" },
      doors: { 1: "景门", 8: "死门", 3: "惊门", 4: "开门", 9: "休门", 2: "生门", 7: "伤门", 6: "杜门" },
      gods: { 2: "值符", 9: "螣蛇", 4: "太阴", 3: "六合", 8: "白虎", 1: "玄武", 6: "九地", 7: "九天" },
      heaven: { 1: "丙", 8: "乙", 3: "壬", 4: "丁", 9: "庚", 2: "己", 7: "癸", 6: "辛" }
    }
  }
];

for (const item of STANDARD_CASES) {
  check(`标准盘对照 ${item.name}`, () => {
    const chart = castAt(item.input.year, item.input.month, item.input.day, item.input.hour, item.input.minute);
    const report = buildQimenReport(chart);
    console.log(`    四柱 ${chart.calendar.pillars.year} ${chart.calendar.pillars.month} ${chart.calendar.pillars.day} ${chart.calendar.pillars.hour}`);
    console.log(`    节气 ${chart.chaibu.jieqiName} ${chart.chaibu.jieqiShanghaiText} 符头 ${chart.chaibu.fuTouGanZhi} ${chart.chaibu.yuanLabel} ${chart.chaibu.juLabel}`);
    console.log(`    旬首 ${chart.board.zhi.xunShou} 值符 ${chart.board.zhi.zhiFuStar}${chart.board.zhi.zhiFuPalace} 值使 ${chart.board.zhi.zhiShiDoor}${chart.board.zhi.zhiShiPalace}`);
    assert.deepEqual(
      {
        year: chart.calendar.pillars.year,
        month: chart.calendar.pillars.month,
        day: chart.calendar.pillars.day,
        hour: chart.calendar.pillars.hour
      },
      item.expect.pillars
    );
    assert.equal(chart.chaibu.jieqiName, item.expect.jieqi);
    assert.equal(chart.chaibu.fuTouGanZhi, item.expect.fuTou);
    assert.equal(chart.chaibu.yuanLabel, item.expect.yuan);
    assert.equal(chart.chaibu.juLabel, item.expect.juLabel);
    assert.equal(chart.board.zhi.xunShou, item.expect.xunShou);
    assert.equal(chart.board.zhi.zhiFuStar, item.expect.zhiFuStar);
    assert.equal(chart.board.zhi.zhiFuPalace, item.expect.zhiFuPalace);
    assert.equal(chart.board.zhi.zhiShiDoor, item.expect.zhiShiDoor);
    assert.equal(chart.board.zhi.zhiShiPalace, item.expect.zhiShiPalace);
    if (item.expect.earth) {
      for (const [palace, stem] of Object.entries(item.expect.earth)) {
        assert.equal(chart.board.earth[palace], stem, `地盘 ${palace}`);
      }
    }
    if (item.expect.stars) {
      for (const [palace, star] of Object.entries(item.expect.stars)) {
        assert.equal(chart.board.palaces[palace].star, star, `星 ${palace}`);
      }
    }
    if (item.expect.doors) {
      for (const [palace, door] of Object.entries(item.expect.doors)) {
        assert.equal(chart.board.palaces[palace].door, door, `门 ${palace}`);
      }
    }
    if (item.expect.gods) {
      for (const [palace, god] of Object.entries(item.expect.gods)) {
        assert.equal(chart.board.palaces[palace].god, god, `神 ${palace}`);
      }
    }
    if (item.expect.heaven) {
      for (const [palace, stem] of Object.entries(item.expect.heaven)) {
        assert.equal(chart.board.palaces[palace].heavenStem, stem, `天盘 ${palace}`);
      }
    }
    if (item.expect.patterns) {
      for (const name of item.expect.patterns) {
        assert.ok(chart.patterns.some((hit) => hit.name === name), `缺少格局 ${name}`);
      }
    }
    assert.equal(report.sections.length, 6);
    assert.deepEqual(report.sections.map((section) => section.title), [
      "起局信息",
      "九宫局盘",
      "核心判断",
      "关键宫位分析",
      "变化与阻碍",
      "结论与参考建议"
    ]);
    assert.equal(reportHasBannedPhrase(report), false);
    assert.equal(reportHasExtremePhrase(report), false);
    for (const phrase of QIMEN_BANNED_PHRASES) {
      assert.equal(report.plainText.includes(phrase), false);
    }
  });
}

check("乱码问题拦截且空问题可按主题排局", () => {
  assert.equal(validateQuestion("asdf", "career").ok, false);
  assert.equal(validateQuestion("", "wealth").ok, true);
  const chart = castAt(2027, 1, 1, 9, 0, { topic: "study", question: "" });
  assert.equal(chart.questionCheck.topicOnlyMode, true);
});

check("奇门源码不含外部测算接口", () => {
  const files = walk(join(process.cwd(), "src/lib/qimen")).concat([
    join(process.cwd(), "src/scripts/qimen-app.ts"),
    join(process.cwd(), "src/pages/divination/qimen/index.astro")
  ]);
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    assert.equal(/openai|anthropic|chatgpt|llm api|随机文案/i.test(text), false, file);
  }
});

if (failures.length) {
  console.error(`\n${failures.length} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`\n${passed} passed`);
