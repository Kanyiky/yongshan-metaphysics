(function () {
  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn, { once: true });
    else fn();
  }

  function meta() {
    try {
      return JSON.parse(document.getElementById("zhouyi-meta").textContent || "{}");
    } catch (_) {
      return { lessons: [], exams: [], stages: [], total: 0 };
    }
  }

  function store() {
    return window.YongshanZhouyiStore;
  }

  function lessonMap() {
    const map = {};
    meta().lessons.forEach((item) => { map[item.id] = item; });
    return map;
  }

  function formatBeijing(iso) {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return String(iso);
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).formatToParts(date);
    const get = (type) => (parts.find((part) => part.type === type) || {}).value || "";
    return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
  }

  function examHistoryText(rec) {
    if (!rec) return "尚无考试记录，可直接开始。";
    const count = (rec.history || []).length;
    const subjective = (rec.history || []).some((item) => item.kind === "subjective") || rec.latestScore == null;
    if (subjective && rec.latestScore == null) return `已提交推演 · 共 ${count} 次`;
    return `最高成绩 ${rec.bestScore} · 最近成绩 ${rec.latestScore} · 已考 ${count} 次`;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function sameSet(a, b) {
    const left = [...a].map(String).sort().join(",");
    const right = [...b].map(String).sort().join(",");
    return left === right;
  }

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function selectedValues(form, name, type) {
    const nodes = [...form.querySelectorAll(`[name="${name}"]`)];
    if (type === "multiple") return nodes.filter((n) => n.checked).map((n) => n.value);
    const hit = nodes.find((n) => n.checked);
    return hit ? [hit.value] : [];
  }

  function renderFlags() {
    const state = store().read();
    document.querySelectorAll("[data-lesson-id]").forEach((row) => {
      const item = state.lessons[row.getAttribute("data-lesson-id")];
      const flag = row.querySelector("[data-lesson-flag]");
      if (!flag) return;
      if (item && item.completed) flag.textContent = item.bookmarked ? "已完成 · 已收藏" : "已完成";
      else if (item && item.bookmarked) flag.textContent = "已收藏";
      else flag.textContent = "未完成";
    });
  }

  function initHome(root) {
    const info = meta();
    const summary = store().summary(info.total);
    document.getElementById("stat-percent").textContent = summary.percent + "%";
    document.getElementById("stat-done").textContent = String(summary.completed);
    document.getElementById("stat-bar").style.width = summary.percent + "%";
    const recent = summary.lastLessonId && lessonMap()[summary.lastLessonId];
    document.getElementById("stat-recent").textContent = recent ? recent.title : "尚未开始";
    const cont = document.getElementById("stat-continue");
    if (recent) {
      cont.hidden = false;
      cont.href = "/study/zhouyi/lesson/" + recent.id + "/";
    }
    const state = store().read();
    root.querySelectorAll("[data-stage-id]").forEach((card) => {
      const stage = info.stages.find((item) => item.id === card.getAttribute("data-stage-id"));
      if (!stage) return;
      const done = stage.lessonIds.filter((id) => state.lessons[id] && state.lessons[id].completed).length;
      const side = card.querySelector("[data-stage-progress]");
      if (side) side.textContent = done + " / " + stage.lessonIds.length;
    });
  }

  function initStage(root) {
    const info = meta();
    const stage = info.stages.find((item) => item.id === root.getAttribute("data-stage-id"));
    const state = store().read();
    if (stage) {
      const done = stage.lessonIds.filter((id) => state.lessons[id] && state.lessons[id].completed).length;
      const percent = stage.lessonIds.length ? Math.round(done / stage.lessonIds.length * 100) : 0;
      root.querySelector("[data-stage-done]").textContent = String(done);
      root.querySelector("[data-stage-percent]").textContent = percent + "%";
    }
    root.querySelectorAll("[data-exam-id]").forEach((box) => {
      const rec = state.examRecords[box.getAttribute("data-exam-id")];
      const subjective = rec && rec.latestScore == null;
      box.querySelector("[data-exam-best]").textContent = subjective ? "已提交推演" : (rec && rec.bestScore != null ? "最高 " + rec.bestScore : "最高 —");
      box.querySelector("[data-exam-latest]").textContent = subjective ? "共 " + ((rec.history || []).length) + " 次" : (rec && rec.latestScore != null ? "最近 " + rec.latestScore : "最近 —");
    });
    renderFlags();
  }

  function initCatalog() {
    renderFlags();
  }

  function initExams() {
    const state = store().read();
    document.querySelectorAll("[data-exam-id]").forEach((row) => {
      const rec = state.examRecords[row.getAttribute("data-exam-id")];
      const side = row.querySelector("[data-exam-score]");
      if (!side) return;
      side.textContent = rec ? examHistoryText(rec).replace("尚无考试记录，可直接开始。", "尚未考试") : "尚未考试";
    });
  }

  function gradeQuestion(question, userAnswer) {
    const correct = question.answer || [];
    return sameSet(userAnswer, correct);
  }

  function explainHtml(question, userAnswer, ok) {
    const optionHtml = (question.options || []).map((option) => {
      const chosen = userAnswer.includes(option.id);
      const right = (question.answer || []).includes(option.id);
      return `<p>${escapeHtml(option.id)}. ${escapeHtml(option.text)} ${right ? "（正确项）" : "（非正确项）"}${chosen ? " · 你的选择" : ""}<br>${escapeHtml(option.explain || "")}</p>`;
    }).join("");
    return `<p>${ok ? "回答正确。" : "回答有误。"} 正确答案：${escapeHtml((question.answer || []).join("、"))}</p>
      <p>你的答案：${escapeHtml(userAnswer.join("、") || "未作答")}</p>
      <p>${escapeHtml(question.explanation || "")}</p>${optionHtml}`;
  }

  function initLesson(root) {
    const lessonId = root.getAttribute("data-lesson-id");
    const stageId = root.getAttribute("data-stage-id");
    const S = store();
    const current = S.getLesson(lessonId) || {};
    const completeBtn = root.querySelector("[data-complete-toggle]");
    const bookmarkBtn = root.querySelector("[data-bookmark-toggle]");

    function refreshButtons() {
      const item = S.getLesson(lessonId) || {};
      completeBtn.textContent = item.completed ? "取消完成状态" : "标记完成";
      bookmarkBtn.textContent = item.bookmarked ? "取消收藏" : "收藏课程";
    }

    refreshButtons();
    completeBtn.addEventListener("click", () => {
      const item = S.getLesson(lessonId) || {};
      S.setCompleted(lessonId, stageId, !item.completed);
      refreshButtons();
    });
    bookmarkBtn.addEventListener("click", () => {
      const item = S.getLesson(lessonId) || {};
      S.setBookmarked(lessonId, stageId, !item.bookmarked);
      refreshButtons();
    });

    if (current.lastReadPosition) {
      window.scrollTo(0, current.lastReadPosition);
    }
    S.touchLesson(lessonId, stageId, {});
    let timer = null;
    window.addEventListener("scroll", () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        S.touchLesson(lessonId, stageId, { lastReadPosition: window.scrollY || 0 });
      }, 250);
    }, { passive: true });

    const dataEl = document.getElementById("lesson-exercise-data");
    if (!dataEl) return;
    const exercises = JSON.parse(dataEl.textContent || "[]");
    const form = document.getElementById("lesson-exercise-form");

    function resetForm() {
      form.reset();
      form.querySelectorAll("[data-exercise-result]").forEach((box) => {
        box.hidden = true;
        box.innerHTML = "";
      });
      form.querySelectorAll(".zhouyi-option").forEach((opt) => opt.classList.remove("is-correct", "is-wrong"));
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      let correctCount = 0;
      const details = [];
      exercises.forEach((question) => {
        const userAnswer = selectedValues(form, question.id, question.type);
        const ok = gradeQuestion(question, userAnswer);
        if (ok) correctCount += 1;
        details.push({ id: question.id, userAnswer, ok });
        const section = form.querySelector(`[data-exercise-id="${question.id}"]`);
        const result = section.querySelector("[data-exercise-result]");
        result.hidden = false;
        result.innerHTML = explainHtml(question, userAnswer, ok);
        section.querySelectorAll(".zhouyi-option").forEach((label) => {
          const input = label.querySelector("input");
          const right = (question.answer || []).includes(input.value);
          label.classList.toggle("is-correct", right);
          label.classList.toggle("is-wrong", input.checked && !right);
        });
        if (!ok) {
          S.addWrong({
            id: question.id,
            question: question.question,
            userAnswer,
            correctAnswer: question.answer,
            explanation: question.explanation,
            stageId,
            lessonId,
            chapter: question.chapter || root.getAttribute("data-lesson-title"),
            source: "exercise"
          });
        }
      });
      S.saveExercise(lessonId, {
        lessonId,
        stageId,
        correctCount,
        total: exercises.length,
        details,
        submittedAt: new Date().toISOString()
      });
    });

    root.querySelector("[data-exercise-reset]").addEventListener("click", resetForm);
  }

  function drawPaper(exam) {
    const count = Math.min(exam.drawCount || exam.questions.length, exam.questions.length);
    return shuffle(exam.questions).slice(0, count);
  }

  function initExam(root) {
    const dataEl = document.getElementById("exam-data");
    if (!dataEl) return;
    const exam = JSON.parse(dataEl.textContent);
    const examId = root.getAttribute("data-exam-id");
    const stageId = root.getAttribute("data-stage-id");
    const kind = root.getAttribute("data-exam-kind");
    const pass = Number(root.getAttribute("data-pass-score") || 80);
    const S = store();
    const rec = S.read().examRecords[examId];
    const line = document.getElementById("exam-history-line");
    line.textContent = examHistoryText(rec);

    if (kind === "subjective") {
      const box = document.getElementById("exam-essay");
      const question = exam.questions[0];
      box.innerHTML = `<section class="zhouyi-exam-card"><p>${escapeHtml(question.question).replace(/\n/g, "<br>")}</p>
        <label>请写下你的分析过程<textarea name="essay" required></textarea></label></section>`;
      document.getElementById("exam-essay-form").addEventListener("submit", (event) => {
        event.preventDefault();
        const text = box.querySelector("textarea").value.trim();
        const result = document.getElementById("exam-result");
        const dims = (question.dimensions || []).map((dim) =>
          `<li><strong>${escapeHtml(dim.name)}（${escapeHtml(dim.score)} 分）</strong>：${escapeHtml(dim.hint)}</li>`
        ).join("");
        const refs = (question.reference || []).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
        result.hidden = false;
        result.innerHTML = `<h2 class="zhouyi-section-title">评分维度与参考分析</h2>
          <p>主观推演题不设唯一标准答案。请对照下列维度自行核对分析是否完整。</p>
          <ul>${dims}</ul>
          <h2>参考分析过程</h2>${refs}
          <p class="zhouyi-note">${escapeHtml(question.disclaimer || "传统术数判断并非只有一个无争议答案。")}</p>
          <p>你的作答已保存。</p>`;
        S.saveExam(examId, {
          takenAt: new Date().toISOString(),
          stageId,
          score: null,
          correctCount: null,
          total: 1,
          questions: [{ id: question.id, question: question.question }],
          userAnswers: { [question.id]: text },
          correctAnswers: { [question.id]: "见参考分析过程" },
          kind: "subjective"
        });
        line.textContent = examHistoryText(S.read().examRecords[examId]);
        document.getElementById("exam-essay-form").hidden = true;
      });
      return;
    }

    let paper = drawPaper(exam);
    const paperEl = document.getElementById("exam-paper");
    const form = document.getElementById("exam-form");

    function renderPaper() {
      paperEl.innerHTML = paper.map((question, index) => {
        const typeLabel = question.type === "multiple" ? "多选" : question.type === "judge" ? "判断" : "单选";
        const options = (question.options || []).map((option) => `
          <label class="zhouyi-option">
            <input type="${question.type === "multiple" ? "checkbox" : "radio"}" name="${escapeHtml(question.id)}" value="${escapeHtml(option.id)}" />
            <span>${escapeHtml(option.id)}. ${escapeHtml(option.text)}</span>
          </label>`).join("");
        return `<section class="zhouyi-exam-card" data-qid="${escapeHtml(question.id)}">
          <p><strong>${index + 1}. [${typeLabel}]</strong> ${escapeHtml(question.question)}</p>
          ${question.type === "multiple" ? "<p class='zhouyi-meta'>请选择全部正确选项。</p>" : ""}
          ${options}
          <div class="zhouyi-explain" data-exam-explain hidden></div>
        </section>`;
      }).join("");
    }

    renderPaper();
    document.getElementById("exam-redraw").addEventListener("click", () => {
      paper = drawPaper(exam);
      document.getElementById("exam-result").hidden = true;
      form.hidden = false;
      form.querySelector("button[type=submit]").disabled = false;
      renderPaper();
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      let correctCount = 0;
      const userAnswers = {};
      const correctAnswers = {};
      paper.forEach((question) => {
        const userAnswer = selectedValues(form, question.id, question.type);
        userAnswers[question.id] = userAnswer;
        correctAnswers[question.id] = question.answer;
        const ok = gradeQuestion(question, userAnswer);
        if (ok) correctCount += 1;
        const card = paperEl.querySelector(`[data-qid="${question.id}"]`);
        const explain = card.querySelector("[data-exam-explain]");
        explain.hidden = false;
        explain.innerHTML = explainHtml(question, userAnswer, ok);
        card.querySelectorAll("input").forEach((input) => { input.disabled = true; });
        if (!ok) {
          S.addWrong({
            id: question.id,
            question: question.question,
            userAnswer,
            correctAnswer: question.answer,
            explanation: question.explanation,
            stageId,
            lessonId: question.lessonId || null,
            chapter: question.chapter || "",
            source: "exam"
          });
        }
      });
      const score = Math.round((correctCount / paper.length) * 100);
      const result = document.getElementById("exam-result");
      result.hidden = false;
      result.innerHTML = `<h2 class="zhouyi-section-title">考试结果</h2>
        <p>得分 ${score} 分，答对 ${correctCount} / ${paper.length} 题。参考线 ${pass} 分，仅作学习评价。</p>
        <p>${score >= pass ? "已达到参考线。" : "尚未达到参考线，可重新考试。课程仍全部开放。"}</p>`;
      S.saveExam(examId, {
        takenAt: new Date().toISOString(),
        stageId,
        score,
        correctCount,
        total: paper.length,
        questions: paper.map((q) => ({ id: q.id, question: q.question, type: q.type })),
        userAnswers,
        correctAnswers,
        kind: "objective"
      });
      form.querySelector("button[type=submit]").disabled = true;
      line.textContent = examHistoryText(S.read().examRecords[examId]);
      result.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function initWrong() {
    const list = document.getElementById("wrong-list");
    const stageSel = document.getElementById("wrong-stage");
    const lessonSel = document.getElementById("wrong-lesson");

    function render() {
      const state = store().read();
      const stageId = stageSel.value;
      const lessonId = lessonSel.value;
      const items = Object.values(state.wrongQuestions).filter((item) => {
        if (stageId && item.stageId !== stageId) return false;
        if (lessonId && item.lessonId !== lessonId) return false;
        return true;
      });
      if (!items.length) {
        list.innerHTML = `<p class="zhouyi-empty">当前筛选下没有错题。</p>`;
        return;
      }
      list.innerHTML = items.map((item) => `
        <article class="zhouyi-result-item">
          <p><strong>${escapeHtml(item.question)}</strong></p>
          <p>你的答案：${escapeHtml((item.userAnswer || []).join("、") || item.userAnswer || "未作答")}</p>
          <p>正确答案：${escapeHtml((item.correctAnswer || []).join ? item.correctAnswer.join("、") : item.correctAnswer)}</p>
          <p>解析：${escapeHtml(item.explanation || "")}</p>
          <p class="zhouyi-meta">错误次数 ${item.errorCount} · ${escapeHtml(item.chapter || "")}</p>
        </article>`).join("");
    }

    stageSel.addEventListener("change", () => {
      const stageId = stageSel.value;
      [...lessonSel.options].forEach((opt) => {
        if (!opt.value) return;
        opt.hidden = !!(stageId && opt.getAttribute("data-stage") !== stageId);
      });
      lessonSel.value = "";
      render();
    });
    lessonSel.addEventListener("change", render);
    render();
  }

  function initBookmarks() {
    const list = document.getElementById("bookmark-list");
    const state = store().read();
    const map = lessonMap();
    const items = Object.values(state.lessons).filter((item) => item.bookmarked);
    if (!items.length) {
      list.innerHTML = `<p class="zhouyi-empty">还没有收藏课程。</p>`;
      return;
    }
    list.innerHTML = `<div class="zhouyi-lesson-list">${items.map((item) => {
      const info = map[item.lessonId] || { title: item.lessonId, stageTitle: "" };
      return `<a class="zhouyi-lesson-row" href="/study/zhouyi/lesson/${item.lessonId}/">
        <span class="zhouyi-index">藏</span>
        <span><strong>${escapeHtml(info.title)}</strong><small>${escapeHtml(info.stageTitle || "")}</small></span>
        <span class="zhouyi-side">打开</span>
      </a>`;
    }).join("")}</div>`;
  }

  function initRecords() {
    const state = store().read();
    const map = lessonMap();
    const examMeta = {};
    meta().exams.forEach((item) => { examMeta[item.id] = item; });

    const lessons = Object.values(state.lessons).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    document.getElementById("record-lessons").innerHTML = lessons.length
      ? lessons.map((item) => {
          const info = map[item.lessonId] || { title: item.lessonId };
          return `<p>${escapeHtml(info.title)} · ${item.completed ? "已完成" : "未完成"} · ${item.bookmarked ? "已收藏" : "未收藏"}</p>`;
        }).join("")
      : `<p class="zhouyi-empty">尚无课程阅读记录。</p>`;

    const exercises = Object.values(state.exerciseRecords);
    document.getElementById("record-exercises").innerHTML = exercises.length
      ? exercises.map((item) => {
          const info = map[item.lessonId] || { title: item.lessonId };
          return `<p>${escapeHtml(info.title)} · 最近练习 ${item.correctCount}/${item.total}</p>`;
        }).join("")
      : `<p class="zhouyi-empty">尚无随堂练习记录。</p>`;

    const exams = Object.values(state.examRecords);
    document.getElementById("record-exams").innerHTML = exams.length
      ? exams.map((item) => {
          const info = examMeta[item.examId] || { title: item.examId };
          const latest = (item.history && item.history[0]) || {};
          const scoreText = item.latestScore == null
            ? `已提交推演 · 共 ${(item.history || []).length} 次`
            : `最高 ${item.bestScore} · 最近 ${item.latestScore}`;
          return `<p>${escapeHtml(info.title)} · ${scoreText} · ${escapeHtml(formatBeijing(latest.takenAt))}</p>`;
        }).join("")
      : `<p class="zhouyi-empty">尚无考试记录。</p>`;
  }

  ready(function () {
    if (!window.YongshanZhouyiStore) return;
    const root = document.querySelector("[data-zhouyi-page]");
    if (!root) return;
    const page = root.getAttribute("data-zhouyi-page");
    if (page === "home") initHome(root);
    if (page === "catalog") initCatalog();
    if (page === "stage") initStage(root);
    if (page === "lesson") initLesson(root);
    if (page === "exams") initExams();
    if (page === "exam") initExam(root);
    if (page === "wrong") initWrong();
    if (page === "bookmarks") initBookmarks();
    if (page === "records") initRecords();
  });
})();
