/** 周易研习课目录：八阶段、124 课时。全部开放，考试不锁课。 */

export const COURSE_ID = "zhouyi-course";
export const COURSE_TITLE = "周易研习课";
export const COURSE_SUBTITLE = "从易学基础到传统术数综合研习";
export const PASS_SCORE = 80;

export const stages = [
  {
    id: "s1",
    number: "01",
    title: "易学入门",
    goal: "让零基础学习者理解传统易学的基本概念。",
    examIds: ["exam-s1"],
    lessons: [
      { id: "s1-l01", title: "《周易》的起源与发展" },
      { id: "s1-l02", title: "《周易》的基本结构" },
      { id: "s1-l03", title: "阴阳的基本概念" },
      { id: "s1-l04", title: "阴阳的对立与统一" },
      { id: "s1-l05", title: "阴阳的相互依存" },
      { id: "s1-l06", title: "太极与两仪" },
      { id: "s1-l07", title: "四象的形成" },
      { id: "s1-l08", title: "五行的基本属性" },
      { id: "s1-l09", title: "五行相生" },
      { id: "s1-l10", title: "五行相克" },
      { id: "s1-l11", title: "五行相乘与相侮" },
      { id: "s1-l12", title: "河图与洛书" }
    ]
  },
  {
    id: "s2",
    number: "02",
    title: "八卦与六十四卦",
    goal: "掌握八卦结构和六十四卦的基本知识。",
    examIds: ["exam-s2"],
    lessons: [
      { id: "s2-l01", title: "八卦的形成" },
      { id: "s2-l02", title: "阴爻与阳爻" },
      { id: "s2-l03", title: "乾卦" },
      { id: "s2-l04", title: "坤卦" },
      { id: "s2-l05", title: "震卦" },
      { id: "s2-l06", title: "巽卦" },
      { id: "s2-l07", title: "坎卦" },
      { id: "s2-l08", title: "离卦" },
      { id: "s2-l09", title: "艮卦" },
      { id: "s2-l10", title: "兑卦" },
      { id: "s2-l11", title: "先天八卦" },
      { id: "s2-l12", title: "后天八卦" },
      { id: "s2-l13", title: "八卦的方位与五行" },
      { id: "s2-l14", title: "六十四卦的形成" },
      { id: "s2-l15", title: "卦辞、爻辞与象辞" }
    ]
  },
  {
    id: "s3",
    number: "03",
    title: "天干地支与历法",
    goal: "熟练掌握干支及其相互关系。",
    examIds: ["exam-s3"],
    lessons: [
      { id: "s3-l01", title: "十天干的由来" },
      { id: "s3-l02", title: "十天干的阴阳属性" },
      { id: "s3-l03", title: "十天干的五行属性" },
      { id: "s3-l04", title: "十二地支的基本概念" },
      { id: "s3-l05", title: "十二地支的阴阳属性" },
      { id: "s3-l06", title: "十二地支的五行属性" },
      { id: "s3-l07", title: "六十甲子" },
      { id: "s3-l08", title: "地支藏干" },
      { id: "s3-l09", title: "天干五合" },
      { id: "s3-l10", title: "地支六合" },
      { id: "s3-l11", title: "地支三合与三会" },
      { id: "s3-l12", title: "地支六冲" },
      { id: "s3-l13", title: "地支六害与六破" },
      { id: "s3-l14", title: "地支三刑" },
      { id: "s3-l15", title: "十二时辰与二十四节气" }
    ]
  },
  {
    id: "s4",
    number: "04",
    title: "传统术数体系",
    goal: "了解主要传统术数的原理、区别和用途。本阶段是完整通识课程。",
    examIds: ["exam-s4"],
    lessons: [
      { id: "s4-l01", title: "传统术数的概念" },
      { id: "s4-l02", title: "四柱八字的基本原理" },
      { id: "s4-l03", title: "六爻预测的基本原理" },
      { id: "s4-l04", title: "梅花易数的基本原理" },
      { id: "s4-l05", title: "奇门遁甲的基本原理" },
      { id: "s4-l06", title: "紫微斗数的基本原理" },
      { id: "s4-l07", title: "各种术数的理论来源" },
      { id: "s4-l08", title: "各种术数的主要预测对象" },
      { id: "s4-l09", title: "不同术数的分析方法" },
      { id: "s4-l10", title: "传统术数体系之间的关系与区别" }
    ]
  },
  {
    id: "s5",
    number: "05",
    title: "四柱八字命理",
    goal: "掌握完整的八字命理基础，理解每个概念的形成依据。",
    examIds: ["exam-s5"],
    lessons: [
      { id: "s5-l01", title: "四柱八字的形成" },
      { id: "s5-l02", title: "年柱、月柱、日柱、时柱" },
      { id: "s5-l03", title: "八字排盘基础" },
      { id: "s5-l04", title: "日主的概念" },
      { id: "s5-l05", title: "月令与月支" },
      { id: "s5-l06", title: "十神的形成" },
      { id: "s5-l07", title: "比肩与劫财" },
      { id: "s5-l08", title: "食神与伤官" },
      { id: "s5-l09", title: "正财与偏财" },
      { id: "s5-l10", title: "正官与七杀" },
      { id: "s5-l11", title: "正印与偏印" },
      { id: "s5-l12", title: "五行旺衰" },
      { id: "s5-l13", title: "得令、得地与得势" },
      { id: "s5-l14", title: "八字格局" },
      { id: "s5-l15", title: "格局判断" },
      { id: "s5-l16", title: "用神与喜神" },
      { id: "s5-l17", title: "忌神与闲神" },
      { id: "s5-l18", title: "大运与流年" },
      { id: "s5-l19", title: "流月与流日" },
      { id: "s5-l20", title: "八字综合命局分析" }
    ]
  },
  {
    id: "s6",
    number: "06",
    title: "六爻与梅花易数",
    goal: "分别掌握六爻预测与梅花易数两套完整课程，理论不得混用。",
    examIds: ["exam-s6-liuyao", "exam-s6-meihua"],
    branches: [
      {
        id: "s6a",
        title: "六爻课程",
        lessons: [
          { id: "s6a-l01", title: "六爻预测的基本原理" },
          { id: "s6a-l02", title: "起卦方法" },
          { id: "s6a-l03", title: "纳甲基础" },
          { id: "s6a-l04", title: "装卦方法" },
          { id: "s6a-l05", title: "六亲体系" },
          { id: "s6a-l06", title: "六神体系" },
          { id: "s6a-l07", title: "世爻与应爻" },
          { id: "s6a-l08", title: "用神选择" },
          { id: "s6a-l09", title: "月建与日辰" },
          { id: "s6a-l10", title: "动爻与变爻" },
          { id: "s6a-l11", title: "旬空与月破" },
          { id: "s6a-l12", title: "五行生克与旺衰" },
          { id: "s6a-l13", title: "六爻综合判断" }
        ]
      },
      {
        id: "s6b",
        title: "梅花易数课程",
        lessons: [
          { id: "s6b-l01", title: "梅花易数的起源与基本原理" },
          { id: "s6b-l02", title: "八卦取象" },
          { id: "s6b-l03", title: "时间起卦" },
          { id: "s6b-l04", title: "数字起卦" },
          { id: "s6b-l05", title: "外应起卦" },
          { id: "s6b-l06", title: "体卦与用卦" },
          { id: "s6b-l07", title: "互卦与变卦" },
          { id: "s6b-l08", title: "五行生克" },
          { id: "s6b-l09", title: "卦象分析" },
          { id: "s6b-l10", title: "事情判断" },
          { id: "s6b-l11", title: "应期推断" }
        ]
      }
    ],
    lessons: []
  },
  {
    id: "s7",
    number: "07",
    title: "传统经典研读",
    goal: "通过古籍学习传统易学理论，了解不同流派的思想和方法。",
    examIds: ["exam-s7"],
    lessons: [
      { id: "s7-l01", title: "《周易》经文研读" },
      { id: "s7-l02", title: "《系辞传》核心思想" },
      { id: "s7-l03", title: "《说卦传》与八卦取象" },
      { id: "s7-l04", title: "《渊海子平》命理理论" },
      { id: "s7-l05", title: "《三命通会》命理体系" },
      { id: "s7-l06", title: "《滴天髓》理论研读" },
      { id: "s7-l07", title: "《穷通宝鉴》调候理论" },
      { id: "s7-l08", title: "《子平真诠》格局理论" },
      { id: "s7-l09", title: "《卜筮正宗》六爻理论" },
      { id: "s7-l10", title: "《增删卜易》案例研读" },
      { id: "s7-l11", title: "不同经典的理论差异" },
      { id: "s7-l12", title: "古代命理案例分析" },
      { id: "s7-l13", title: "经典原文与后世注解" },
      { id: "s7-l14", title: "传统术数的历史发展" },
      { id: "s7-l15", title: "不同流派的理论边界" },
      { id: "s7-l16", title: "经典理论综合理解" }
    ]
  },
  {
    id: "s8",
    number: "08",
    title: "综合实战与独立推演",
    goal: "能够独立完成基础排盘、起卦和分析过程。",
    examIds: [
      "exam-s8-bazi",
      "exam-s8-liuyao",
      "exam-s8-meihua",
      "exam-s8-bazi-case",
      "exam-s8-liuyao-case",
      "exam-s8-meihua-case"
    ],
    lessons: [
      { id: "s8-l01", title: "建立完整的八字分析流程" },
      { id: "s8-l02", title: "八字排盘检查" },
      { id: "s8-l03", title: "日主与十神综合判断" },
      { id: "s8-l04", title: "五行旺衰综合分析" },
      { id: "s8-l05", title: "格局与用神分析" },
      { id: "s8-l06", title: "大运与流年分析" },
      { id: "s8-l07", title: "八字真实案例研读" },
      { id: "s8-l08", title: "六爻完整起卦与装卦" },
      { id: "s8-l09", title: "六爻用神与世应分析" },
      { id: "s8-l10", title: "六爻综合占断" },
      { id: "s8-l11", title: "梅花易数完整起卦" },
      { id: "s8-l12", title: "梅花易数体用与卦象综合分析" }
    ]
  }
];

