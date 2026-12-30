import type {
  GanzhiRelation,
  HiddenStem,
  PillarKey,
  TenGodName,
  TenGodStat,
  WuXing,
  WuXingCount,
  YinYang
} from "./types";

export const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
export const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;

export const STEM_META: Record<string, { yinyang: YinYang; element: WuXing; elementName: string }> = {
  甲: { yinyang: "yang", element: "wood", elementName: "木" },
  乙: { yinyang: "yin", element: "wood", elementName: "木" },
  丙: { yinyang: "yang", element: "fire", elementName: "火" },
  丁: { yinyang: "yin", element: "fire", elementName: "火" },
  戊: { yinyang: "yang", element: "earth", elementName: "土" },
  己: { yinyang: "yin", element: "earth", elementName: "土" },
  庚: { yinyang: "yang", element: "metal", elementName: "金" },
  辛: { yinyang: "yin", element: "metal", elementName: "金" },
  壬: { yinyang: "yang", element: "water", elementName: "水" },
  癸: { yinyang: "yin", element: "water", elementName: "水" }
};

export const BRANCH_META: Record<string, { yinyang: YinYang; element: WuXing; elementName: string }> = {
  子: { yinyang: "yang", element: "water", elementName: "水" },
  丑: { yinyang: "yin", element: "earth", elementName: "土" },
  寅: { yinyang: "yang", element: "wood", elementName: "木" },
  卯: { yinyang: "yin", element: "wood", elementName: "木" },
  辰: { yinyang: "yang", element: "earth", elementName: "土" },
  巳: { yinyang: "yin", element: "fire", elementName: "火" },
  午: { yinyang: "yang", element: "fire", elementName: "火" },
  未: { yinyang: "yin", element: "earth", elementName: "土" },
  申: { yinyang: "yang", element: "metal", elementName: "金" },
  酉: { yinyang: "yin", element: "metal", elementName: "金" },
  戌: { yinyang: "yang", element: "earth", elementName: "土" },
  亥: { yinyang: "yin", element: "water", elementName: "水" }
};

export const HIDDEN_STEMS: Record<string, Array<{ stem: string; role: HiddenStem["role"] }>> = {
  子: [{ stem: "癸", role: "本气" }],
  丑: [
    { stem: "己", role: "本气" },
    { stem: "癸", role: "中气" },
    { stem: "辛", role: "余气" }
  ],
  寅: [
    { stem: "甲", role: "本气" },
    { stem: "丙", role: "中气" },
    { stem: "戊", role: "余气" }
  ],
  卯: [{ stem: "乙", role: "本气" }],
  辰: [
    { stem: "戊", role: "本气" },
    { stem: "乙", role: "中气" },
    { stem: "癸", role: "余气" }
  ],
  巳: [
    { stem: "丙", role: "本气" },
    { stem: "庚", role: "中气" },
    { stem: "戊", role: "余气" }
  ],
  午: [
    { stem: "丁", role: "本气" },
    { stem: "己", role: "中气" }
  ],
  未: [
    { stem: "己", role: "本气" },
    { stem: "丁", role: "中气" },
    { stem: "乙", role: "余气" }
  ],
  申: [
    { stem: "庚", role: "本气" },
    { stem: "壬", role: "中气" },
    { stem: "戊", role: "余气" }
  ],
  酉: [{ stem: "辛", role: "本气" }],
  戌: [
    { stem: "戊", role: "本气" },
    { stem: "辛", role: "中气" },
    { stem: "丁", role: "余气" }
  ],
  亥: [
    { stem: "壬", role: "本气" },
    { stem: "甲", role: "中气" }
  ]
};

