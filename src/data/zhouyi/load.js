import fs from "node:fs";
import path from "node:path";
import { allLessons, exams } from "./catalog.js";

const root = path.join(process.cwd(), "src/data/zhouyi");

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function loadLesson(lessonId) {
  const file = path.join(root, "lessons", `${lessonId}.json`);
  if (!fs.existsSync(file)) return null;
  return readJson(file);
}

export function loadAllLessons() {
  return allLessons.map((meta) => {
    const content = loadLesson(meta.id);
    return { meta, content };
  });
}

export function loadExam(examId) {
  const file = path.join(root, "exams", `${examId}.json`);
  if (!fs.existsSync(file)) return null;
  return readJson(file);
}

export function loadAllExams() {
  return exams.map((meta) => ({ meta, content: loadExam(meta.id) }));
}

export function loadExerciseBank() {
  const bank = [];
  for (const lesson of allLessons) {
    const content = loadLesson(lesson.id);
    if (!content || !Array.isArray(content.exercises)) continue;
    for (const exercise of content.exercises) {
      bank.push({
        ...exercise,
        lessonId: lesson.id,
        stageId: lesson.stageId,
        lessonTitle: lesson.title
      });
    }
  }
  return bank;
}
