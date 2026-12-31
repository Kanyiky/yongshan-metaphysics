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

const { TRIGRAMS, trigramByNumber, trigramFromLines, remainderEight, remainderSix } = await import("../src/lib/meihua/trigrams.ts");
const {
  HEXAGRAMS,
  hexagramFromLines,
  hexagramFromTrigrams,
  deriveHuGua,
  deriveBianGua,
  buildHexagramChange
} = await import("../src/lib/meihua/hexagrams.ts");
const { divine } = await import("../src/lib/meihua/engine.ts");
const { castByTime, castByNumbers, parsePositiveInteger } = await import("../src/lib/meihua/casting.ts");
const { convertZonedCivilTime, hourToBranch, resolveCastingLunar } = await import("../src/lib/meihua/calendar.ts");
const { resolveTiYong } = await import("../src/lib/meihua/tiyong.ts");
const { relationOf, seasonFromLunarMonth, wangShuaiOf, strengthOf } = await import("../src/lib/meihua/wuxing.ts");
const { reportPlainText } = await import("../src/lib/meihua/report.ts");
const { verifyRecord } = await import("../src/lib/meihua/storage.ts");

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

const STANDARD_PAIRS = [
  [1, "乾", "qian", "qian"],
  [2, "坤", "kun", "kun"],
  [3, "屯", "kan", "zhen"],
  [4, "蒙", "gen", "kan"],
  [5, "需", "kan", "qian"],
  [6, "讼", "qian", "kan"],
  [7, "师", "kun", "kan"],
  [8, "比", "kan", "kun"],
  [9, "小畜", "xun", "qian"],
  [10, "履", "qian", "dui"],
  [11, "泰", "kun", "qian"],
  [12, "否", "qian", "kun"],
  [13, "同人", "qian", "li"],
  [14, "大有", "li", "qian"],
  [15, "谦", "kun", "gen"],
  [16, "豫", "zhen", "kun"],
  [17, "随", "dui", "zhen"],
  [18, "蛊", "gen", "xun"],
  [19, "临", "kun", "dui"],
  [20, "观", "xun", "kun"],
  [21, "噬嗑", "li", "zhen"],
  [22, "贲", "gen", "li"],
  [23, "剥", "gen", "kun"],
  [24, "复", "kun", "zhen"],
  [25, "无妄", "qian", "zhen"],
  [26, "大畜", "gen", "qian"],
  [27, "颐", "gen", "zhen"],
  [28, "大过", "dui", "xun"],
  [29, "坎", "kan", "kan"],
  [30, "离", "li", "li"],
  [31, "咸", "dui", "gen"],
  [32, "恒", "zhen", "xun"],
  [33, "遁", "qian", "gen"],
  [34, "大壮", "zhen", "qian"],
  [35, "晋", "li", "kun"],
  [36, "明夷", "kun", "li"],
  [37, "家人", "xun", "li"],
  [38, "睽", "li", "dui"],
  [39, "蹇", "kan", "gen"],
  [40, "解", "zhen", "kan"],
  [41, "损", "gen", "dui"],
  [42, "益", "xun", "zhen"],
  [43, "夬", "dui", "qian"],
  [44, "姤", "qian", "xun"],
  [45, "萃", "dui", "kun"],
  [46, "升", "kun", "xun"],
  [47, "困", "dui", "kan"],
  [48, "井", "kan", "xun"],
  [49, "革", "dui", "li"],
  [50, "鼎", "li", "xun"],
  [51, "震", "zhen", "zhen"],
  [52, "艮", "gen", "gen"],
  [53, "渐", "xun", "gen"],
  [54, "归妹", "zhen", "dui"],
  [55, "丰", "zhen", "li"],
  [56, "旅", "li", "gen"],
  [57, "巽", "xun", "xun"],
  [58, "兑", "dui", "dui"],
  [59, "涣", "xun", "kan"],
  [60, "节", "kan", "dui"],
  [61, "中孚", "xun", "dui"],
  [62, "小过", "zhen", "gen"],
  [63, "既济", "kan", "li"],
  [64, "未济", "li", "kan"]
];

