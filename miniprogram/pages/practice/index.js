const { getLesson, lessons, getQuestionCardIds } = require("../../utils/content");
const { normalizeProgressState } = require("../../utils/progress");
const { getDueQuestionReviews, recordQuestionReviews } = require("../../utils/review");
const { resolvePracticeRoute } = require("../../utils/practice-route");

const validLessonIds = new Set(Object.keys(lessons));
const validQuestionIds = new Set(getQuestionCardIds());
const STORAGE_KEY = "penny_mini_progress_v1";

Page({
  data: {
    lesson: null,
    questionText: "",
    currentLessonTitle: "",
    questionIndex: 0,
    questionCount: 0,
    questionPercent: 0,
    selected: -1,
    submitted: false,
    correct: false,
    feedbackText: "",
    options: [],
    answerIndex: -1,
    score: 0,
    scorePercent: 0,
    reviewItems: [],
    missedCount: 0,
    reviewScheduledCount: 0,
    isLastQuestion: false,
    isDueReview: false,
    finished: false,
    emptyTitle: "这门课程暂时没有可用自测",
    emptyCopy: "请返回课程页面重新进入。"
  },

  onLoad(options) {
    const route = resolvePracticeRoute(options, getLesson);
    const dueMode = route.mode === "due";
    let lesson;
    let practiceItems = [];

    if (dueMode) {
      let state;
      try {
        state = normalizeProgressState(wx.getStorageSync(STORAGE_KEY), validLessonIds, validQuestionIds);
      } catch (error) {
        this.setData({ emptyTitle: "本机复习记录暂不可用", emptyCopy: "请检查微信本地存储空间后重试。" });
        wx.showToast({ title: "无法读取本机复习计划", icon: "none" });
        return;
      }
      const dueItems = getDueQuestionReviews(state.questionReviews, Date.now(), validQuestionIds, 100);
      practiceItems = dueItems.map(item => {
        const sourceLesson = getLesson(item.lessonId);
        const question = sourceLesson && sourceLesson.quiz && sourceLesson.quiz.questions
          ? sourceLesson.quiz.questions[item.questionIndex]
          : null;
        return question ? {
          question,
          cardId: item.cardId,
          lessonId: item.lessonId,
          lessonTitle: sourceLesson.title
        } : null;
      }).filter(Boolean);
      if (!practiceItems.length) {
        this.setData({
          emptyTitle: "今天暂无到期复习",
          emptyCopy: "完成课程自测后，系统会在本机安排下一次复习。"
        });
        wx.showToast({ title: "今天暂无到期复习", icon: "none" });
        return;
      }
      lesson = { id: "due-review", domain: "跨学科复习", title: "到期知识点复习" };
    } else {
      if (route.mode !== "lesson" || !route.lesson) {
        const missingRoute = route.reason === "missing-id";
        this.setData({
          emptyTitle: missingRoute ? "需要指定课程" : "该课程暂无可用自测",
          emptyCopy: missingRoute
            ? "请从具体课程详情页进入自测。未指定课程时，不会自动打开其他课程。"
            : "课程不存在或尚未开放自测，请返回课程页面重新选择。"
        });
        wx.showToast({ title: missingRoute ? "请先选择课程" : "课程自测不可用", icon: "none" });
        return;
      }
      lesson = route.lesson;
      const questions = Array.isArray(lesson.quiz.questions) && lesson.quiz.questions.length
        ? lesson.quiz.questions
        : [lesson.quiz];
      practiceItems = questions.map((question, index) => ({
        question,
        cardId: lesson.id + ":" + index,
        lessonId: lesson.id,
        lessonTitle: lesson.title
      }));
    }

    if (practiceItems.some(item => {
      const question = item && item.question;
      return !question ||
        typeof question.prompt !== "string" ||
        !Array.isArray(question.options) ||
        question.options.length !== 4 ||
        !Number.isInteger(question.answer) ||
        question.answer < 0 ||
        question.answer > 3;
    })) {
      this.setData({ emptyTitle: "题目数据暂不可用", emptyCopy: "当前练习题未通过结构检查，请返回课程页面。" });
      wx.showToast({ title: "题目数据暂不可用", icon: "none" });
      return;
    }

    this.practiceItems = practiceItems;
    this.questions = practiceItems.map(item => item.question);
    this.isDueReview = dueMode;
    this.sessionResults = [];
    this.submitting = false;
    this.advancing = false;
    this.setData({
      lesson,
      isDueReview: dueMode,
      questionCount: this.questions.length,
      score: 0,
      finished: false
    });
    this.loadQuestion(0, 0);
  },

  loadQuestion(index, score, afterLoad) {
    const question = this.questions && this.questions[index];
    const item = this.practiceItems && this.practiceItems[index];
    if (!question || !item) {
      wx.showToast({ title: "题目加载失败", icon: "none" });
      return;
    }
    const count = this.questions.length;
    this.setData({
      questionText: question.prompt,
      currentLessonTitle: item.lessonTitle,
      questionIndex: index,
      questionCount: count,
      questionPercent: Math.round((index + 1) / count * 100),
      selected: -1,
      submitted: false,
      correct: false,
      feedbackText: question.feedback,
      options: question.options.map((text, optionIndex) => ({
        label: "ABCD"[optionIndex],
        text
      })),
      answerIndex: question.answer,
      score: Number.isInteger(score) ? score : this.data.score,
      isLastQuestion: index === count - 1
    }, () => {
      if (typeof afterLoad === "function") afterLoad();
    });
  },

  choose(event) {
    if (this.data.submitted || this.data.finished) return;
    const index = Number(event.currentTarget.dataset.index);
    if (!Number.isInteger(index) || index < 0 || index > 3) return;
    this.setData({ selected: index });
  },

  submit() {
    if (!this.data.lesson || this.data.finished || this.data.submitted || this.submitting) return;
    if (this.data.selected < 0) {
      wx.showToast({ title: "请先选择答案", icon: "none" });
      return;
    }
    const question = this.questions[this.data.questionIndex];
    const item = this.practiceItems[this.data.questionIndex];
    const correct = this.data.selected === this.data.answerIndex;
    this.submitting = true;
    this.sessionResults[this.data.questionIndex] = {
      questionIndex: this.data.questionIndex,
      cardId: item.cardId,
      lessonId: item.lessonId,
      lessonTitle: item.lessonTitle,
      prompt: question.prompt,
      options: question.options.slice(),
      selected: this.data.selected,
      answer: question.answer,
      correct
    };
    this.setData({ submitted: true, correct }, () => {
      this.submitting = false;
    });
  },

  nextQuestion() {
    if (this.advancing) return;
    if (!this.data.submitted || !this.questions) {
      wx.showToast({ title: "请先提交本题答案", icon: "none" });
      return;
    }
    this.advancing = true;
    const nextScore = this.data.score + (this.data.correct ? 1 : 0);
    const nextIndex = this.data.questionIndex + 1;
    if (nextIndex < this.questions.length) {
      this.loadQuestion(nextIndex, nextScore, () => {
        this.advancing = false;
      });
      return;
    }
    this.finishPractice(nextScore);
  },

  finishPractice(score) {
    const total = this.questions ? this.questions.length : 0;
    const percentage = total ? Math.round(score / total * 100) : 0;
    const reviewItems = (this.sessionResults || [])
      .filter(result => result && !result.correct)
      .map(result => ({
        questionNumber: result.questionIndex + 1,
        lessonTitle: result.lessonTitle,
        prompt: result.prompt,
        selectedText: result.options[result.selected],
        correctText: result.options[result.answer],
        feedback: this.questions[result.questionIndex].feedback
      }));
    this.setData({
      score,
      scorePercent: percentage,
      reviewItems,
      missedCount: reviewItems.length,
      finished: true
    });

    try {
      const state = normalizeProgressState(
        wx.getStorageSync(STORAGE_KEY),
        validLessonIds,
        validQuestionIds
      );
      const reviewedAt = new Date().toISOString();
      const questionReviews = recordQuestionReviews(
        state.questionReviews,
        this.sessionResults,
        reviewedAt,
        validQuestionIds
      );
      wx.setStorageSync(STORAGE_KEY, {
        ...state,
        completedTopics: state.completedTopics,
        attempts: (Number(state.attempts) || 0) + 1,
        questionReviews,
        lastQuiz: {
          lessonId: this.data.lesson.id,
          mode: this.isDueReview ? "due-review" : "lesson",
          score,
          total,
          missedQuestionIndexes: reviewItems.map(item => item.questionNumber - 1),
          missedQuestionIds: this.sessionResults.filter(result => result && !result.correct).map(result => result.cardId),
          finishedAt: reviewedAt
        }
      });
      this.setData({ reviewScheduledCount: this.sessionResults.length });
    } catch (error) {
      wx.showToast({ title: "本机复习计划保存失败", icon: "none" });
    }
  },

  retry() {
    if (!this.questions || !this.questions.length) return;
    this.advancing = false;
    this.submitting = false;
    this.sessionResults = [];
    this.setData({
      score: 0,
      scorePercent: 0,
      missedCount: 0,
      reviewItems: [],
      reviewScheduledCount: 0,
      finished: false
    });
    this.loadQuestion(0, 0);
  }
});