function flattenStageLessons(stage) {
  if (stage.branches) {
    return stage.branches.flatMap((branch) =>
      branch.lessons.map((lesson) => ({
        ...lesson,
        stageId: stage.id,
        branchId: branch.id,
        branchTitle: branch.title
      }))
    );
  }
  return stage.lessons.map((lesson) => ({
    ...lesson,
    stageId: stage.id,
    branchId: null,
    branchTitle: null
  }));
}

for (const stage of stages) {
  if (stage.branches) stage.lessons = flattenStageLessons(stage);
}

export const allLessons = stages.flatMap((stage) =>
  flattenStageLessons(stage).map((lesson, index) => ({
    ...lesson,
    stageTitle: stage.title,
    stageNumber: stage.number,
    orderInStage: index + 1
  }))
);

export const exams = [
  { id: "exam-s1", stageId: "s1", title: "第一阶段考试 · 易学入门", drawCount: 20, kind: "objective" },
  { id: "exam-s2", stageId: "s2", title: "第二阶段考试 · 八卦与六十四卦", drawCount: 25, kind: "objective" },
  { id: "exam-s3", stageId: "s3", title: "第三阶段考试 · 天干地支与历法", drawCount: 30, kind: "objective" },
  { id: "exam-s4", stageId: "s4", title: "第四阶段考试 · 传统术数体系", drawCount: 20, kind: "objective" },
  { id: "exam-s5", stageId: "s5", title: "第五阶段考试 · 四柱八字命理", drawCount: 30, kind: "objective" },
  { id: "exam-s6-liuyao", stageId: "s6", title: "第六阶段考试 · 六爻", drawCount: 30, kind: "objective", bank: "liuyao" },
  { id: "exam-s6-meihua", stageId: "s6", title: "第六阶段考试 · 梅花易数", drawCount: 30, kind: "objective", bank: "meihua" },
  { id: "exam-s7", stageId: "s7", title: "第七阶段考试 · 传统经典研读", drawCount: 30, kind: "objective" },
  { id: "exam-s8-bazi", stageId: "s8", title: "第八阶段 · 八字理论考试", drawCount: 20, kind: "objective" },
  { id: "exam-s8-liuyao", stageId: "s8", title: "第八阶段 · 六爻理论考试", drawCount: 20, kind: "objective" },
  { id: "exam-s8-meihua", stageId: "s8", title: "第八阶段 · 梅花易数理论考试", drawCount: 20, kind: "objective" },
  { id: "exam-s8-bazi-case", stageId: "s8", title: "第八阶段 · 八字案例分析", drawCount: 1, kind: "subjective" },
  { id: "exam-s8-liuyao-case", stageId: "s8", title: "第八阶段 · 六爻案例推演", drawCount: 1, kind: "subjective" },
  { id: "exam-s8-meihua-case", stageId: "s8", title: "第八阶段 · 梅花易数案例推演", drawCount: 1, kind: "subjective" }
];

export function getStage(stageId) {
  return stages.find((stage) => stage.id === stageId) || null;
}

export function getLessonMeta(lessonId) {
  return allLessons.find((lesson) => lesson.id === lessonId) || null;
}

export function getExam(examId) {
  return exams.find((exam) => exam.id === examId) || null;
}

export function getAdjacentLessons(lessonId) {
  const index = allLessons.findIndex((lesson) => lesson.id === lessonId);
  return {
    prev: index > 0 ? allLessons[index - 1] : null,
    next: index >= 0 && index < allLessons.length - 1 ? allLessons[index + 1] : null
  };
}

export function lessonCount() {
  return allLessons.length;
}
