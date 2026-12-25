import fs from "node:fs";
import path from "node:path";
import { allLessons, exams } from "../src/data/zhouyi/catalog.js";

const root = path.join(process.cwd(), "src/data/zhouyi");
const errors = [];

function read(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

if (allLessons.length !== 124) errors.push(`课时数应为 124，实际 ${allLessons.length}`);

for (const lesson of allLessons) {
  const file = path.join(root, "lessons", `${lesson.id}.json`);
  if (!fs.existsSync(file)) {
    errors.push(`缺少课程 ${lesson.id}`);
    continue;
  }
  let data;
  try {
    data = read(file);
  } catch (err) {
    errors.push(`${lesson.id} JSON 无效: ${err.message}`);
    continue;
  }
  const required = ["id", "stageId", "title", "objectives", "background", "concepts", "theory", "logic", "examples", "mistakes", "summary", "exercises"];
  for (const key of required) {
    if (data[key] == null) errors.push(`${lesson.id} 缺少字段 ${key}`);
  }
  if (data.title !== lesson.title) errors.push(`${lesson.id} 标题不一致: ${data.title}`);
  if (!Array.isArray(data.exercises) || data.exercises.length < 3 || data.exercises.length > 5) {
    errors.push(`${lesson.id} 随堂练习数量应为 3-5`);
  }
  const text = JSON.stringify(data);
  if (text.length < 800) errors.push(`${lesson.id} 内容过短`);
  for (const ex of data.exercises || []) {
    if (!ex.options || !ex.answer || !ex.explanation) errors.push(`${ex.id || lesson.id} 练习字段不完整`);
    for (const opt of ex.options || []) {
      if (!opt.explain) errors.push(`${ex.id} 选项 ${opt.id} 缺少解析`);
    }
  }
}

for (const exam of exams) {
  const file = path.join(root, "exams", `${exam.id}.json`);
  if (!fs.existsSync(file)) {
    errors.push(`缺少考试 ${exam.id}`);
    continue;
  }
  const data = read(file);
  if (!Array.isArray(data.questions) || data.questions.length < exam.drawCount) {
    errors.push(`${exam.id} 题量不足，需要至少 ${exam.drawCount}，实际 ${data.questions ? data.questions.length : 0}`);
  }
  if (exam.kind === "objective") {
    for (const q of data.questions || []) {
      if (!q.options || !q.answer || !q.explanation) errors.push(`${q.id} 考试题字段不完整`);
    }
  } else {
    const q = data.questions && data.questions[0];
    if (!q || !q.dimensions || !q.reference) errors.push(`${exam.id} 主观题缺少评分维度或参考分析`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

const exerciseCount = allLessons.reduce((sum, lesson) => {
  const data = read(path.join(root, "lessons", `${lesson.id}.json`));
  return sum + data.exercises.length;
}, 0);

console.log(JSON.stringify({
  lessons: allLessons.length,
  exercises: exerciseCount,
  exams: exams.map((exam) => {
    const data = read(path.join(root, "exams", `${exam.id}.json`));
    return { id: exam.id, questions: data.questions.length, drawCount: exam.drawCount };
  })
}, null, 2));