const TRIGRAM_EXPECT = [
  [1, "乾", "金", [1, 1, 1]],
  [2, "兑", "金", [1, 1, 0]],
  [3, "离", "火", [1, 0, 1]],
  [4, "震", "木", [1, 0, 0]],
  [5, "巽", "木", [0, 1, 1]],
  [6, "坎", "水", [0, 1, 0]],
  [7, "艮", "土", [0, 0, 1]],
  [8, "坤", "土", [0, 0, 0]]
];

function timeInput(partial = {}) {
  return {
    method: "time",
    year: 2026,
    month: 3,
    day: 20,
    hour: 10,
    minute: 0,
    timeZone: "Asia/Shanghai",
    topic: "career",
    question: "今年职责能否推进",
    ...partial
  };
}

function numberInput(partial = {}) {
  return {
    method: "number",
    n1: "7",
    n2: "4",
    n3: "5",
    year: 2026,
    month: 3,
    day: 20,
    hour: 10,
    minute: 0,
    timeZone: "Asia/Shanghai",
    topic: "travel",
    question: "近日出行是否顺遂",
    ...partial
  };
}

function mustDivine(input) {
  const result = divine(input);
  assert.equal(result.ok, true, result.ok ? "" : result.message);
  return result.reading;
}

check("八卦全量：卦数、卦名、五行、自下而上三爻", () => {
  assert.equal(TRIGRAMS.length, 8);
  for (const [number, name, element, lines] of TRIGRAM_EXPECT) {
    const trigram = trigramByNumber(number);
    assert.equal(trigram.name, name);
    assert.equal(trigram.element, element);
    assert.deepEqual(trigram.lines, lines);
    assert.equal(trigramFromLines(lines).number, number);
  }
});

check("六十四卦全量：上下卦顺序、六爻结构与本卦识别", () => {
  assert.equal(HEXAGRAMS.length, 64);
  const seen = new Set();
  for (const [kingWen, name, upper, lower] of STANDARD_PAIRS) {
    const hexagram = HEXAGRAMS.find((item) => item.kingWen === kingWen);
    assert.ok(hexagram, `缺少第 ${kingWen} 卦`);
    assert.equal(hexagram.name, name);
    assert.equal(hexagram.upper.id, upper);
    assert.equal(hexagram.lower.id, lower);
    assert.equal(hexagram.lines.length, 6);
    assert.deepEqual(hexagram.lines.slice(0, 3), hexagram.lower.lines);
    assert.deepEqual(hexagram.lines.slice(3, 6), hexagram.upper.lines);
    const identified = hexagramFromTrigrams(upper, lower);
    assert.equal(identified.kingWen, kingWen);
    assert.equal(hexagramFromLines(hexagram.lines).fullName, hexagram.fullName);
    assert.ok(hexagram.judgment.length > 0);
    const key = hexagram.lines.join("");
    assert.equal(seen.has(key), false);
    seen.add(key);
  }
  assert.equal(seen.size, 64);
});

check("互卦全量：六爻独立推导并与标准互卦核对", () => {
  for (const hexagram of HEXAGRAMS) {
    const hu = deriveHuGua(hexagram.lines);
    const lowerLines = [hexagram.lines[1], hexagram.lines[2], hexagram.lines[3]];
    const upperLines = [hexagram.lines[2], hexagram.lines[3], hexagram.lines[4]];
    assert.deepEqual(hu.lower.lines, lowerLines);
    assert.deepEqual(hu.upper.lines, upperLines);
    const expected = hexagramFromTrigrams(hu.upper.id, hu.lower.id);
    assert.equal(hu.hexagram.kingWen, expected.kingWen);
    assert.deepEqual(hu.hexagram.lines, [...lowerLines, ...upperLines]);
  }
  const kun = HEXAGRAMS.find((item) => item.name === "困");
  const huKun = deriveHuGua(kun.lines);
  assert.equal(huKun.hexagram.fullName, "风火家人");
});

