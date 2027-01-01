/**
 * 轻量拦截明显乱码。具体问题留空时，允许按主题排局。
 */
import type { QuestionAcceptance, TopicId } from "./types";

export const INVALID_QUESTION_MESSAGE =
  "当前填写的内容无法识别为实际问题。请改写成一件可以理解的具体事情，或留空后按所选主题排局。";

const TOPIC_ONLY_WORDS = new Set([
  "事业", "财运", "感情", "合作", "出行", "学业", "其他",
  "求职", "晋升", "跳槽", "创业", "经营", "工作", "考试"
]);

const KEYBOARD_SMASH = [
  "asdf", "asdfgh", "asdfghjkl", "qwer", "qwerty", "qwertyuiop", "zxcv", "zxcvbn",
  "hjkl", "abcd", "abcdef", "aaaa", "qqqq", "wasd"
];

const CONTENT_WORDS = [
  "工作", "岗位", "项目", "升职", "面试", "收入", "回款", "投资", "感情", "考试",
  "学业", "出行", "行程", "合作", "合同", "能否", "是否", "顺利", "这次", "对方"
];

export type QuestionCheckResult =
  | ({ ok: true } & QuestionAcceptance)
  | { ok: false; message: string };

function normalize(raw: string) {
  return String(raw ?? "").replace(/\s+/g, " ").trim();
}

function onlySymbols(text: string) {
  return /^[\p{P}\p{S}\p{Z}]+$/u.test(text);
}

function onlyDigits(text: string) {
  return /^[0-9０-９]+$/.test(text);
}

function onlyLatin(text: string) {
  return /^[A-Za-z]+$/.test(text);
}

function repeatedUnit(text: string) {
  if (text.length < 2) return false;
  if ([...text].every((ch) => ch === text[0])) return true;
  return /^(.{1,3})\1{2,}$/u.test(text);
}

function keyboardSmash(text: string) {
  const lower = text.toLowerCase();
  if (KEYBOARD_SMASH.some((item) => lower === item || lower.includes(item))) return true;
  if (onlyLatin(text) && text.length >= 4) {
    const vowels = (lower.match(/[aeiou]/g) || []).length;
    if (vowels === 0) return true;
    if (vowels / lower.length < 0.15) return true;
  }
  return false;
}

function chineseChars(text: string) {
  return [...text].filter((ch) => /\p{Script=Han}/u.test(ch));
}

function hasQuestionSyntax(text: string) {
  return /[吗呢？?]|能否|是否|可否|会不会|能不能|该不该|要不要|怎么|如何|什么/.test(text);
}

function looksLikeGibberishChinese(text: string) {
  const chars = chineseChars(text);
  if (chars.length === 0) return false;
  if (hasQuestionSyntax(text) || CONTENT_WORDS.some((word) => text.includes(word))) return false;
  return chars.length <= 4;
}

export function topicLabel(topic: TopicId) {
  return {
    career: "事业",
    wealth: "财运",
    love: "感情",
    cooperation: "合作",
    travel: "出行",
    study: "学业",
    other: "其他"
  }[topic];
}

export function careerSubtypeLabel(subtype: string) {
  return {
    job: "求职",
    promotion: "晋升",
    jump: "跳槽",
    startup: "创业",
    business: "经营"
  }[subtype] || "";
}

export function validateQuestion(raw: string, topic: TopicId): QuestionCheckResult {
  const question = normalize(raw);
  if (!question) return { ok: true, topicOnlyMode: true, question: "", reason: "empty" };
  if (TOPIC_ONLY_WORDS.has(question) || question === topicLabel(topic)) {
    return { ok: true, topicOnlyMode: true, question: "", reason: "topic-only" };
  }
  if (question.length < 2) return { ok: false, message: INVALID_QUESTION_MESSAGE };
  if (onlySymbols(question) || onlyDigits(question) || repeatedUnit(question) || keyboardSmash(question)) {
    return { ok: false, message: INVALID_QUESTION_MESSAGE };
  }
  if (onlyLatin(question) && question.length >= 4 && !/[aeiou]/i.test(question)) {
    return { ok: false, message: INVALID_QUESTION_MESSAGE };
  }
  if (looksLikeGibberishChinese(question)) return { ok: false, message: INVALID_QUESTION_MESSAGE };
  const latinOnly = /^[A-Za-z\s]+$/.test(question);
  if (latinOnly && !/\s/.test(question) && question.length >= 5) {
    return { ok: false, message: INVALID_QUESTION_MESSAGE };
  }
  return { ok: true, topicOnlyMode: false, question, reason: "specific" };
}
