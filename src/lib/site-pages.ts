export type SiteSectionId = "home" | "study" | "divination" | "library";

export type SitePageLevel = 1 | 2 | 3 | 4 | 5;

export type SitePageMeta = {
  id: string;
  path: string;
  title: string;
  enTitle?: string;
  section: SiteSectionId;
  sectionLabel: string;
  icon: string;
  level: SitePageLevel;
  defaultBackPath: string;
  defaultBackLabel: string;
  browserTitle: string;
  description?: string;
  parentId?: string;
  resultId?: string;
};

export const BRAND_NAME = "YSAME CULTURE";
export const HOME_BROWSER_TITLE = "YSAME CULTURE｜知命而行，观式而为";

export const SECTION_META: Record<
  Exclude<SiteSectionId, "home">,
  { label: string; enTitle: string; path: string; icon: string; theme: "study" | "divination" | "archive" }
> = {
  study: { label: "诸术研修", enTitle: "WISDOM PATH", path: "/study/", icon: "study", theme: "study" },
  divination: { label: "观星演命", enTitle: "CELESTIAL ORACLE", path: "/divination/", icon: "divination", theme: "divination" },
  library: { label: "术数典籍", enTitle: "ANCIENT ARCHIVE", path: "/library/", icon: "library", theme: "archive" }
};

export function browserTitleFor(page: Pick<SitePageMeta, "title" | "section" | "level" | "sectionLabel">): string {
  if (page.section === "home" || page.level === 1) return HOME_BROWSER_TITLE;
  if (page.level === 2) return `${page.title}｜${BRAND_NAME}`;
  return `${page.title}｜${page.sectionLabel}｜${BRAND_NAME}`;
}

function page(meta: Omit<SitePageMeta, "browserTitle" | "sectionLabel"> & { sectionLabel?: string }): SitePageMeta {
  const sectionLabel =
    meta.sectionLabel ?? (meta.section === "home" ? BRAND_NAME : SECTION_META[meta.section].label);
  const full = { ...meta, sectionLabel, browserTitle: "" };
  full.browserTitle = browserTitleFor(full);
  return full;
}

