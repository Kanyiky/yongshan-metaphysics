# 周易研习课内容 JSON 规范

每课一个文件：`src/data/zhouyi/lessons/{lessonId}.json`

```json
{
  "id": "s1-l01",
  "stageId": "s1",
  "title": "课程名称",
  "objectives": ["学习目标1", "学习目标2", "学习目标3"],
  "background": ["知识背景段落"],
  "concepts": [{ "term": "术语", "definition": "首次出现时的解释" }],
  "theory": ["详细理论讲解段落"],
  "logic": ["形成原理与逻辑关系段落"],
  "examples": ["实际举例段落，计算题须写出完整过程"],
  "mistakes": ["常见误区"],
  "summary": ["本课重点总结"],
  "quotes": [
    {
      "text": "仅收录可核对的原文",
      "source": "书名 · 篇章",
      "kind": "original",
      "vernacular": "白话解释，与原文分开"
    }
  ],
  "notes": ["补充说明，如流派差异、非科学定论声明"],
  "exercises": [
    {
      "id": "s1-l01-e1",
      "type": "single",
      "question": "题目",
      "options": [
        { "id": "A", "text": "选项", "explain": "该选项解析" }
      ],
      "answer": ["A"],
      "explanation": "详细解析",
      "chapter": "所属章节/课时名",
      "difficulty": "easy"
    }
  ]
}
```

题型：`single` 单选、`multiple` 多选（须选全部正确项）、`judge` 判断（选项固定为 A 正确 / B 错误）。

考试题库：`src/data/zhouyi/exams/{examId}.json`

客观题考试：
```json
{
  "id": "exam-s1",
  "stageId": "s1",
  "title": "...",
  "drawCount": 20,
  "kind": "objective",
  "questions": [ { "id": "...", "type": "single", "question": "...", "options": [], "answer": [], "explanation": "...", "optionExplains": true, "stageId": "s1", "chapter": "...", "difficulty": "medium" } ]
}
```

题库题量必须大于 drawCount，以便随机抽题且同一次考试不重复。

主观题：
```json
{
  "id": "exam-s8-bazi-case",
  "kind": "subjective",
  "drawCount": 1,
  "questions": [
    {
      "id": "...",
      "type": "essay",
      "question": "案例与作答要求",
      "dimensions": [{ "name": "维度", "score": 20, "hint": "评分要点" }],
      "reference": ["参考分析过程段落"],
      "disclaimer": "传统术数判断并非只有一个无争议答案。"
    }
  ]
}
```
