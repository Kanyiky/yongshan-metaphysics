import fs from "node:fs";
import path from "node:path";

export function emitLessons(lessons) {
  const dir = path.join(process.cwd(), "src/data/zhouyi/lessons");
  fs.mkdirSync(dir, { recursive: true });
  for (const lesson of lessons) {
    fs.writeFileSync(path.join(dir, `${lesson.id}.json`), JSON.stringify(lesson, null, 2));
  }
}

export function emitExam(exam) {
  const dir = path.join(process.cwd(), "src/data/zhouyi/exams");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${exam.id}.json`), JSON.stringify(exam, null, 2));
}

export function ex(id, type, question, options, answer, explanation, chapter, difficulty = "easy") {
  return {
    id,
    type,
    question,
    options: options.map(([oid, text, explain]) => ({ id: oid, text, explain })),
    answer,
    explanation,
    chapter,
    difficulty
  };
}
