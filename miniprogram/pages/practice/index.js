const { getLesson } = require("../../utils/content");

Page({
  data: {
    lesson: null,
    questionText: "",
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
    isLastQuestion: false,
    finished: false
  },

  onLoad(options) {
    const lesson = getLesson(options.id || "functions");
    if (!lesson || !lesson.quiz) {
      wx.showToast({ title: "该课程暂无可用自测", icon: "none" });
      return;
    }

    const questions = Array.isArray(lesson.quiz.questions) && lesson.quiz.questions.length
      ? lesson.quiz.questions
      : [lesson.quiz];
    if (questions.some(question =>
      !question ||
      typeof question.prompt !== "string" ||
      !Array.isArray(question.options) ||
      question.options.length !== 4 ||
      !Number.isInteger(question.answer) ||
      question.answer < 0 ||
      question.answer > 3
    )) {
      wx.showToast({ title: "题目数据暂不可用", icon: "none" });
      return;
    }

    this.questions = questions;
    this.sessionResults = [];
    this.submitting = false;
    this.advancing = false;
    this.setData({
      lesson,
      questionCount: questions.length,
      score: 0,
      finished: false
    });
    this.loadQuestion(0, 0);
  },

  loadQuestion(index, score, afterLoad) {
    const question = this.questions && this.questions[index];
    if (!question) {
      wx.showToast({ title: "题目加载失败", icon: "none" });
      return;
    }
    const count = this.questions.length;
    this.setData({
      questionText: question.prompt,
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
    const correct = this.data.selected === this.data.answerIndex;
    this.submitting = true;
    this.sessionResults[this.data.questionIndex] = {
      questionIndex: this.data.questionIndex,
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
      const state = wx.getStorageSync("penny_mini_progress_v1") || {
        completedTopics: [],
        attempts: 0
      };
      wx.setStorageSync("penny_mini_progress_v1", {
        completedTopics: Array.isArray(state.completedTopics) ? state.completedTopics : [],
        attempts: (Number(state.attempts) || 0) + 1,
        lastQuiz: {
          lessonId: this.data.lesson.id,
          score,
          total,
          missedQuestionIndexes: reviewItems.map(item => item.questionNumber - 1),
          finishedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      wx.showToast({ title: "本机成绩记录暂不可用", icon: "none" });
    }
  },

  retry() {
    if (!this.questions || !this.questions.length) return;
    this.advancing = false;
    this.submitting = false;
    this.sessionResults = [];
    this.setData({ score: 0, scorePercent: 0, missedCount: 0, reviewItems: [], finished: false });
    this.loadQuestion(0, 0);
  }
});