export const NAYIN_TABLE: Record<string, string> = {
  甲子: "海中金", 乙丑: "海中金",
  丙寅: "炉中火", 丁卯: "炉中火",
  戊辰: "大林木", 己巳: "大林木",
  庚午: "路旁土", 辛未: "路旁土",
  壬申: "剑锋金", 癸酉: "剑锋金",
  甲戌: "山头火", 乙亥: "山头火",
  丙子: "涧下水", 丁丑: "涧下水",
  戊寅: "城头土", 己卯: "城头土",
  庚辰: "白蜡金", 辛巳: "白蜡金",
  壬午: "杨柳木", 癸未: "杨柳木",
  甲申: "泉中水", 乙酉: "泉中水",
  丙戌: "屋上土", 丁亥: "屋上土",
  戊子: "霹雳火", 己丑: "霹雳火",
  庚寅: "松柏木", 辛卯: "松柏木",
  壬辰: "长流水", 癸巳: "长流水",
  甲午: "砂中金", 乙未: "砂中金",
  丙申: "山下火", 丁酉: "山下火",
  戊戌: "平地木", 己亥: "平地木",
  庚子: "壁上土", 辛丑: "壁上土",
  壬寅: "金箔金", 癸卯: "金箔金",
  甲辰: "覆灯火", 乙巳: "覆灯火",
  丙午: "天河水", 丁未: "天河水",
  戊申: "大驿土", 己酉: "大驿土",
  庚戌: "钗钏金", 辛亥: "钗钏金",
  壬子: "桑柘木", 癸丑: "桑柘木",
  甲寅: "大溪水", 乙卯: "大溪水",
  丙辰: "沙中土", 丁巳: "沙中土",
  戊午: "天上火", 己未: "天上火",
  庚申: "石榴木", 辛酉: "石榴木",
  壬戌: "大海水", 癸亥: "大海水"
};

export const WUXING_META: Record<WuXing, { name: string; color: string; generate: WuXing; restrain: WuXing }> = {
  wood: { name: "木", color: "#5fa886", generate: "fire", restrain: "earth" },
  fire: { name: "火", color: "#c96a5b", generate: "earth", restrain: "metal" },
  earth: { name: "土", color: "#c6a361", generate: "metal", restrain: "water" },
  metal: { name: "金", color: "#dcd6c8", generate: "water", restrain: "wood" },
  water: { name: "水", color: "#5d8ec2", generate: "wood", restrain: "fire" }
};

export const SHICHEN_LIST = [
  { id: "zi", name: "子时", range: "23:00–00:59", branch: "子" },
  { id: "chou", name: "丑时", range: "01:00–02:59", branch: "丑" },
  { id: "yin", name: "寅时", range: "03:00–04:59", branch: "寅" },
  { id: "mao", name: "卯时", range: "05:00–06:59", branch: "卯" },
  { id: "chen", name: "辰时", range: "07:00–08:59", branch: "辰" },
  { id: "si", name: "巳时", range: "09:00–10:59", branch: "巳" },
  { id: "wu", name: "午时", range: "11:00–12:59", branch: "午" },
  { id: "wei", name: "未时", range: "13:00–14:59", branch: "未" },
  { id: "shen", name: "申时", range: "15:00–16:59", branch: "申" },
  { id: "you", name: "酉时", range: "17:00–18:59", branch: "酉" },
  { id: "xu", name: "戌时", range: "19:00–20:59", branch: "戌" },
  { id: "hai", name: "亥时", range: "21:00–22:59", branch: "亥" }
] as const;

export const TEN_GOD_NAMES: Array<Exclude<TenGodName, "日主">> = [
  "比肩", "劫财", "食神", "伤官", "正财", "偏财", "正官", "七杀", "正印", "偏印"
];

const GENERATE: Record<WuXing, WuXing> = {
  wood: "fire",
  fire: "earth",
  earth: "metal",
  metal: "water",
  water: "wood"
};

const RESTRAIN: Record<WuXing, WuXing> = {
  wood: "earth",
  fire: "metal",
  earth: "water",
  metal: "wood",
  water: "fire"
};

const STEM_HE = [["甲", "己"], ["乙", "庚"], ["丙", "辛"], ["丁", "壬"], ["戊", "癸"]];
const STEM_CHONG = [["甲", "庚"], ["乙", "辛"], ["丙", "壬"], ["丁", "癸"]];
const BRANCH_HE = [["子", "丑"], ["寅", "亥"], ["卯", "戌"], ["辰", "酉"], ["巳", "申"], ["午", "未"]];
const BRANCH_CHONG = [["子", "午"], ["丑", "未"], ["寅", "申"], ["卯", "酉"], ["辰", "戌"], ["巳", "亥"]];
const BRANCH_HAI = [["子", "未"], ["丑", "午"], ["寅", "巳"], ["卯", "辰"], ["申", "亥"], ["酉", "戌"]];
const BRANCH_PO = [["子", "酉"], ["卯", "午"], ["辰", "丑"], ["未", "戌"], ["寅", "亥"], ["巳", "申"]];
const BRANCH_XING_GROUPS = [
  ["寅", "巳", "申"],
  ["丑", "戌", "未"],
  ["子", "卯"]
];
const BRANCH_SELF_XING = ["辰", "午", "酉", "亥"];
const BRANCH_SANHE = [
  ["申", "子", "辰"],
  ["亥", "卯", "未"],
  ["寅", "午", "戌"],
  ["巳", "酉", "丑"]
];
const BRANCH_SANHUI = [
  ["寅", "卯", "辰"],
  ["巳", "午", "未"],
  ["申", "酉", "戌"],
  ["亥", "子", "丑"]
];