check("变卦：初爻至上爻只翻转对应一爻", () => {
  for (const hexagram of HEXAGRAMS) {
    for (let moving = 1; moving <= 6; moving += 1) {
      const bian = deriveBianGua(hexagram.lines, moving);
      for (let i = 0; i < 6; i += 1) {
        if (i === moving - 1) assert.equal(bian.lines[i], hexagram.lines[i] === 1 ? 0 : 1);
        else assert.equal(bian.lines[i], hexagram.lines[i]);
      }
      assert.equal(hexagramFromLines(bian.lines).kingWen, bian.hexagram.kingWen);
    }
  }
  const kun = HEXAGRAMS.find((item) => item.fullName === "泽水困");
  assert.equal(deriveBianGua(kun.lines, 2).hexagram.fullName, "泽地萃");
});

check("时间起卦公式与展示字段", () => {
  const reading = mustDivine(timeInput({ year: 2024, month: 2, day: 10, hour: 9, minute: 30 }));
  assert.equal(reading.cast.method, "time");
  const cast = reading.cast;
  assert.equal(cast.upperSum, cast.yearZhiNumber + cast.lunarMonth + cast.lunarDay);
  assert.equal(cast.lowerSum, cast.upperSum + cast.hourZhiNumber);
  assert.equal(cast.movingSum, cast.lowerSum);
  assert.equal(cast.upperNumber, remainderEight(BigInt(cast.upperSum)));
  assert.equal(cast.lowerNumber, remainderEight(BigInt(cast.lowerSum)));
  assert.equal(cast.movingLine, remainderSix(BigInt(cast.movingSum)));
  assert.ok(cast.lunarText.includes("农历"));
  assert.ok(cast.yearZhi);
  assert.ok(cast.hourZhi);
});

check("数字起卦、余零、超大整数与非法输入", () => {
  const reading = mustDivine(numberInput({ n1: "8", n2: "16", n3: "6" }));
  assert.equal(reading.cast.upperNumber, 8);
  assert.equal(reading.cast.lowerNumber, 8);
  assert.equal(reading.cast.movingLine, 6);
  assert.equal(reading.upper.name, "坤");
  assert.equal(reading.lower.name, "坤");
  assert.equal(reading.ben.fullName, "坤为地");

  const huge = mustDivine(numberInput({
    n1: "123456789012345678901234567890",
    n2: "999999999999999999999999999999",
    n3: "100000000000000000000000000006"
  }));
  assert.equal(huge.cast.upperNumber, remainderEight(123456789012345678901234567890n));
  assert.equal(huge.cast.lowerNumber, remainderEight(999999999999999999999999999999n));
  assert.equal(huge.cast.movingLine, remainderSix(100000000000000000000000000006n));

  for (const bad of ["", "0", "-3", "2.5", "abc", "1e3"]) {
    const parsed = parsePositiveInteger(bad);
    assert.equal(parsed.ok, false);
    const result = divine(numberInput({ n1: bad }));
    assert.equal(result.ok, false);
  }
});

check("子时跨日、农历新年边界、闰月与时区转换", () => {
  const lateZi = resolveCastingLunar({ year: 2026, month: 2, day: 16, hour: 23, minute: 30 });
  const earlyZi = resolveCastingLunar({ year: 2026, month: 2, day: 17, hour: 0, minute: 30 });
  const beforeEve = resolveCastingLunar({ year: 2026, month: 2, day: 16, hour: 22, minute: 10 });
  assert.equal(lateZi.ziHourCrossed, true);
  assert.equal(lateZi.hourZhi, "子");
  assert.equal(lateZi.lunar.lunarYear, 2026);
  assert.equal(lateZi.lunar.lunarMonth, 1);
  assert.equal(lateZi.lunar.lunarDay, 1);
  assert.equal(earlyZi.lunar.lunarYear, 2026);
  assert.equal(beforeEve.ziHourCrossed, false);
  assert.equal(beforeEve.lunar.lunarYear, 2025);
  assert.equal(beforeEve.lunar.yearZhi, "巳");

  const leap = resolveCastingLunar({ year: 2025, month: 7, day: 25, hour: 10, minute: 0 });
  assert.equal(leap.lunar.lunarLeap, true);
  assert.equal(leap.lunar.lunarMonth, 6);

  const shanghai = convertZonedCivilTime(
    { year: 2026, month: 2, day: 17, hour: 0, minute: 30 },
    "Asia/Shanghai",
    "America/New_York"
  );
  assert.equal(shanghai.year, 2026);
  assert.equal(shanghai.month, 2);
  assert.equal(shanghai.day, 16);
  assert.equal(shanghai.hour, 11);

  const nyCast = castByTime(timeInput({
    year: shanghai.year,
    month: shanghai.month,
    day: shanghai.day,
    hour: shanghai.hour,
    minute: shanghai.minute,
    timeZone: "America/New_York"
  }));
  const shCast = castByTime(timeInput({
    year: 2026,
    month: 2,
    day: 17,
    hour: 0,
    minute: 30,
    timeZone: "Asia/Shanghai"
  }));
  assert.equal(nyCast.ok, true);
  assert.equal(shCast.ok, true);
  assert.notEqual(nyCast.detail.lunarDay + nyCast.detail.hourZhiNumber, shCast.detail.lunarDay + shCast.detail.hourZhiNumber);

  assert.equal(hourToBranch(23).zhi, "子");
  assert.equal(hourToBranch(0).zhi, "子");
  assert.equal(hourToBranch(1).zhi, "丑");
});