export const SITE_PAGES: Record<string, SitePageMeta> = {
  home: page({
    id: "home",
    path: "/",
    title: BRAND_NAME,
    enTitle: "YSAME CULTURE",
    section: "home",
    icon: "home",
    level: 1,
    defaultBackPath: "/",
    defaultBackLabel: "",
    description: "知命而行，观式而为"
  }),
  study: page({
    id: "study",
    path: "/study/",
    title: "诸术研修",
    enTitle: "WISDOM PATH",
    section: "study",
    icon: "study",
    level: 2,
    defaultBackPath: "/",
    defaultBackLabel: "返回首页",
    description: "系统研习传统易学与术数方法。",
    parentId: "home"
  }),
  "study-zhouyi": page({
    id: "study-zhouyi",
    path: "/study/zhouyi/",
    title: "周易研习课",
    enTitle: "ZHOUYI STUDY",
    section: "study",
    icon: "zhouyi",
    level: 3,
    defaultBackPath: "/study/",
    defaultBackLabel: "返回诸术研修",
    description: "从易学基础到传统术数综合研习。",
    parentId: "study"
  }),
  "study-catalog": page({
    id: "study-catalog",
    path: "/study/zhouyi/catalog/",
    title: "课程目录",
    enTitle: "CURRICULUM",
    section: "study",
    icon: "catalog",
    level: 3,
    defaultBackPath: "/study/",
    defaultBackLabel: "返回诸术研修",
    description: "按八阶段查阅全部课时。",
    parentId: "study"
  }),
  "study-stage": page({
    id: "study-stage",
    path: "/study/zhouyi/stage/",
    title: "课程阶段",
    enTitle: "STAGE",
    section: "study",
    icon: "stage",
    level: 4,
    defaultBackPath: "/study/zhouyi/catalog/",
    defaultBackLabel: "返回课程目录",
    parentId: "study-catalog"
  }),
  "study-lesson": page({
    id: "study-lesson",
    path: "/study/zhouyi/lesson/",
    title: "课时学习",
    enTitle: "LESSON",
    section: "study",
    icon: "lesson",
    level: 5,
    defaultBackPath: "/study/zhouyi/catalog/",
    defaultBackLabel: "返回课程目录",
    parentId: "study-stage"
  }),
  "study-exams": page({
    id: "study-exams",
    path: "/study/zhouyi/exams/",
    title: "考核题库",
    enTitle: "EXAM BANK",
    section: "study",
    icon: "exams",
    level: 3,
    defaultBackPath: "/study/",
    defaultBackLabel: "返回诸术研修",
    description: "阶段考试与专项考核均可自由进入。",
    parentId: "study"
  }),
  "study-exam": page({
    id: "study-exam",
    path: "/study/zhouyi/exams/",
    title: "专项考核",
    enTitle: "EXAM",
    section: "study",
    icon: "exam",
    level: 4,
    defaultBackPath: "/study/zhouyi/exams/",
    defaultBackLabel: "返回考核题库",
    parentId: "study-exams"
  }),
  "study-bookmarks": page({
    id: "study-bookmarks",
    path: "/study/zhouyi/bookmarks/",
    title: "我的收藏",
    enTitle: "BOOKMARKS",
    section: "study",
    icon: "bookmarks",
    level: 3,
    defaultBackPath: "/study/",
    defaultBackLabel: "返回诸术研修",
    description: "再次打开已收藏的课时。",
    parentId: "study"
  }),
  "study-records": page({
    id: "study-records",
    path: "/study/zhouyi/records/",
    title: "学习记录",
    enTitle: "RECORDS",
    section: "study",
    icon: "records",
    level: 3,
    defaultBackPath: "/study/",
    defaultBackLabel: "返回诸术研修",
    description: "查看阅读进度与考试成绩。",
    parentId: "study"
  }),
  "study-wrong": page({
    id: "study-wrong",
    path: "/study/zhouyi/wrong/",
    title: "错题本",
    enTitle: "WRONG QUESTIONS",
    section: "study",
    icon: "wrong",
    level: 3,
    defaultBackPath: "/study/",
    defaultBackLabel: "返回诸术研修",
    description: "按阶段和课程复习错题。",
    parentId: "study"
  }),
  divination: page({
    id: "divination",
    path: "/divination/",
    title: "观星演命",
    enTitle: "CELESTIAL ORACLE",
    section: "divination",
    icon: "divination",
    level: 2,
    defaultBackPath: "/",
    defaultBackLabel: "返回首页",
    description: "循传统术数之理，探天地运行之机。",
    parentId: "home"
  }),
  bazi: page({
    id: "bazi",
    path: "/divination/bazi/",
    title: "八字命理",
    enTitle: "BAZI · FOUR PILLARS",
    section: "divination",
    icon: "bazi",
    level: 4,
    defaultBackPath: "/divination/",
    defaultBackLabel: "返回观星演命",
    description: "填写出生资料，生成个人八字命盘。",
    parentId: "divination",
    resultId: "bazi-result"
  }),
  "bazi-result": page({
    id: "bazi-result",
    path: "/divination/bazi/",
    title: "八字命理测算结果",
    enTitle: "BAZI CHART",
    section: "divination",
    icon: "bazi",
    level: 5,
    defaultBackPath: "/divination/bazi/",
    defaultBackLabel: "返回八字命理",
    parentId: "bazi"
  }),
  liuyao: page({
    id: "liuyao",
    path: "/divination/liuyao/",
    title: "六爻预测",
    enTitle: "LIUYAO · SIX LINES",
    section: "divination",
    icon: "liuyao",
    level: 4,
    defaultBackPath: "/divination/",
    defaultBackLabel: "返回观星演命",
    description: "选择起卦方式，完成六爻后再填写主题。",
    parentId: "divination",
    resultId: "liuyao-result"
  }),
  "liuyao-result": page({
    id: "liuyao-result",
    path: "/divination/liuyao/",
    title: "六爻预测测算结果",
    enTitle: "LIUYAO READING",
    section: "divination",
    icon: "liuyao",
    level: 5,
    defaultBackPath: "/divination/liuyao/",
    defaultBackLabel: "返回六爻预测",
    parentId: "liuyao"
  }),
  meihua: page({
    id: "meihua",
    path: "/divination/meihua/",
    title: "梅花易数",
    enTitle: "MEIHUA · PLUM BLOSSOM YI",
    section: "divination",
    icon: "meihua",
    level: 4,
    defaultBackPath: "/divination/",
    defaultBackLabel: "返回观星演命",
    description: "选择起卦方式，填写相关信息后开始测算。",
    parentId: "divination",
    resultId: "meihua-result"
  }),
  "meihua-result": page({
    id: "meihua-result",
    path: "/divination/meihua/",
    title: "梅花易数测算结果",
    enTitle: "MEIHUA READING",
    section: "divination",
    icon: "meihua",
    level: 5,
    defaultBackPath: "/divination/meihua/",
    defaultBackLabel: "返回梅花易数",
    parentId: "meihua"
  }),
  ziwei: page({
    id: "ziwei",
    path: "/divination/ziwei/",
    title: "紫微斗数",
    enTitle: "ZIWEI · TWELVE PALACES",
    section: "divination",
    icon: "ziwei",
    level: 4,
    defaultBackPath: "/divination/",
    defaultBackLabel: "返回观星演命",
    description: "填写出生资料，排出十二宫星盘。",
    parentId: "divination",
    resultId: "ziwei-result"
  }),
  "ziwei-result": page({
    id: "ziwei-result",
    path: "/divination/ziwei/",
    title: "紫微斗数测算结果",
    enTitle: "ZIWEI CHART",
    section: "divination",
    icon: "ziwei",
    level: 5,
    defaultBackPath: "/divination/ziwei/",
    defaultBackLabel: "返回紫微斗数",
    parentId: "ziwei"
  }),
  "ziwei-unknown": page({
    id: "ziwei-unknown",
    path: "/divination/ziwei/",
    title: "紫微斗数时辰不详",
    enTitle: "HOUR UNKNOWN",
    section: "divination",
    icon: "ziwei",
    level: 5,
    defaultBackPath: "/divination/ziwei/",
    defaultBackLabel: "返回紫微斗数",
    parentId: "ziwei"
  }),
  qimen: page({
    id: "qimen",
    path: "/divination/qimen/",
    title: "奇门遁甲",
    enTitle: "QIMEN · NINE PALACES",
    section: "divination",
    icon: "qimen",
    level: 4,
    defaultBackPath: "/divination/",
    defaultBackLabel: "返回观星演命",
    description: "按时家转盘与拆补法排出九宫局盘。",
    parentId: "divination",
    resultId: "qimen-result"
  }),
  "qimen-result": page({
    id: "qimen-result",
    path: "/divination/qimen/",
    title: "奇门遁甲测算结果",
    enTitle: "QIMEN JU PAN",
    section: "divination",
    icon: "qimen",
    level: 5,
    defaultBackPath: "/divination/qimen/",
    defaultBackLabel: "返回奇门遁甲",
    parentId: "qimen"
  }),
  xiaoliuren: page({
    id: "xiaoliuren",
    path: "/divination/xiaoliuren/",
    title: "小六壬",
    enTitle: "XIAOLIUREN · SIX PALACES",
    section: "divination",
    icon: "xiaoliuren",
    level: 4,
    defaultBackPath: "/divination/",
    defaultBackLabel: "返回观星演命",
    description: "依六宫掌诀起课，判断事情趋向。",
    parentId: "divination",
    resultId: "xiaoliuren-result"
  }),
  "xiaoliuren-result": page({
    id: "xiaoliuren-result",
    path: "/divination/xiaoliuren/",
    title: "小六壬测算结果",
    enTitle: "XIAOLIUREN READING",
    section: "divination",
    icon: "xiaoliuren",
    level: 5,
    defaultBackPath: "/divination/xiaoliuren/",
    defaultBackLabel: "返回小六壬",
    parentId: "xiaoliuren"
  }),
  chenggu: page({
    id: "chenggu",
    path: "/divination/chenggu/",
    title: "称骨算命",
    enTitle: "CHENGGU · BONE WEIGHT",
    section: "divination",
    icon: "chenggu",
    level: 4,
    defaultBackPath: "/divination/",
    defaultBackLabel: "返回观星演命",
    description: "填写出生资料，按通行本查骨重与歌诀。",
    parentId: "divination",
    resultId: "chenggu-result"
  }),
  "chenggu-result": page({
    id: "chenggu-result",
    path: "/divination/chenggu/",
    title: "称骨算命测算结果",
    enTitle: "CHENGGU READING",
    section: "divination",
    icon: "chenggu",
    level: 5,
    defaultBackPath: "/divination/chenggu/",
    defaultBackLabel: "返回称骨算命",
    parentId: "chenggu"
  }),
  daliuren: page({
    id: "daliuren",
    path: "/divination/daliuren/",
    title: "大六壬",
    enTitle: "DALIUREN · FOUR LESSONS",
    section: "divination",
    icon: "daliuren",
    level: 4,
    defaultBackPath: "/divination/",
    defaultBackLabel: "返回观星演命",
    description: "按通行口径起天地盘、四课三传。",
    parentId: "divination",
    resultId: "daliuren-result"
  }),
  "daliuren-result": page({
    id: "daliuren-result",
    path: "/divination/daliuren/",
    title: "大六壬测算结果",
    enTitle: "DALIUREN KE PAN",
    section: "divination",
    icon: "daliuren",
    level: 5,
    defaultBackPath: "/divination/daliuren/",
    defaultBackLabel: "返回大六壬",
    parentId: "daliuren"
  }),
  nayin: page({
    id: "nayin",
    path: "/divination/nayin/",
    title: "纳音论命",
    enTitle: "NAYIN · SIXTY JIAZI",
    section: "divination",
    icon: "nayin",
    level: 4,
    defaultBackPath: "/divination/",
    defaultBackLabel: "返回观星演命",
    description: "按六十甲子查出纳音名称与纳音五行。",
    parentId: "divination",
    resultId: "nayin-result"
  }),
  "nayin-result": page({
    id: "nayin-result",
    path: "/divination/nayin/",
    title: "纳音论命测算结果",
    enTitle: "NAYIN READING",
    section: "divination",
    icon: "nayin",
    level: 5,
    defaultBackPath: "/divination/nayin/",
    defaultBackLabel: "返回纳音论命",
    parentId: "nayin"
  }),
  library: page({
    id: "library",
    path: "/library/",
    title: "术数典籍",
    enTitle: "ANCIENT ARCHIVE",
    section: "library",
    icon: "library",
    level: 2,
    defaultBackPath: "/",
    defaultBackLabel: "返回首页",
    description: "回到原典，了解传统术数的思想源流、理论依据与不同注解。",
    parentId: "home"
  })
};

