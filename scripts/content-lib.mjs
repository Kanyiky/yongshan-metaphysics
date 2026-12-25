import { emitLessons, emitExam, ex } from "./emit-lessons.mjs";

export { emitLessons, emitExam, ex };

export function L( partial ) {
  return {
    quotes: [],
    notes: ["本课内容用于学习传统概念与方法，不把传统术数判断说成现代科学定论。"],
    ...partial
  };
}

export function Q(id, type, question, options, answer, explanation, chapter, difficulty = "medium") {
  return ex(id, type, question, options, answer, explanation, chapter, difficulty);
}

export function makeExam(id, stageId, title, drawCount, questions) {
  return { id, stageId, title, drawCount, kind: "objective", questions: questions.map((q) => ({ ...q, stageId })) };
}