check("不同动爻位置决定体用，不得按固定上下卦", () => {
  const lowerMove = mustDivine(numberInput({ n1: "2", n2: "6", n3: "2", topic: "career", question: "职责" }));
  assert.equal(lowerMove.ben.fullName, "泽水困");
  assert.equal(lowerMove.movingLine, 2);
  assert.equal(lowerMove.analysis.tiYong.ti.name, "兑");
  assert.equal(lowerMove.analysis.tiYong.yong.name, "坎");

  const upperMove = mustDivine(numberInput({ n1: "2", n2: "6", n3: "5", topic: "career", question: "职责" }));
  assert.equal(upperMove.movingLine, 5);
  assert.equal(upperMove.analysis.tiYong.ti.name, "坎");
  assert.equal(upperMove.analysis.tiYong.yong.name, "兑");
  assert.notEqual(lowerMove.analysis.tiYong.ti.name, upperMove.analysis.tiYong.ti.name);

  const tiyong = resolveTiYong(lowerMove.upper, lowerMove.lower, 2);
  assert.equal(tiyong.tiPosition, "upper");
});

check("体用五类关系与互变体用身份保持", () => {
  const cases = [
    ["用生体", relationOf("火", "木")],
    ["体生用", relationOf("木", "火")],
    ["体克用", relationOf("金", "木")],
    ["用克体", relationOf("木", "金")],
    ["体用比和", relationOf("金", "金")]
  ];
  for (const [expected, actual] of cases) assert.equal(actual, expected);

  const reading = mustDivine(numberInput({ n1: "2", n2: "6", n3: "2" }));
  assert.equal(reading.analysis.tiYong.ti.name, "兑");
  assert.equal(reading.hu.fullName, "风火家人");
  assert.equal(reading.bian.fullName, "泽地萃");
  assert.equal(reading.analysis.tiYong.ti.name, "兑");
  assert.equal(reading.change.huUpper.name, reading.hu.upper.name);
});

check("春夏秋冬四季末旺衰真实影响结论", () => {
  assert.equal(seasonFromLunarMonth(1), "春");
  assert.equal(seasonFromLunarMonth(4), "夏");
  assert.equal(seasonFromLunarMonth(7), "秋");
  assert.equal(seasonFromLunarMonth(10), "冬");
  assert.equal(seasonFromLunarMonth(3), "四季末");
  assert.equal(wangShuaiOf("木", "春"), "旺");
  assert.equal(wangShuaiOf("火", "夏"), "旺");
  assert.equal(wangShuaiOf("金", "秋"), "旺");
  assert.equal(wangShuaiOf("水", "冬"), "旺");
  assert.equal(wangShuaiOf("土", "四季末"), "旺");
  assert.equal(strengthOf("金", 1).state, "囚");

  const spring = mustDivine(numberInput({
    n1: "1", n2: "5", n3: "2",
    year: 2026, month: 2, day: 20, hour: 10,
    topic: "career", question: "职责能否推进"
  }));
  const autumn = mustDivine(numberInput({
    n1: "1", n2: "5", n3: "2",
    year: 2026, month: 9, day: 10, hour: 10,
    topic: "career", question: "职责能否推进"
  }));
  assert.equal(spring.analysis.tiYong.relation, autumn.analysis.tiYong.relation);
  assert.notEqual(spring.analysis.tiStrength.state, autumn.analysis.tiStrength.state);
  assert.notEqual(spring.analysis.trendScore, autumn.analysis.trendScore);
  assert.notEqual(reportPlainText(spring.report), reportPlainText(autumn.report));

  const weakKe = mustDivine(numberInput({
    n1: "1", n2: "5", n3: "2",
    year: 2026, month: 2, day: 20, hour: 10,
    topic: "career", question: "职责能否推进"
  }));
  if (weakKe.analysis.tiYong.relation === "体克用" && ["囚", "死"].includes(weakKe.analysis.tiStrength.state)) {
    assert.notEqual(weakKe.analysis.trend, "较顺");
    assert.match(reportPlainText(weakKe.report), /囚|死|不能据此直接看作顺利|打折/);
  }
});