export function jiaziTable() {
  return Array.from({ length: 60 }, (_, index) => {
    const stem = STEMS[index % 10];
    const branch = BRANCHES[index % 12];
    return {
      index,
      stem,
      branch,
      ganzhi: `${stem}${branch}`,
      nayin: NAYIN_TABLE[`${stem}${branch}`]
    };
  });
}

export function getNayin(stem: string, branch: string) {
  return NAYIN_TABLE[`${stem}${branch}`] || "";
}

export function isValidJiazi(stem: string, branch: string) {
  const stemIndex = STEMS.indexOf(stem as (typeof STEMS)[number]);
  const branchIndex = BRANCHES.indexOf(branch as (typeof BRANCHES)[number]);
  if (stemIndex < 0 || branchIndex < 0) return false;
  return stemIndex % 2 === branchIndex % 2;
}

export function isLeapYear(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInSolarMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

export function validateSolarDate(year: number, month: number, day: number) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return { ok: false, message: "公历日期必须为整数。" };
  }
  if (year < 1901 || year > 2099) {
    return { ok: false, message: "公历年份超出本模块可校验范围（1901–2099）。" };
  }
  if (month < 1 || month > 12) {
    return { ok: false, message: "公历月份须在 1 至 12 之间。" };
  }
  const maxDay = daysInSolarMonth(year, month);
  if (day < 1 || day > maxDay) {
    return { ok: false, message: `公历 ${year} 年 ${month} 月没有 ${day} 日。` };
  }
  return { ok: true, message: "" };
}

export function tenGod(dayStem: string, otherStem: string): TenGodName | "未知" {
  const day = STEM_META[dayStem];
  const other = STEM_META[otherStem];
  if (!day || !other) return "未知";
  if (dayStem === otherStem) return "比肩";
  const samePolarity = day.yinyang === other.yinyang;
  if (day.element === other.element) return samePolarity ? "比肩" : "劫财";
  if (GENERATE[day.element] === other.element) return samePolarity ? "食神" : "伤官";
  if (RESTRAIN[day.element] === other.element) return samePolarity ? "偏财" : "正财";
  if (RESTRAIN[other.element] === day.element) return samePolarity ? "七杀" : "正官";
  if (GENERATE[other.element] === day.element) return samePolarity ? "偏印" : "正印";
  return "未知";
}

export function hiddenStemsOf(branch: string, dayStem: string | null): HiddenStem[] {
  const items = HIDDEN_STEMS[branch] || [];
  return items.map((item) => ({
    stem: item.stem,
    role: item.role,
    tenGod: dayStem ? tenGod(dayStem, item.stem) : "未知"
  }));
}

export function mainHiddenStem(branch: string) {
  return HIDDEN_STEMS[branch]?.[0]?.stem || "";
}

type VisiblePillar = {
  key: PillarKey;
  label: string;
  stem: string;
  branch: string;
};

export function countWuXing(pillars: Array<VisiblePillar | null | undefined>): WuXingCount[] {
  const visible = pillars.filter((item): item is VisiblePillar => Boolean(item && item.stem && item.branch));
  const counts: Record<WuXing, { count: number; sources: string[] }> = {
    wood: { count: 0, sources: [] },
    fire: { count: 0, sources: [] },
    earth: { count: 0, sources: [] },
    metal: { count: 0, sources: [] },
    water: { count: 0, sources: [] }
  };

  visible.forEach((pillar) => {
    const stemMeta = STEM_META[pillar.stem];
    const branchMeta = BRANCH_META[pillar.branch];
    if (stemMeta) {
      counts[stemMeta.element].count += 1;
      counts[stemMeta.element].sources.push(`${pillar.label}天干${pillar.stem}`);
    }
    if (branchMeta) {
      counts[branchMeta.element].count += 1;
      counts[branchMeta.element].sources.push(`${pillar.label}地支${pillar.branch}`);
    }
  });

  return (Object.keys(WUXING_META) as WuXing[]).map((key) => {
    const meta = WUXING_META[key];
    const generatedBy = (Object.keys(GENERATE) as WuXing[]).find((item) => GENERATE[item] === key);
    const restrainedBy = (Object.keys(RESTRAIN) as WuXing[]).find((item) => RESTRAIN[item] === key);
    return {
      key,
      name: meta.name,
      count: counts[key].count,
      color: meta.color,
      sources: counts[key].sources,
      generate: `${meta.name}生${WUXING_META[meta.generate].name}`,
      restrain: `${meta.name}克${WUXING_META[meta.restrain].name}`,
      generatedBy: generatedBy ? `${WUXING_META[generatedBy].name}生${meta.name}` : "",
      restrainedBy: restrainedBy ? `${WUXING_META[restrainedBy].name}克${meta.name}` : ""
    };
  });
}