export function normalizePath(pathname: string): string {
  if (!pathname) return "/";
  const trimmed = pathname.split("?")[0]?.split("#")[0] || "/";
  if (trimmed === "/") return "/";
  return trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
}

export function getSitePage(id: string): SitePageMeta {
  const found = SITE_PAGES[id];
  if (!found) throw new Error(`未知页面配置：${id}`);
  return found;
}

export function resolveSitePage(pathname: string): SitePageMeta {
  const path = normalizePath(pathname);
  if (path === "/") return SITE_PAGES.home;
  if (path === "/study/" || path === "/study/zhouyi/") {
    return path === "/study/" ? SITE_PAGES.study : SITE_PAGES["study-zhouyi"];
  }
  if (path === "/study/zhouyi/catalog/") return SITE_PAGES["study-catalog"];
  if (path.startsWith("/study/zhouyi/stage/")) return SITE_PAGES["study-stage"];
  if (path.startsWith("/study/zhouyi/lesson/")) return SITE_PAGES["study-lesson"];
  if (path === "/study/zhouyi/exams/") return SITE_PAGES["study-exams"];
  if (path.startsWith("/study/zhouyi/exams/")) return SITE_PAGES["study-exam"];
  if (path === "/study/zhouyi/bookmarks/") return SITE_PAGES["study-bookmarks"];
  if (path === "/study/zhouyi/records/") return SITE_PAGES["study-records"];
  if (path === "/study/zhouyi/wrong/") return SITE_PAGES["study-wrong"];
  if (path === "/divination/") return SITE_PAGES.divination;
  if (path === "/library/") return SITE_PAGES.library;

  const art = path.match(/^\/divination\/([^/]+)\/$/);
  if (art && SITE_PAGES[art[1]]) return SITE_PAGES[art[1]];
  return SITE_PAGES.home;
}

export function withPageOverrides(
  base: SitePageMeta,
  overrides: Partial<Pick<SitePageMeta, "title" | "enTitle" | "description" | "defaultBackPath" | "defaultBackLabel" | "path">>
): SitePageMeta {
  const next = { ...base };
  (Object.keys(overrides) as Array<keyof typeof overrides>).forEach((key) => {
    const value = overrides[key];
    if (value != null && value !== "") next[key] = value;
  });
  next.browserTitle = browserTitleFor(next);
  return next;
}

export function resultPageIdFor(pageId: string): string | undefined {
  return SITE_PAGES[pageId]?.resultId;
}

export const DIVINATION_ART_IDS = [
  "bazi",
  "liuyao",
  "meihua",
  "ziwei",
  "qimen",
  "xiaoliuren",
  "chenggu",
  "daliuren",
  "nayin"
] as const;