check("报告确定性、主题隔离、跨章不重复、零 AI 依赖", () => {
  const a = mustDivine(timeInput());
  const b = mustDivine(timeInput());
  assert.equal(JSON.stringify(a), JSON.stringify(b));

  const career = mustDivine(numberInput({ n1: "3", n2: "8", n3: "4", topic: "career", question: "岗位能否推进" }));
  const love = mustDivine(numberInput({ n1: "3", n2: "8", n3: "4", topic: "love", question: "对方是否回应" }));
  const moved = mustDivine(numberInput({ n1: "3", n2: "8", n3: "1", topic: "career", question: "岗位能否推进" }));
  assert.notEqual(reportPlainText(career.report), reportPlainText(love.report));
  assert.notEqual(career.analysis.tiYong.ti.name + career.movingLine, moved.analysis.tiYong.ti.name + moved.movingLine);
  assert.notEqual(reportPlainText(career.report), reportPlainText(moved.report));

  const careerText = reportPlainText(career.report);
  for (const word of ["感情", "婚姻", "健康"]) {
    assert.equal(careerText.includes(word), false, `问事业不应出现${word}`);
  }
  assert.equal(career.report.chapters.length, 6);
  assert.deepEqual(career.report.chapters.map((item) => item.title), ["起卦信息", "卦象总览", "体用分析", "卦象变化", "事项分析", "综合判断"]);
  assert.equal(careerText.includes("核心结论"), false);
  assert.equal(careerText.includes("注意事项"), false);

  const sentences = career.report.chapters.flatMap((chapter) => chapter.paragraphs);
  assert.equal(new Set(sentences).size, sentences.length);

  const record = { id: "t", savedAt: "now", reading: career };
  assert.equal(verifyRecord(record, mustDivine(numberInput({ n1: "3", n2: "8", n3: "4", topic: "career", question: "岗位能否推进" }))), true);

  const roots = [
    "src/lib/meihua",
    "src/pages/divination/meihua",
    "src/scripts/meihua-app.ts",
    "src/styles/meihua.css"
  ];
  const banned = [/openai/i, /anthropic/i, /chatgpt/i, /gpt-4/i, /claude/i, /gemini/i, /llm/i, /大模型/, /openai\.com/, /api\.x\.ai/];
  for (const root of roots) {
    let files = [];
    try {
      files = statSync(root).isDirectory() ? walk(root) : [root];
    } catch {
      continue;
    }
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const pattern of banned) {
        assert.equal(pattern.test(text), false, `${file} 含有 AI 依赖痕迹 ${pattern}`);
      }
    }
  }
});

check("教学示例：年支三、月二、日五、时四", () => {
  const upper = remainderEight(3n + 2n + 5n);
  const lower = remainderEight(3n + 2n + 5n + 4n);
  const moving = remainderSix(3n + 2n + 5n + 4n);
  assert.equal(upper, 2);
  assert.equal(lower, 6);
  assert.equal(moving, 2);
  const change = buildHexagramChange("dui", "kan", 2);
  assert.equal(change.hu.fullName, "风火家人");
  assert.equal(change.bian.fullName, "泽地萃");
});

if (failures.length) {
  console.error(`\n${failures.length} 项失败`);
  process.exit(1);
}
console.log("\n梅花易数引擎测试全部通过");
