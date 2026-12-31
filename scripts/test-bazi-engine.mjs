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

const { analyzeRelations, collectTenGods, countWuXing, getNayin, hiddenStemsOf, jiaziTable, tenGod, validateSolarDate } =
  await import("../src/lib/bazi/core.ts");
const { BaziEngine, createEmptyProfile } = await import("../src/lib/bazi/engine.ts");
const { generateBaziReport } = await import("../src/lib/bazi/report-engine.ts");
const { BAZI_RULE_SET_VERSION, ZIPING_STANDARD_V1 } = await import("../src/lib/bazi/rules.ts");
const { lunarToSolar, solarToLunar, validateLunarDate } = await import("../src/lib/bazi/lunar.ts");
const { detectSanheAndBanhe, detectSanhui, hiddenStemTenGods, twelveStage } = await import("../src/lib/bazi/lookups.ts");
const { isStemChong, isStemHe } = await import("../src/lib/bazi/relations.ts");
const { filterParagraphs } = await import("../src/lib/bazi/filter-engine.ts");
const { cityMatchRank, cityNameMatches, formatBirthplace, normalizeBirthplace } = await import("../src/lib/bazi/location.ts");
const { BAZI_RULES } = await import("../src/lib/bazi/rules-db/index.ts");

const failures = [];
const engine = new BaziEngine();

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

function profile(partial) {
  return { ...createEmptyProfile(), ...partial };
}

function chartOf(partial) {
  return engine.assembleChart(profile(partial));
}

