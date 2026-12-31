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
            return nextResolve(specifier + ".ts", context);
          }
          throw error;
        }
      }
    `),
  pathToFileURL("./")
);

const { analyzeRelations, collectTenGods, countWuXing, getNayin, hiddenStemsOf, jiaziTable, tenGod, validateSolarDate } =
  await import("../src/lib/bazi/core.ts");
const { BaziEngine, createEmptyProfile } = await import("../src/lib/bazi/engine.ts");
const { generateBaziReport } = await import("../src/lib/bazi/report-engine.ts");
const { PENDING_RULES, allRulesPending } = await import("../src/lib/bazi/rules.ts");
const { lunarToSolar, solarToLunar, validateLunarDate } = await import("../src/lib/bazi/lunar.ts");
const { detectSanheAndBanhe, detectSanhui, hiddenStemTenGods, twelveStage } = await import("../src/lib/bazi/lookups.ts");
const { buildDisplayModel } = await import("../src/lib/bazi/analysis.ts");
const { cityMatchRank, cityNameMatches, formatBirthplace, normalizeBirthplace } = await import("../src/lib/bazi/location.ts");
const { readFileSync } = await import("node:fs");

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

check("六十甲子共 60 组且纳音成对", () => {
  const table = jiaziTable();
  assert.equal(table.length, 60);
  assert.equal(table[0].ganzhi, "甲子");
  assert.equal(table[59].ganzhi, "癸亥");
  assert.equal(getNayin("甲", "子"), "海中金");
  assert.equal(getNayin("乙", "丑"), "海中金");
  assert.equal(getNayin("庚", "申"), "石榴木");
  assert.equal(getNayin("癸", "亥"), "大海水");
  table.forEach((item, index) => {
    assert.ok(item.nayin, `${item.ganzhi} 缺少纳音`);
    if (index % 2 === 1) assert.equal(item.nayin, table[index - 1].nayin);
  });
});

check("十神推导以戊土日主为参照", () => {
  assert.equal(tenGod("戊", "戊"), "比肩");
  assert.equal(tenGod("戊", "己"), "劫财");
  assert.equal(tenGod("戊", "庚"), "食神");
  assert.equal(tenGod("戊", "辛"), "伤官");
  assert.equal(tenGod("戊", "壬"), "偏财");
  assert.equal(tenGod("戊", "癸"), "正财");
  assert.equal(tenGod("戊", "甲"), "七杀");
  assert.equal(tenGod("戊", "乙"), "正官");
  assert.equal(tenGod("戊", "丙"), "偏印");
  assert.equal(tenGod("戊", "丁"), "正印");
});

check("干支合冲刑害破可被检出", () => {
  const relations = analyzeRelations([
    { key: "year", label: "年柱", stem: "甲", branch: "子" },
    { key: "month", label: "月柱", stem: "己", branch: "丑" },
    { key: "day", label: "日柱", stem: "戊", branch: "午" },
    { key: "hour", label: "时柱", stem: "庚", branch: "申" }
  ]);
  assert.ok(relations.some((item) => item.scope === "天干" && item.type === "合" && item.members.includes("甲") && item.members.includes("己")));
  assert.ok(relations.some((item) => item.scope === "地支" && item.type === "合" && item.members.includes("子") && item.members.includes("丑")));
  assert.ok(relations.some((item) => item.scope === "地支" && item.type === "冲" && item.members.includes("子") && item.members.includes("午")));
});

check("五行数量统计排除未知时柱", () => {
  const withHour = countWuXing([
    { key: "year", label: "年柱", stem: "甲", branch: "子" },
    { key: "month", label: "月柱", stem: "丙", branch: "寅" },
    { key: "day", label: "日柱", stem: "戊", branch: "辰" },
    { key: "hour", label: "时柱", stem: "庚", branch: "申" }
  ]);
  const withoutHour = countWuXing([
    { key: "year", label: "年柱", stem: "甲", branch: "子" },
    { key: "month", label: "月柱", stem: "丙", branch: "寅" },
    { key: "day", label: "日柱", stem: "戊", branch: "辰" },
    null
  ]);
  const metalWith = withHour.find((item) => item.key === "metal")?.count;
  const metalWithout = withoutHour.find((item) => item.key === "metal")?.count;
  assert.equal(metalWith, 2);
  assert.equal(metalWithout, 0);
  const totalWith = withHour.reduce((sum, item) => sum + item.count, 0);
  const totalWithout = withoutHour.reduce((sum, item) => sum + item.count, 0);
  assert.equal(totalWith, 8);
  assert.equal(totalWithout, 6);
});

check("时辰不详时演示时柱为未知且不计入十神位置", () => {
  const engine = new BaziEngine();
  const profile = {
    ...createEmptyProfile(),
    gender: "male",
    year: 1990,
    month: 5,
    day: 12,
    hourUnknown: true
  };
  const chart = engine.assembleDemoChart(profile);
  assert.equal(chart.pillars.hour, null);
  assert.equal(chart.hourUnknown, true);
  const metal = chart.wuxing.find((item) => item.key === "metal");
  assert.equal(metal?.sources.some((item) => item.includes("时柱")), false);
  const hourGods = chart.tenGods.flatMap((item) => item.positions).filter((item) => item.includes("时柱"));
  assert.equal(hourGods.length, 0);
});

check("公历与农历日期校验", () => {
  assert.equal(validateSolarDate(2024, 2, 29).ok, true);
  assert.equal(validateSolarDate(2023, 2, 29).ok, false);
  assert.equal(validateSolarDate(2024, 4, 31).ok, false);
  assert.equal(validateLunarDate(2023, 1, 30, false).ok, false);
  const lunar = solarToLunar(2024, 2, 10);
  assert.ok(lunar);
  const solar = lunarToSolar(lunar.year, lunar.month, lunar.day, lunar.leapMonth);
  assert.deepEqual(solar, { year: 2024, month: 2, day: 10 });
});

check("报告引擎生成十三章且声明待确认规则", () => {
  const engine = new BaziEngine();
  const profile = {
    ...createEmptyProfile(),
    name: "测试",
    gender: "female",
    year: 1992,
    month: 8,
    day: 8,
    shichen: "wu"
  };
  const chart = engine.assembleDemoChart(profile);
  const report = generateBaziReport(profile, chart);
  assert.equal(report.chapters.length, 13);
  assert.deepEqual(report.chapters.map((item) => item.id), ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13"]);
  report.chapters.forEach((chapter) => {
    assert.ok(chapter.conclusion);
    assert.ok(chapter.evidence.length);
    assert.ok(chapter.theory.length);
    assert.ok(chapter.analysis.length);
    assert.ok(chapter.relations.length);
  });
  assert.match(report.disclaimer, /不构成对现实事件的确定性预测/);
  assert.equal(PENDING_RULES.length, 13);
  assert.equal(allRulesPending(), true);
  assert.equal(chart.isDemo, true);
  assert.match(chart.note, /演示数据，非真实排盘/);
});

check("出生地选填，旧记录地点字段可兼容展示", () => {
  const engine = new BaziEngine();
  const profile = {
    ...createEmptyProfile(),
    gender: "male",
    year: 1990,
    month: 5,
    day: 12,
    shichen: "wu"
  };
  assert.equal(engine.validate(profile).length, 0);
  const previewEmpty = engine.previewSummary(profile);
  assert.equal(previewEmpty.ready, true);
  assert.equal(previewEmpty.lines.some((line) => line.includes("出生地：未填写")), true);

  const selected = {
    ...profile,
    location: {
      country: "中国",
      countryId: "CN",
      province: "广东省",
      provinceId: "44",
      city: "深圳市",
      cityEn: "Shenzhen",
      lat: 22.54457,
      lng: 114.05454,
      label: "中国 · 广东省 · 深圳市"
    }
  };
  assert.equal(engine.validate(selected).length, 0);
  const previewSelected = engine.previewSummary(selected);
  assert.equal(previewSelected.lines.some((line) => line.includes("出生地：深圳市")), true);
  assert.equal(previewSelected.lines.some((line) => line.includes("中国") || line.includes("广东省")), false);
  const model = buildDisplayModel(selected, engine.assembleDemoChart(selected));
  assert.equal(model.overview.placeText, "深圳市");

  const legacy = {
    ...profile,
    location: { province: "北京市", city: "北京市", district: "东城区", label: "北京市 东城区" }
  };
  assert.equal(engine.validate(legacy).length, 0);
  assert.equal(formatBirthplace(normalizeBirthplace(legacy.location)), "北京市");
  const chart = engine.assembleDemoChart(legacy);
  assert.equal(chart.pillars.year.stem, "甲");
});

check("城市搜索只匹配市名，不按国家或省名联想", () => {
  assert.equal(cityNameMatches("深圳市", "Shenzhen", "深圳"), true);
  assert.equal(cityNameMatches("深圳市", "Shenzhen", "Shenzhen"), true);
  assert.equal(cityNameMatches("台北市", "Taipei", "台北"), true);
  assert.equal(cityNameMatches("洛杉矶", "Los Angeles", "Los Angeles"), true);
  assert.equal(cityNameMatches("东京", "Tokyo", "东京"), true);
  assert.equal(cityNameMatches("深圳市", "Shenzhen", "广东"), false);
  assert.equal(cityNameMatches("深圳市", "Shenzhen", "中国"), false);
  assert.equal(cityNameMatches("洛杉矶", "Los Angeles", "美国"), false);
  assert.equal(cityNameMatches("洛杉矶", "Los Angeles", "加利福尼亚"), false);
  assert.ok(cityMatchRank("洛杉矶", "Los Angeles", "Los Angeles") < cityMatchRank("东洛杉矶", "East Los Angeles", "Los Angeles"));
  assert.equal(formatBirthplace({ city: "洛杉矶", cityEn: "Los Angeles", province: "加利福尼亚州", country: "美国", label: "美国 · 加利福尼亚州 · 洛杉矶" }), "洛杉矶");
});

check("时辰不详时预览标明时柱未提供", () => {
  const engine = new BaziEngine();
  const profile = {
    ...createEmptyProfile(),
    gender: "female",
    year: 1991,
    month: 3,
    day: 8,
    hourUnknown: true
  };
  const preview = engine.previewSummary(profile);
  assert.equal(preview.lines.some((line) => line.includes("时柱未提供")), true);
  const model = buildDisplayModel(profile, engine.assembleDemoChart(profile));
  assert.match(model.overview.timeText, /时柱未提供/);
});

check("出生地静态数据覆盖七个国家或地区并精确到市", () => {
  const data = JSON.parse(readFileSync(new URL("../public/data/bazi-cities.json", import.meta.url), "utf8"));
  const byId = Object.fromEntries(data.countries.map((item) => [item[0], item]));
  assert.deepEqual(Object.keys(byId).sort(), ["CN", "JP", "KR", "TH", "TW", "US", "VN"]);
  assert.equal(byId.CN[3].length, 33);
  assert.equal(byId.TW[3].length, 22);
  assert.equal(byId.US[3].length, 51);
  assert.equal(byId.JP[3].length, 47);
  assert.equal(byId.KR[3].length, 17);
  assert.equal(byId.VN[3].length, 63);
  assert.equal(byId.TH[3].length, 77);
  const citiesOf = (country) => country[3].flatMap((region) => region[3]);
  assert.ok(citiesOf(byId.CN).some((city) => city[0] === "深圳市"));
  assert.ok(citiesOf(byId.US).some((city) => city[1] === "Los Angeles"));
  assert.ok(citiesOf(byId.TW).some((city) => city[0] === "台北市"));
  assert.ok(citiesOf(byId.JP).some((city) => city[0] === "东京" || city[1] === "Tokyo"));
  assert.ok(citiesOf(byId.KR).some((city) => city[0] === "首尔" || city[1] === "Seoul"));
  assert.ok(citiesOf(byId.VN).some((city) => city[0].includes("胡志明")));
  assert.ok(citiesOf(byId.TH).some((city) => city[0] === "曼谷" || city[1] === "Bangkok"));
  const bytes = readFileSync(new URL("../public/data/bazi-cities.json", import.meta.url)).byteLength;
  assert.ok(bytes < 2.5 * 1024 * 1024);
});

check("藏干表与十神统计可复核", () => {
  const hidden = hiddenStemsOf("寅", "戊");
  assert.deepEqual(hidden.map((item) => item.stem), ["甲", "丙", "戊"]);
  const stats = collectTenGods("戊", [
    { key: "year", label: "年柱", stem: "甲", branch: "子", hiddenStems: hiddenStemsOf("子", "戊") },
    { key: "day", label: "日柱", stem: "戊", branch: "辰", hiddenStems: hiddenStemsOf("辰", "戊") }
  ]);
  assert.equal(stats.length, 10);
  assert.ok(stats.find((item) => item.name === "七杀")?.count);
});

check("十二长生按阴阳顺逆查表", () => {
  assert.equal(twelveStage("甲", "亥"), "长生");
  assert.equal(twelveStage("甲", "卯"), "帝旺");
  assert.equal(twelveStage("乙", "午"), "长生");
  assert.equal(twelveStage("乙", "寅"), "帝旺");
  assert.equal(twelveStage("丙", "寅"), "长生");
  assert.equal(twelveStage("戊", "寅"), "长生");
  assert.equal(twelveStage("庚", "巳"), "长生");
  assert.equal(twelveStage("壬", "申"), "长生");
  assert.equal(twelveStage("癸", "卯"), "长生");
});

check("藏干十神可按日主推导", () => {
  const hidden = hiddenStemTenGods("寅", "戊");
  assert.deepEqual(hidden.map((item) => `${item.stem}${item.tenGod}`), ["甲七杀", "丙偏印", "戊比肩"]);
});

check("三合半合与三会可被检出", () => {
  const banhe = detectSanheAndBanhe([
    { key: "year", label: "年柱", stem: "甲", branch: "申" },
    { key: "month", label: "月柱", stem: "丙", branch: "子" },
    { key: "day", label: "日柱", stem: "戊", branch: "辰" },
    { key: "hour", label: "时柱", stem: "庚", branch: "午" }
  ]);
  assert.ok(banhe.some((item) => item.kind === "三合" && item.group === "申子辰"));
  const half = detectSanheAndBanhe([
    { key: "year", label: "年柱", stem: "甲", branch: "申" },
    { key: "month", label: "月柱", stem: "丙", branch: "子" },
    { key: "day", label: "日柱", stem: "戊", branch: "寅" },
    null
  ]);
  assert.ok(half.some((item) => item.kind === "生地半合" && item.members.includes("申") && item.members.includes("子")));
  const hui = detectSanhui([
    { key: "year", label: "年柱", stem: "甲", branch: "寅" },
    { key: "month", label: "月柱", stem: "丙", branch: "卯" },
    { key: "day", label: "日柱", stem: "戊", branch: "辰" },
    null
  ]);
  assert.ok(hui.some((item) => item.complete && item.group === "寅卯辰"));
});

check("展示模型在时辰不详时不补造时柱", () => {
  const engine = new BaziEngine();
  const profile = {
    ...createEmptyProfile(),
    name: "缺时",
    gender: "male",
    year: 1990,
    month: 5,
    day: 12,
    hourUnknown: true
  };
  const chart = engine.assembleDemoChart(profile);
  const model = buildDisplayModel(profile, chart);
  assert.equal(model.pillars.hour, null);
  assert.equal(model.hourUnknown, true);
  assert.match(model.overview.timeText, /时辰不详/);
  assert.equal(model.domains.length, 8);
  assert.equal(model.xiyong.layers.length, 5);
  assert.match(model.pattern.name, /规则待确认/);
  assert.equal(model.xiyong.conclusion.yong, "待确认");
});

if (failures.length) {
  console.error(`\n${failures.length} 项测试失败`);
  process.exit(1);
}

console.log("\n全部八字引擎测试通过");
