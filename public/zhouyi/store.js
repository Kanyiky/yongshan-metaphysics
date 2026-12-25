(function (global) {
  const STORAGE_KEY = "yongshan-zhouyi-course-v1";
  const COURSE_ID = "zhouyi-course";
  const VERSION = 1;

  function emptyState() {
    return {
      version: VERSION,
      courseId: COURSE_ID,
      lastLessonId: null,
      lastStageId: null,
      lessons: {},
      exerciseRecords: {},
      examRecords: {},
      wrongQuestions: {},
      updatedAt: null
    };
  }

  function read() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (raw && raw.version === VERSION && raw.courseId === COURSE_ID) {
        return {
          ...emptyState(),
          ...raw,
          lessons: raw.lessons || {},
          exerciseRecords: raw.exerciseRecords || {},
          examRecords: raw.examRecords || {},
          wrongQuestions: raw.wrongQuestions || {}
        };
      }
    } catch (_) {}
    return emptyState();
  }

  function write(state) {
    state.version = VERSION;
    state.courseId = COURSE_ID;
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
    return state;
  }

  function lessonState(state, lessonId, stageId) {
    if (!state.lessons[lessonId]) {
      state.lessons[lessonId] = {
        courseId: COURSE_ID,
        stageId: stageId || null,
        lessonId: lessonId,
        completed: false,
        bookmarked: false,
        lastReadPosition: 0,
        updatedAt: null
      };
    }
    return state.lessons[lessonId];
  }

  const api = {
    STORAGE_KEY,
    COURSE_ID,
    read,
    write,
    getLesson(lessonId) {
      const state = read();
      return state.lessons[lessonId] || null;
    },
    touchLesson(lessonId, stageId, patch) {
      const state = read();
      const item = lessonState(state, lessonId, stageId);
      Object.assign(item, patch || {});
      item.updatedAt = new Date().toISOString();
      state.lastLessonId = lessonId;
      state.lastStageId = stageId || item.stageId;
      write(state);
      return item;
    },
    setCompleted(lessonId, stageId, completed) {
      return api.touchLesson(lessonId, stageId, { completed: !!completed });
    },
    setBookmarked(lessonId, stageId, bookmarked) {
      return api.touchLesson(lessonId, stageId, { bookmarked: !!bookmarked });
    },
    saveExercise(lessonId, record) {
      const state = read();
      state.exerciseRecords[lessonId] = {
        ...(state.exerciseRecords[lessonId] || {}),
        ...record,
        updatedAt: new Date().toISOString()
      };
      write(state);
    },
    addWrong(question) {
      const state = read();
      const prev = state.wrongQuestions[question.id];
      state.wrongQuestions[question.id] = {
        id: question.id,
        question: question.question,
        userAnswer: question.userAnswer,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        stageId: question.stageId,
        lessonId: question.lessonId || null,
        chapter: question.chapter || "",
        source: question.source || "exercise",
        errorCount: (prev ? prev.errorCount : 0) + 1,
        updatedAt: new Date().toISOString()
      };
      write(state);
    },
    removeWrong(id) {
      const state = read();
      delete state.wrongQuestions[id];
      write(state);
    },
    saveExam(examId, record) {
      const state = read();
      const prev = state.examRecords[examId] || { history: [], bestScore: null, latestScore: null };
      const history = [record, ...(prev.history || [])].slice(0, 30);
      const scores = history.map((item) => item.score).filter((n) => typeof n === "number");
      state.examRecords[examId] = {
        examId,
        stageId: record.stageId,
        history,
        bestScore: scores.length ? Math.max.apply(null, scores) : record.score,
        latestScore: record.score,
        latestAt: record.takenAt
      };
      write(state);
      return state.examRecords[examId];
    },
    summary(totalLessons) {
      const state = read();
      const lessons = Object.values(state.lessons);
      const completed = lessons.filter((item) => item.completed).length;
      const bookmarked = lessons.filter((item) => item.bookmarked);
      return {
        state,
        completed,
        total: totalLessons,
        percent: totalLessons ? Math.round((completed / totalLessons) * 100) : 0,
        lastLessonId: state.lastLessonId,
        bookmarked
      };
    }
  };

  global.YongshanZhouyiStore = api;
})(window);
