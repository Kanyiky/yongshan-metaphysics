import fs from "node:fs";
import path from "node:path";
import { allLessons, exams } from "../src/data/zhouyi/catalog.js";

const root = path.join(process.cwd(), "src/data/zhouyi");
const errors = [];
const sentenceOwners = new Map();

function read(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function bodyText(data) {
  return [
    ...(data.background || []),
    ...(data.theory || []),
    ...(data.logic || []),
    ...(data.examples || []),
    ...((data.concepts || []).map((item) => item.definition || "")),
  ].join("");
}

const banned = [
  "放在本阶段，是因为前面的基础已经具备",
  "分开来记，本课有这几项",
  "如果换一本教材",
  "这一项有固定含义",
  "这个问题可以不作回答",
  "不必写出判断依据",
  "符合本题所问的通行规则",
  "符合本题所考查的通行规则",
  "对照这个例子，先回答",
  "两问都要写出依据",
  "的名称记住了，却说不出它成立的条件",
  "不是本题应取的答案",
  "还可以这样检查",
  "需要把定义和例子对上",
  "再就「",
  "把这个定义放回例子里看",
  "应得到与正文相同的判断",
  "还要避免：",
  "常见的错法是：",
  "在本课中的意思是：",
];

function checkBanned(text, where) {
  for (const phrase of banned) {
    if ((text || "").includes(phrase)) errors.push(`${where} 含有模板句：${phrase}`);
  }
}

function checkQuestion(q, where) {
  const text = q.question || "";
  if ((q.explanation || "").trim() === text.trim()) errors.push(`${where} 解析与题干相同`);
  if (text.includes("正确答案是")) errors.push(`${where} 题干泄露答案`);
  if (text.includes("……") || text.includes("...")) errors.push(`${where} 题干被截断`);
  if (q.type === "judge" && text.includes("请选择全部正确选项")) errors.push(`${where} 判断题误带多选提示`);
  if (!q.lessonId && where.startsWith("exam-")) errors.push(`${where} 缺少 lessonId`);
  checkBanned(text, where);
  checkBanned(q.explanation, where);
  for (const opt of q.options || []) {
    if (!opt.explain || opt.explain.length < 6) errors.push(`${where} 选项 ${opt.id} 解析过短`);
    checkBanned(opt.text, where);
    checkBanned(opt.explain, where);
    if (text && (opt.explain || "").includes(text)) errors.push(`${where} 选项 ${opt.id} 解析抄写了题干`);
  }
}

if (allLessons.length !== 124) errors.push(`课时数应为 124，实际 ${allLessons.length}`);

for (const lesson of allLessons) {
  const file = path.join(root, "lessons", `${lesson.id}.json`);
  if (!fs.existsSync(file)) {
    errors.push(`缺少课程 ${lesson.id}`);
    continue;
  }
  const data = read(file);
  const required = ["id", "stageId", "title", "objectives", "background", "concepts", "theory", "logic", "examples", "mistakes", "summary", "exercises"];
  for (const key of required) {
    if (data[key] == null) errors.push(`${lesson.id} 缺少字段 ${key}`);
  }
  if (data.title !== lesson.title) errors.push(`${lesson.id} 标题不一致`);
  if (!Array.isArray(data.exercises) || data.exercises.length < 3 || data.exercises.length > 5) {
    errors.push(`${lesson.id} 随堂练习数量应为 3-5`);
  }
  const body = bodyText(data);
  if (body.length < 180) errors.push(`${lesson.id} 正文过短`);
  for (const key of ["objectives", "background", "theory", "logic", "examples", "mistakes", "summary", "notes"]) {
    const vals = data[key];
    if (!Array.isArray(vals)) continue;
    const seen = new Set();
    for (const item of vals) {
      const marker = typeof item === "string" ? item.trim() : JSON.stringify(item);
      if (!marker) continue;
      if (seen.has(marker)) errors.push(`${lesson.id} ${key} 存在课内重复段落`);
      seen.add(marker);
    }
  }
  if (body.includes("。。") || body.includes("。；")) errors.push(`${lesson.id} 正文标点错误`);
  checkBanned(JSON.stringify(data), lesson.id);
  if (/检查.*的例子时，先确认没有出现这种错法/.test(JSON.stringify(data))) {
    errors.push(`${lesson.id} 含有凑字尾巴`);
  }
  if (lesson.stageId === "s7" && (!Array.isArray(data.quotes) || data.quotes.length < 1)) {
    errors.push(`${lesson.id} 第七阶段缺少原文`);
  }
  for (const quote of data.quotes || []) {
    if (!quote.text || !quote.source || !quote.vernacular) errors.push(`${lesson.id} 引文缺少原文、出处或白话`);
  }
  for (const sentence of bodyText(data).split(/[。！？]/).map((s) => s.trim()).filter((s) => s.length >= 18)) {
    if (!sentenceOwners.has(sentence)) sentenceOwners.set(sentence, new Set());
    sentenceOwners.get(sentence).add(lesson.id);
  }
  for (const ex of data.exercises || []) checkQuestion({ ...ex, lessonId: lesson.id }, ex.id || lesson.id);
}

for (const [sentence, owners] of sentenceOwners) {
  if (owners.size >= 8) errors.push(`跨课重复句出现 ${owners.size} 次：${sentence.slice(0, 40)}`);
}

for (const exam of exams) {
  const file = path.join(root, "exams", `${exam.id}.json`);
  if (!fs.existsSync(file)) {
    errors.push(`缺少考试 ${exam.id}`);
    continue;
  }
  const data = read(file);
  if (!Array.isArray(data.questions) || data.questions.length < exam.drawCount) {
    errors.push(`${exam.id} 题量不足`);
  }
  if (exam.kind === "objective") {
    const judges = data.questions.filter((q) => q.type === "judge");
    const truths = judges.filter((q) => (q.answer || []).includes("A")).length;
    const falses = judges.filter((q) => (q.answer || []).includes("B")).length;
    if (judges.length >= 4 && (truths === 0 || falses === 0)) {
      errors.push(`${exam.id} 判断题缺少正确或错误方向`);
    }
    for (const q of data.questions) checkQuestion(q, q.id);
  } else {
    const q = data.questions && data.questions[0];
    if (!q || !q.dimensions || !q.reference || q.reference.length < 4) {
      errors.push(`${exam.id} 主观题缺少评分维度或完整参考分析`);
    }
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

const exerciseCount = allLessons.reduce((sum, lesson) => sum + read(path.join(root, "lessons", `${lesson.id}.json`)).exercises.length, 0);
const lengths = allLessons.map((lesson) => bodyText(read(path.join(root, "lessons", `${lesson.id}.json`))).length);
console.log(JSON.stringify({
  lessons: allLessons.length,
  exercises: exerciseCount,
  bodyMin: Math.min(...lengths),
  bodyMax: Math.max(...lengths),
  exams: exams.map((exam) => {
    const data = read(path.join(root, "exams", `${exam.id}.json`));
    return { id: exam.id, questions: data.questions.length, drawCount: exam.drawCount };
  }),
}, null, 2));
