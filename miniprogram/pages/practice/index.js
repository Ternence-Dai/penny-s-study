const { getLesson } = require("../../utils/content");

Page({
  data: {
    lesson: null,
    selected: -1,
    submitted: false,
    correct: false,
    questionText: "",
    feedbackText: "",
    options: [],
    answerIndex: -1
  },

  onLoad(options) {
    const lesson = getLesson(options.id || "functions");
    if (!lesson || !lesson.quiz) {
      wx.showToast({ title: "该课程暂无可用自测", icon: "none" });
      return;
    }
    const question = lesson.quiz;
    this.setData({
      lesson,
      questionText: question.prompt,
      feedbackText: question.feedback,
      options: question.options.map((text, index) => ({ label: "ABCD"[index], text })),
      answerIndex: question.answer
    });
  },

  choose(event) {
    if (this.data.submitted) return;
    this.setData({ selected: Number(event.currentTarget.dataset.index) });
  },

  submit() {
    if (!this.data.lesson) return;
    if (this.data.selected < 0) {
      wx.showToast({ title: "请先选择答案", icon: "none" });
      return;
    }
    const correct = this.data.selected === this.data.answerIndex;
    this.setData({ submitted: true, correct });
    try {
      const state = wx.getStorageSync("penny_mini_progress_v1") || { completedTopics: [], attempts: 0 };
      wx.setStorageSync("penny_mini_progress_v1", {
        completedTopics: Array.isArray(state.completedTopics) ? state.completedTopics : [],
        attempts: (Number(state.attempts) || 0) + 1
      });
    } catch (error) {
      wx.showToast({ title: "本机记录暂不可用", icon: "none" });
    }
  },

  retry() {
    this.setData({ selected: -1, submitted: false, correct: false });
  }
});