function pairHit(pairs: string[][], a: string, b: string) {
  return pairs.some(([left, right]) => (left === a && right === b) || (left === b && right === a));
}

export function analyzeRelations(pillars: Array<VisiblePillar | null | undefined>): GanzhiRelation[] {
  const visible = pillars.filter((item): item is VisiblePillar => Boolean(item && item.stem && item.branch));
  const relations: GanzhiRelation[] = [];

  for (let i = 0; i < visible.length; i += 1) {
    for (let j = i + 1; j < visible.length; j += 1) {
      const left = visible[i];
      const right = visible[j];
      if (pairHit(STEM_HE, left.stem, right.stem)) {
        relations.push({
          type: "合",
          scope: "天干",
          members: [left.stem, right.stem],
          pillars: [left.label, right.label],
          detail: `${left.label}${left.stem}与${right.label}${right.stem}构成天干五合。`
        });
      }
      if (pairHit(STEM_CHONG, left.stem, right.stem)) {
        relations.push({
          type: "冲",
          scope: "天干",
          members: [left.stem, right.stem],
          pillars: [left.label, right.label],
          detail: `${left.label}${left.stem}与${right.label}${right.stem}构成天干相冲。`
        });
      }
      if (pairHit(BRANCH_HE, left.branch, right.branch)) {
        relations.push({
          type: "合",
          scope: "地支",
          members: [left.branch, right.branch],
          pillars: [left.label, right.label],
          detail: `${left.label}${left.branch}与${right.label}${right.branch}构成地支六合。`
        });
      }
      if (pairHit(BRANCH_CHONG, left.branch, right.branch)) {
        relations.push({
          type: "冲",
          scope: "地支",
          members: [left.branch, right.branch],
          pillars: [left.label, right.label],
          detail: `${left.label}${left.branch}与${right.label}${right.branch}构成地支六冲。`
        });
      }
      if (pairHit(BRANCH_HAI, left.branch, right.branch)) {
        relations.push({
          type: "害",
          scope: "地支",
          members: [left.branch, right.branch],
          pillars: [left.label, right.label],
          detail: `${left.label}${left.branch}与${right.label}${right.branch}构成地支六害。`
        });
      }
      if (pairHit(BRANCH_PO, left.branch, right.branch)) {
        relations.push({
          type: "破",
          scope: "地支",
          members: [left.branch, right.branch],
          pillars: [left.label, right.label],
          detail: `${left.label}${left.branch}与${right.label}${right.branch}构成地支相破。`
        });
      }
      if (
        (left.branch === "子" && right.branch === "卯") ||
        (left.branch === "卯" && right.branch === "子")
      ) {
        relations.push({
          type: "刑",
          scope: "地支",
          members: [left.branch, right.branch],
          pillars: [left.label, right.label],
          detail: `${left.label}${left.branch}与${right.label}${right.branch}构成子卯相刑。`
        });
      }
      if (left.branch === right.branch && BRANCH_SELF_XING.includes(left.branch)) {
        relations.push({
          type: "刑",
          scope: "地支",
          members: [left.branch, right.branch],
          pillars: [left.label, right.label],
          detail: `${left.label}与${right.label}同见${left.branch}，构成自刑。`
        });
      }
    }
  }

  const branches = visible.map((item) => item.branch);
  BRANCH_XING_GROUPS.forEach((group) => {
    if (group.length === 3 && group.every((item) => branches.includes(item))) {
      relations.push({
        type: "刑",
        scope: "地支",
        members: group,
        pillars: visible.filter((item) => group.includes(item.branch)).map((item) => item.label),
        detail: `命盘地支见${group.join("、")}，构成三刑。`
      });
    }
  });
  BRANCH_SANHE.forEach((group) => {
    const hit = group.filter((item) => branches.includes(item));
    if (hit.length >= 2) {
      relations.push({
        type: hit.length === 3 ? "三合" : "合",
        scope: "地支",
        members: hit,
        pillars: visible.filter((item) => hit.includes(item.branch)).map((item) => item.label),
        detail: hit.length === 3
          ? `命盘地支成${group.join("")}三合。`
          : `命盘地支见${hit.join("、")}，为${group.join("")}三合中的半合或拱合，是否成化仍待旺衰规则确认。`
      });
    }
  });
  BRANCH_SANHUI.forEach((group) => {
    if (group.every((item) => branches.includes(item))) {
      relations.push({
        type: "会",
        scope: "地支",
        members: group,
        pillars: visible.filter((item) => group.includes(item.branch)).map((item) => item.label),
        detail: `命盘地支成${group.join("")}三会。`
      });
    }
  });

  return relations;
}

