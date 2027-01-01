/**
 * 六爻问题有效性检查。规则与梅花易数拦截口径一致，主题词按六爻主题扩展。
 */
import { topicLabel } from "./topics";
import type { QuestionAcceptance, QuestionFocus, TopicId } from "./types";

export const INVALID_QUESTION_MESSAGE =
  "当前填写的内容无法识别为实际问题。请重新填写一件可以理解的具体事情，例如想推进什么、担心什么，或需要在哪些选项之间做决定。若只想看所选主题的概括参考，可以留空具体问题。";

const TOPIC_ONLY_WORDS = new Set([
  "事业", "财运", "感情", "婚姻", "学业", "合作", "出行", "求职", "健康", "寻人失物", "其他",
  "工作", "爱情", "考试", "生意", "赚钱", "身体"
]);

const KEYBOARD_SMASH = [
  "asdf", "asdfgh", "asdfghjkl", "qwer", "qwerty", "qwertyuiop", "zxcv", "zxcvbn",
  "hjkl", "abcd", "abcdef", "aaaa", "qqqq", "wasd"
];

const FOCUS_PATTERNS: { focus: QuestionFocus; words: string[] }[] = [
  { focus: "progress", words: ["推进", "进展", "完成", "展开", "落实", "进度", "推动", "做成"] },
  { focus: "choice", words: ["选择", "该不该", "要不要", "是否应该", "选哪", "还是", "决定"] },
  { focus: "cooperation", words: ["合作", "合伙", "共事", "协作", "对方配合"] },
  { focus: "timing", words: ["时机", "何时", "什么时候", "哪天", "近期", "最近"] },
  { focus: "relationship", words: ["关系", "回应", "感情", "对方", "相处", "复合", "表白"] },
  { focus: "outcome", words: ["能否", "是否", "成不成", "能不能", "会不会", "可不可以", "结果"] },
  { focus: "risk", words: ["风险", "阻碍", "担心", "问题", "麻烦", "失败", "亏损"] },
  { focus: "preparation", words: ["准备", "考试", "复习", "条件", "充分"] }
];

const CONTENT_WORDS = [
  "工作", "职责", "岗位", "项目", "职位", "升职", "跳槽", "面试", "录用", "经营", "生意",
  "客户", "合同", "款项", "收回", "收入", "投资", "财运", "感情", "婚姻", "恋爱", "对象",
  "考试", "学业", "学习", "复习", "出行", "行程", "出差", "合作", "推进", "完成", "准备",
  "关系", "对方", "选择", "时机", "风险", "阻碍", "发展", "机会", "事情", "问题",
  "今年", "近日", "这次", "这笔", "这段", "能否", "是否", "顺利", "成功",
  "身体", "健康", "寻人", "失物", "找回", "出行"
];

const FUNCTION_CHARS = new Set("的了吗呢啊呀吧嘛着过和与及或在是有我你他她它们这那什么怎么如何请帮看问");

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
  if (/^(.{1,3})\1{2,}$/u.test(text)) return true;
  return false;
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

function hasContentWord(text: string) {
  return CONTENT_WORDS.some((word) => text.includes(word));
}

function looksLikeGibberishChinese(text: string) {
  const chars = chineseChars(text);
  if (chars.length === 0) return false;
  if (hasQuestionSyntax(text) || hasContentWord(text)) return false;
  const meaningful = chars.filter((ch) => !FUNCTION_CHARS.has(ch));
  if (meaningful.length === 0) return true;
  if (chars.length <= 6 && meaningful.length <= 4) return true;
  return false;
}

function extractFocuses(text: string): QuestionFocus[] {
  const found: QuestionFocus[] = [];
  for (const item of FOCUS_PATTERNS) {
    if (item.words.some((word) => text.includes(word))) found.push(item.focus);
  }
  return found.length ? found : ["general"];
}

function isTopicOnlyText(text: string, topic: TopicId) {
  if (!text) return true;
  if (TOPIC_ONLY_WORDS.has(text)) return true;
  if (text === topicLabel(topic)) return true;
  return false;
}

export function validateQuestion(raw: string, topic: TopicId): QuestionCheckResult {
  const question = normalize(raw);
  if (!question) {
    return { ok: true, topicOnlyMode: true, question: "", focuses: ["general"], reason: "empty" };
  }
  if (isTopicOnlyText(question, topic)) {
    return { ok: true, topicOnlyMode: true, question: "", focuses: ["general"], reason: "topic-only" };
  }
  if (question.length < 2) {
    return { ok: false, message: INVALID_QUESTION_MESSAGE };
  }
  if (onlySymbols(question) || onlyDigits(question) || repeatedUnit(question) || keyboardSmash(question)) {
    return { ok: false, message: INVALID_QUESTION_MESSAGE };
  }
  if (onlyLatin(question) && question.length >= 4 && !/[aeiou]/i.test(question)) {
    return { ok: false, message: INVALID_QUESTION_MESSAGE };
  }
  if (looksLikeGibberishChinese(question)) {
    return { ok: false, message: INVALID_QUESTION_MESSAGE };
  }
  const latinOnly = /^[A-Za-z\s]+$/.test(question);
  if (latinOnly && !/\s/.test(question) && question.length >= 5) {
    return { ok: false, message: INVALID_QUESTION_MESSAGE };
  }
  return {
    ok: true,
    topicOnlyMode: false,
    question,
    focuses: extractFocuses(question),
    reason: "specific"
  };
}