function ganzhi(chart) {
  const hour = chart.pillars.hour ? `${chart.pillars.hour.stem}${chart.pillars.hour.branch}` : "未提供";
  return `${chart.pillars.year.stem}${chart.pillars.year.branch} ${chart.pillars.month.stem}${chart.pillars.month.branch} ${chart.pillars.day.stem}${chart.pillars.day.branch} ${hour}`;
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

check("六十甲子共 60 组且纳音成对", () => {
  const table = jiaziTable();
  assert.equal(table.length, 60);
  assert.equal(table[0].ganzhi, "甲子");
  assert.equal(table[59].ganzhi, "癸亥");
  assert.equal(getNayin("甲", "子"), "海中金");
  table.forEach((item, index) => {
    assert.ok(item.nayin, `${item.ganzhi} 缺少纳音`);
    if (index % 2 === 1) assert.equal(item.nayin, table[index - 1].nayin);
  });
});

check("十神推导以戊土日主为参照", () => {
  assert.equal(tenGod("戊", "戊"), "比肩");
  assert.equal(tenGod("戊", "甲"), "七杀");
  assert.equal(tenGod("戊", "丁"), "正印");
});

check("干支合冲刑害破可被检出", () => {
  const relations = analyzeRelations([
    { key: "year", label: "年柱", stem: "甲", branch: "子" },
    { key: "month", label: "月柱", stem: "己", branch: "丑" },
    { key: "day", label: "日柱", stem: "戊", branch: "午" },
    { key: "hour", label: "时柱", stem: "庚", branch: "申" }
  ]);
  assert.ok(relations.some((item) => item.scope === "天干" && item.type === "合"));
  assert.ok(relations.some((item) => item.scope === "地支" && item.type === "冲"));
});

check("五行数量统计排除未知时柱", () => {
  const withoutHour = countWuXing([
    { key: "year", label: "年柱", stem: "甲", branch: "子" },
    { key: "month", label: "月柱", stem: "丙", branch: "寅" },
    { key: "day", label: "日柱", stem: "戊", branch: "辰" },
    null
  ]);
  assert.equal(withoutHour.reduce((sum, item) => sum + item.count, 0), 6);
});

check("公历与农历日期校验与闰月换算", () => {
  assert.equal(validateSolarDate(2024, 2, 29).ok, true);
  assert.equal(validateSolarDate(2023, 2, 29).ok, false);
  assert.equal(validateLunarDate(2023, 1, 30, false).ok, false);
  const lunar = solarToLunar(2024, 2, 10);
  const solar = lunarToSolar(lunar.year, lunar.month, lunar.day, lunar.leapMonth);
  assert.deepEqual(solar, { year: 2024, month: 2, day: 10 });
  const leap = lunarToSolar(2023, 2, 1, true);
  assert.deepEqual(leap, { year: 2023, month: 3, day: 22 });
});

check("正常出生资料排出真实四柱并核对节气分界", () => {
  const chart = chartOf({ gender: "male", year: 1990, month: 5, day: 12, shichen: "wu", name: "甲" });
  assert.equal(chart.isDemo, false);
  assert.equal(chart.engineReady, true);
  assert.equal(ganzhi(chart), "庚午 辛巳 丁丑 丙午");
  assert.equal(chart.shengxiao, "马");
  assert.equal(chart.ruleSetVersion, "ziping-standard-v1");
  assert.equal(chart.dayunForward, true);
  assert.equal(chart.startAgeYears, 8);
  assert.equal(chart.startAgeMonths, 3);
  assert.deepEqual(chart.dayun.map((item) => item.ganzhi), ["壬午", "癸未", "甲申", "乙酉", "丙戌", "丁亥", "戊子", "己丑", "庚寅", "辛卯"]);

  const before = chartOf({ gender: "male", year: 2024, month: 2, day: 4, shichen: "si" });
  const after = chartOf({ gender: "male", year: 2024, month: 2, day: 4, shichen: "you" });
  assert.equal(ganzhi(before).startsWith("癸卯 乙丑"), true);
  assert.equal(ganzhi(after).startsWith("甲辰 丙寅"), true);
  assert.equal(before.shengxiao, "兔");
  assert.equal(after.shengxiao, "龙");

  const female = chartOf({ gender: "female", year: 1990, month: 5, day: 12, shichen: "wu" });
  assert.equal(female.dayunForward, false);
  assert.equal(female.dayun[0].ganzhi, "庚辰");
});

check("出生时辰不详严格三柱且不虚构时柱", () => {
  const chart = chartOf({ gender: "male", year: 1990, month: 5, day: 12, hourUnknown: true });
  assert.equal(chart.pillars.hour, null);
  assert.equal(chart.hourUnknown, true);
  assert.equal(ganzhi(chart).endsWith("未提供"), true);
  const metal = chart.wuxing.find((item) => item.key === "metal");
  assert.equal(metal.sources.some((item) => item.includes("时柱")), false);
  const hourGods = chart.tenGods.flatMap((item) => item.positions).filter((item) => item.includes("时柱"));
  assert.equal(hourGods.length, 0);
  assert.match(chart.dayunNote, /时辰不详/);
});

check("不同日主旺衰可对照出身旺与身弱", () => {
  const strong = chartOf({ gender: "male", year: 1980, month: 8, day: 15, shichen: "wu" });
  const weak = chartOf({ gender: "female", year: 1992, month: 11, day: 7, shichen: "shen" });
  assert.equal(ganzhi(strong), "庚申 甲申 庚申 壬午");
  assert.equal(strong.analysis.strength.level, "偏旺");
  assert.equal(weak.analysis.strength.level, "偏弱");
  assert.ok(strong.analysis.strength.score > weak.analysis.strength.score);
  assert.ok(strong.analysis.strength.factors.some((item) => item.key === "deling"));
});

check("五行数量与实际力量不一致时不以个数定旺衰", () => {
  const chart = chartOf({ gender: "male", year: 1977, month: 3, day: 8, shichen: "wu" });
  const wood = chart.wuxing.find((item) => item.key === "wood").count;
  const fire = chart.wuxing.find((item) => item.key === "fire").count;
  assert.ok(fire > wood);
  assert.equal(chart.pillars.day.stem, "甲");
  assert.equal(chart.analysis.strength.level, "偏旺");
  const woodPower = chart.analysis.wuxingPower.find((item) => item.key === "wood").power;
  const firePower = chart.analysis.wuxingPower.find((item) => item.key === "fire").power;
  assert.notEqual(wood, fire);
  assert.ok(woodPower !== firePower);
});

check("明显刑冲合害只保留关键关系", () => {
  const chart = chartOf({ gender: "male", year: 1984, month: 2, day: 5, shichen: "wu" });
  assert.ok(chart.relations.some((item) => item.type === "冲"));
  assert.ok(chart.analysis.structure.keyRelations.length > 0);
  assert.ok(chart.analysis.structure.keyRelations.every((item) => item.grade === "core" || item.grade === "high"));
});

check("格局条件不足时不强行定格", () => {
  const chart = chartOf({ gender: "male", year: 1984, month: 2, day: 5, shichen: "wu" });
  assert.equal(chart.analysis.pattern.established, false);
  assert.match(chart.analysis.pattern.name, /未定|不足|待成/);
  assert.match(chart.analysis.pattern.conclusion, /不强行定格|条件不足|不强行/);
});

check("扶抑与调候分歧时保留不确定性", () => {
  const chart = chartOf({ gender: "male", year: 1984, month: 2, day: 2, shichen: "wu" });
  assert.equal(chart.analysis.xiyong.uncertain, true);
  assert.match(chart.analysis.xiyong.conflictNote, /分歧|不一致/);
  assert.match(chart.analysis.xiyong.yong, /扶抑|调候/);
});

check("不同大运按作用强弱筛选详略", () => {
  const chart = chartOf({ gender: "male", year: 1990, month: 5, day: 12, shichen: "wu" });
  const weights = new Set(chart.dayun.map((item) => item.weight));
  assert.ok(weights.has("focus"));
  assert.ok(weights.has("mild") || weights.has("normal"));
  const focus = chart.report.dayun.find((item) => item.weight === "focus");
  const mild = chart.report.dayun.find((item) => item.weight === "mild") || chart.report.dayun.find((item) => item.weight === "normal");
  assert.ok(focus.analysis.length >= mild.analysis.length);
  chart.report.dayun.forEach((item) => {
    assert.doesNotMatch(item.conclusion, /好运|坏运/);
  });
});

check("未来十年流年独立分析且文案非复制替换", () => {
  const chart = chartOf({ gender: "male", year: 1990, month: 5, day: 12, shichen: "wu" });
  assert.equal(chart.report.liunian.length, 11);
  const first = chart.report.liunian[0];
  const second = chart.report.liunian[1];
  assert.equal(first.year, new Date().getFullYear());
  assert.notEqual(first.ganzhi, second.ganzhi);
  const strippedFirst = first.analysis.join("").replaceAll(String(first.year), "").replaceAll(first.ganzhi, "");
  const strippedSecond = second.analysis.join("").replaceAll(String(second.year), "").replaceAll(second.ganzhi, "");
  assert.notEqual(strippedFirst, strippedSecond);
  assert.notEqual(first.career, second.career.replaceAll(String(second.year), String(first.year)));
});

check("相同输入重复运行结果完全一致", () => {
  const input = { gender: "female", year: 1995, month: 8, day: 8, shichen: "wu", name: "复测" };
  const a = chartOf(input);
  const b = chartOf(input);
  assert.equal(JSON.stringify(a.pillars), JSON.stringify(b.pillars));
  assert.equal(JSON.stringify(a.analysis), JSON.stringify(b.analysis));
  assert.equal(JSON.stringify(a.report.liunian), JSON.stringify(b.report.liunian));
});

check("缺失五行不机械判定需补充且核心结论可追溯 ruleId", () => {
  const chart = chartOf({ gender: "male", year: 1990, month: 5, day: 12, shichen: "wu" });
  const missing = chart.analysis.wuxingPower.filter((item) => item.missingSurface);
  assert.ok(missing.length > 0);
  const text = JSON.stringify(chart.report);
  missing.forEach((item) => {
    assert.equal(text.includes(`需要补充${item.name}`), false);
    assert.equal(text.includes(`必须补${item.name}`), false);
  });
  assert.ok(chart.report.chapters.every((chapter) => chapter.relations.length > 0));
  chart.report.chapters.forEach((chapter) => chapter.relations.forEach((ruleId) => assert.ok(ruleId)));
  assert.equal(chart.report.chapters.length, 6);
  assert.deepEqual(chart.report.chapters.map((item) => item.id), ["01", "02", "03", "04", "05", "06"]);
  assert.deepEqual(chart.report.chapters.map((item) => item.title), ["命盘总览", "命局解析", "性格与个人特征", "人生关键领域", "大运与人生阶段", "当前及未来流年"]);
});

check("规则库条目具备编号、领域、优先级与综合匹配函数", () => {
  assert.ok(BAZI_RULES.length >= 20);
  BAZI_RULES.forEach((rule) => {
    assert.ok(rule.ruleId);
    assert.ok(rule.domain);
    assert.ok(rule.priority);
    assert.equal(typeof rule.match, "function");
    assert.equal(typeof rule.render, "function");
  });
  assert.equal(ZIPING_STANDARD_V1.id, BAZI_RULE_SET_VERSION);
});

check("源码不含 AI 或外部模型调用", () => {
  const roots = ["src/lib/bazi", "src/scripts/bazi", "src/scripts/bazi-app.ts", "src/pages/divination/bazi"];
  const files = roots.flatMap((root) => statSync(root).isDirectory() ? walk(root) : [root]);
  const banned = [/openai/i, /chatgpt/i, /anthropic/i, /deepseek/i, /gemini/i, /grok\.com/i, /api\.openai/i, /llm/i];
  files.forEach((file) => {
    if (!/\.(ts|js|mjs|astro)$/.test(file)) return;
    const text = readFileSync(file, "utf8");
    banned.forEach((pattern) => {
      assert.equal(pattern.test(text), false, `${file} 含有 ${pattern}`);
    });
  });
});

check("出生地选填且城市搜索只匹配市名", () => {
  const empty = profile({ gender: "male", year: 1990, month: 5, day: 12, shichen: "wu" });
  assert.equal(engine.validate(empty).length, 0);
  assert.equal(engine.previewSummary(empty).lines.some((line) => line.includes("出生地：未填写")), true);
  assert.equal(cityNameMatches("深圳市", "Shenzhen", "深圳"), true);
  assert.equal(cityNameMatches("深圳市", "Shenzhen", "广东"), false);
  assert.ok(cityMatchRank("洛杉矶", "Los Angeles", "Los Angeles") < cityMatchRank("东洛杉矶", "East Los Angeles", "Los Angeles"));
  assert.equal(formatBirthplace({ city: "洛杉矶", cityEn: "Los Angeles", province: "加利福尼亚州", country: "美国", label: "美国 · 加利福尼亚州 · 洛杉矶" }), "洛杉矶");
  const legacy = normalizeBirthplace({ province: "北京市", city: "北京市", district: "东城区", label: "北京市 东城区" });
  assert.equal(formatBirthplace(legacy), "北京市");
});

check("出生地静态数据覆盖七个国家或地区并精确到市", () => {
  const data = JSON.parse(readFileSync(new URL("../public/data/bazi-cities.json", import.meta.url), "utf8"));
  const byId = Object.fromEntries(data.countries.map((item) => [item[0], item]));
  assert.deepEqual(Object.keys(byId).sort(), ["CN", "JP", "KR", "TH", "TW", "US", "VN"]);
});

check("藏干、十二长生与三合三会可复核", () => {
  const hidden = hiddenStemsOf("寅", "戊");
  assert.deepEqual(hidden.map((item) => item.stem), ["甲", "丙", "戊"]);
  assert.equal(twelveStage("甲", "亥"), "长生");
  assert.deepEqual(hiddenStemTenGods("寅", "戊").map((item) => `${item.stem}${item.tenGod}`), ["甲七杀", "丙偏印", "戊比肩"]);
  const banhe = detectSanheAndBanhe([
    { key: "year", label: "年柱", stem: "甲", branch: "申" },
    { key: "month", label: "月柱", stem: "丙", branch: "子" },
    { key: "day", label: "日柱", stem: "戊", branch: "辰" },
    { key: "hour", label: "时柱", stem: "庚", branch: "午" }
  ]);
  assert.ok(banhe.some((item) => item.kind === "三合" && item.group === "申子辰"));
  const hui = detectSanhui([
    { key: "year", label: "年柱", stem: "甲", branch: "寅" },
    { key: "month", label: "月柱", stem: "丙", branch: "卯" },
    { key: "day", label: "日柱", stem: "戊", branch: "辰" },
    null
  ]);
  assert.ok(hui.some((item) => item.complete && item.group === "寅卯辰"));
  const stats = collectTenGods("戊", [
    { key: "year", label: "年柱", stem: "甲", branch: "子", hiddenStems: hiddenStemsOf("子", "戊") },
    { key: "day", label: "日柱", stem: "戊", branch: "辰", hiddenStems: hiddenStemsOf("辰", "戊") }
  ]);
  assert.equal(stats.length, 10);
});

check("报告引擎输出六章且不再声明演示数据", () => {
  const chart = chartOf({ gender: "female", year: 1992, month: 8, day: 8, shichen: "wu" });
  const report = generateBaziReport(profile({ gender: "female", year: 1992, month: 8, day: 8, shichen: "wu" }), chart);
  assert.equal(report.chapters.length, 6);
  assert.equal(JSON.stringify(report).includes("演示数据"), false);
  assert.match(report.disclaimer, /传统文化研究参考/);
});

check("天干五合与天干相冲严格区分", () => {
  assert.equal(isStemHe("甲", "己"), true);
  assert.equal(isStemChong("甲", "己"), false);
  assert.equal(isStemChong("甲", "庚"), true);
  assert.equal(isStemHe("甲", "庚"), false);
  const relations = analyzeRelations([
    { key: "year", label: "年柱", stem: "甲", branch: "子" },
    { key: "month", label: "月柱", stem: "己", branch: "丑" },
    { key: "day", label: "日柱", stem: "庚", branch: "寅" },
    { key: "hour", label: "时柱", stem: "乙", branch: "卯" }
  ]);
  assert.ok(relations.some((item) => item.scope === "天干" && item.type === "合" && item.comboKind === "五合"));
  assert.ok(relations.some((item) => item.scope === "天干" && item.type === "冲"));
  assert.equal(relations.some((item) => item.members.includes("甲") && item.members.includes("己") && item.type === "冲"), false);
});

check("六合与合化区分，半合拱合不混同三合", () => {
  const he = analyzeRelations([
    { key: "year", label: "年柱", stem: "甲", branch: "子" },
    { key: "month", label: "月柱", stem: "己", branch: "丑" },
    { key: "day", label: "日柱", stem: "戊", branch: "寅" },
    { key: "hour", label: "时柱", stem: "庚", branch: "午" }
  ]);
  const liuhe = he.find((item) => item.comboKind === "六合");
  assert.ok(liuhe);
  assert.ok(liuhe.hua === "合化" || liuhe.hua === "合而不化");
  assert.match(liuhe.detail, /六合/);
  assert.equal(liuhe.detail.includes("三合"), false);

  const banhe = analyzeRelations([
    { key: "year", label: "年柱", stem: "甲", branch: "申" },
    { key: "month", label: "月柱", stem: "丙", branch: "子" },
    { key: "day", label: "日柱", stem: "戊", branch: "寅" },
    { key: "hour", label: "时柱", stem: "庚", branch: "午" }
  ]);
  assert.ok(banhe.some((item) => item.type === "半合" && item.comboKind === "生地半合"));
  assert.equal(banhe.some((item) => item.type === "三合"), false);

  const gonghe = analyzeRelations([
    { key: "year", label: "年柱", stem: "甲", branch: "申" },
    { key: "month", label: "月柱", stem: "丙", branch: "辰" },
    { key: "day", label: "日柱", stem: "戊", branch: "寅" },
    { key: "hour", label: "时柱", stem: "庚", branch: "午" }
  ]);
  assert.ok(gonghe.some((item) => item.type === "拱合" && item.comboKind === "拱合"));
  assert.equal(gonghe.some((item) => item.type === "三合" && item.members.includes("申") && item.members.includes("辰")), false);

  const lookupGong = detectSanheAndBanhe([
    { key: "year", label: "年柱", stem: "甲", branch: "申" },
    { key: "month", label: "月柱", stem: "丙", branch: "辰" },
    { key: "day", label: "日柱", stem: "戊", branch: "寅" },
    null
  ]);
  assert.ok(lookupGong.some((item) => item.kind === "拱合" && item.group === "申子辰"));
});

check("自刑只取辰午酉亥且同支多见只记一次", () => {
  const triple = analyzeRelations([
    { key: "year", label: "年柱", stem: "甲", branch: "辰" },
    { key: "month", label: "月柱", stem: "丙", branch: "辰" },
    { key: "day", label: "日柱", stem: "戊", branch: "辰" },
    { key: "hour", label: "时柱", stem: "庚", branch: "午" }
  ]).filter((item) => item.comboKind === "自刑");
  assert.equal(triple.length, 1);
  const notSelf = analyzeRelations([
    { key: "year", label: "年柱", stem: "甲", branch: "寅" },
    { key: "month", label: "月柱", stem: "丙", branch: "寅" },
    { key: "day", label: "日柱", stem: "戊", branch: "子" },
    { key: "hour", label: "时柱", stem: "庚", branch: "午" }
  ]);
  assert.equal(notSelf.some((item) => item.comboKind === "自刑"), false);
  const yinSi = analyzeRelations([
    { key: "year", label: "年柱", stem: "甲", branch: "寅" },
    { key: "month", label: "月柱", stem: "丙", branch: "巳" },
    { key: "day", label: "日柱", stem: "戊", branch: "子" },
    { key: "hour", label: "时柱", stem: "庚", branch: "午" }
  ]);
  assert.ok(yinSi.some((item) => item.type === "刑" && item.members.includes("寅") && item.members.includes("巳")));
});

check("同一关系不重复计入且旺衰分值与结论一致", () => {
  const relations = analyzeRelations([
    { key: "year", label: "年柱", stem: "甲", branch: "子" },
    { key: "month", label: "月柱", stem: "己", branch: "丑" },
    { key: "day", label: "日柱", stem: "戊", branch: "午" },
    { key: "hour", label: "时柱", stem: "庚", branch: "申" }
  ]);
  const keys = relations.map((item) => `${item.scope}${item.type}${item.members.join("")}${item.pillars.join("")}`);
  assert.equal(keys.length, new Set(keys).size);
  const chart = chartOf({ gender: "male", year: 1990, month: 5, day: 12, shichen: "wu" });
  const { score, level, supportScore } = chart.analysis.strength;
  if (score >= 22) assert.equal(level, "偏旺");
  else if (score >= 10) assert.equal(level, "中和偏旺");
  else if (score >= -8) assert.equal(level, "中和");
  else if (score >= -20) assert.equal(level, "中和偏弱");
  else assert.equal(level, "偏弱");
  assert.ok(supportScore > 32);
  assert.match(chart.analysis.strength.conclusion, new RegExp(level));
});

check("报告无机械四标签、无大运套话且跨章节去重", () => {
  const chart = chartOf({ gender: "male", year: 1990, month: 5, day: 12, shichen: "wu" });
  const text = JSON.stringify(chart.report);
  ["核心结论", "命盘依据", "具体分析", "需要关注"].forEach((label) => {
    assert.equal(text.includes(label), false, label);
  });
  chart.report.dayun.forEach((item) => {
    assert.equal(item.analysis.join("").includes("此运五行与当前喜用方向有交集"), false);
    assert.equal(item.conclusion.includes("原局优势较容易被引出"), false);
  });
  const overview = chart.report.chapters[0].paragraphs.join("");
  const analysis = chart.report.chapters[1].paragraphs.join("");
  assert.equal(overview.includes("通根见于"), false);
  assert.ok(analysis.includes("日主"));
  const kept = filterParagraphs([
    { themeKey: "a", text: "同一结论只保留一次。", evidence: ["依据"] },
    { themeKey: "a", text: "同一结论只保留一次。", evidence: ["依据"] },
    { themeKey: "b", text: "此运五行与当前喜用方向有交集，原局优势较容易被引出。", evidence: ["依据"] }
  ], new Set());
  assert.equal(kept.length, 1);
});

check("大运与未来十年流年存在实质差异", () => {
  const chart = chartOf({ gender: "male", year: 1990, month: 5, day: 12, shichen: "wu" });
  const dayunTexts = chart.report.dayun.map((item) => item.paragraphs.join(""));
  assert.equal(new Set(dayunTexts).size, dayunTexts.length);
  const dayunLeads = chart.report.dayun.map((item) => item.conclusion.replaceAll(item.ganzhi, ""));
  assert.ok(new Set(dayunLeads).size >= 6);
  const liunianTexts = chart.report.liunian.map((item) => item.paragraphs.join("").replaceAll(String(item.year), "").replaceAll(item.ganzhi, ""));
  assert.equal(new Set(liunianTexts).size, liunianTexts.length);
});

if (failures.length) {
  console.error(`\n${failures.length} 项测试失败`);
  process.exit(1);
}

console.log("\n全部八字引擎测试通过");