export function collectTenGods(
  dayStem: string,
  pillars: Array<(VisiblePillar & { hiddenStems: HiddenStem[] }) | null | undefined>
): TenGodStat[] {
  const visible = pillars.filter((item): item is VisiblePillar & { hiddenStems: HiddenStem[] } => Boolean(item));
  return TEN_GOD_NAMES.map((name) => {
    const positions: string[] = [];
    visible.forEach((pillar) => {
      if (pillar.key !== "day" && tenGod(dayStem, pillar.stem) === name) {
        positions.push(`${pillar.label}天干${pillar.stem}`);
      }
      pillar.hiddenStems.forEach((hidden) => {
        if (hidden.tenGod === name) positions.push(`${pillar.label}藏干${hidden.stem}`);
      });
    });
    return {
      name,
      count: positions.length,
      positions,
      combinations: [],
      relationToDayMaster: relationText(name)
    };
  }).map((stat, _, list) => ({
    ...stat,
    combinations: combinationText(stat.name, list)
  }));
}

function relationText(name: Exclude<TenGodName, "日主">) {
  const map: Record<Exclude<TenGodName, "日主">, string> = {
    比肩: "与日主同类同阴阳，传统上主同气并肩。",
    劫财: "与日主同类异阴阳，传统上主分夺与竞争。",
    食神: "日主所生且阴阳相同，传统上主泄秀与生发。",
    伤官: "日主所生且阴阳相异，传统上主才华外露与不受拘束。",
    偏财: "日主所克且阴阳相同，传统上主流动之财。",
    正财: "日主所克且阴阳相异，传统上主稳定之财。",
    七杀: "克制日主且阴阳相同，传统上主压力与裁制。",
    正官: "克制日主且阴阳相异，传统上主规范与约束。",
    偏印: "生日主且阴阳相同，传统上主偏荫与独特领悟。",
    正印: "生日主且阴阳相异，传统上主生扶与庇护。"
  };
  return map[name];
}

function combinationText(name: Exclude<TenGodName, "日主">, list: TenGodStat[]) {
  const countOf = (target: Exclude<TenGodName, "日主">) => list.find((item) => item.name === target)?.count || 0;
  const notes: string[] = [];
  if ((name === "正官" || name === "七杀") && countOf("正官") > 0 && countOf("七杀") > 0) {
    notes.push("官杀并见，传统上需再辨清浊与制化，本模块不作成败判断。");
  }
  if ((name === "食神" || name === "伤官") && countOf("食神") > 0 && countOf("伤官") > 0) {
    notes.push("食伤并见，传统上同属日主所生，具体喜忌待旺衰规则确认。");
  }
  if ((name === "正印" || name === "偏印") && (countOf("食神") > 0 || countOf("伤官") > 0) && name.includes("印")) {
    notes.push("印星与食伤同现时，传统上需观察是否形成克泄交错，此处只记录同现事实。");
  }
  if ((name === "正财" || name === "偏财") && (countOf("比肩") > 0 || countOf("劫财") > 0)) {
    notes.push("财星与比劫同现，传统上有分财之说，是否构成具体组合仍待格局规则确认。");
  }
  return notes;
}

export function shichenById(id: string) {
  return SHICHEN_LIST.find((item) => item.id === id) || null;
}

export function formatShichen(id: string, hourUnknown: boolean) {
  if (hourUnknown) return "时辰不详";
  const item = shichenById(id);
  return item ? `${item.name}（${item.range}）` : "未选择";
}
