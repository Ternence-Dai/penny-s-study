const { getLesson, lessons, getQuestionCardIds } = require("../../utils/content");
const { normalizeProgressState, markLessonVisited } = require("../../utils/progress");
const { getVisualLesson } = require("../../utils/visual-lessons");

const PROGRESS_KEY = "penny_mini_progress_v1";

const validLessonIds = new Set(Object.keys(lessons));
const validQuestionIds = new Set(getQuestionCardIds());

Page({
  data: { lesson: null, completed: false, visualLesson: null, visualStepIndex: 0, visualStep: null },

  onLoad(options) {
    const lessonId = options && typeof options.id === "string" ? options.id : "";
    const lesson = lessonId ? getLesson(lessonId) : null;
    if (!lesson) {
      this.setData({ lesson: null, completed: false, visualLesson: null, visualStep: null });
      wx.showToast({ title: "课程不存在或尚未开放", icon: "none" });
      return;
    }
    const visualLesson = getVisualLesson(lesson.id);
    if (!visualLesson) {
      this.setData({ lesson: null, completed: false, visualLesson: null, visualStep: null });
      wx.showToast({ title: "本课图解暂不可用", icon: "none" });
      return;
    }
    this.setData({ lesson, visualLesson, visualStepIndex: 0, visualStep: visualLesson.steps[0] });
    this.recordRecentVisit(lesson.id);
    this.refreshProgress();
  },

  onShow() {
    if (this.data.lesson) this.refreshProgress();
  },

  recordRecentVisit(lessonId) {
    try {
      const next = markLessonVisited(
        wx.getStorageSync(PROGRESS_KEY),
        lessonId,
        new Date().toISOString(),
        validLessonIds,
        validQuestionIds
      );
      wx.setStorageSync(PROGRESS_KEY, next);
    } catch (error) {
      wx.showToast({ title: "课程已打开，继续学习记录未保存", icon: "none" });
    }
  },

  refreshProgress() {
    const id = this.data.lesson && this.data.lesson.id;
    if (!id) return;
    try {
      const state = normalizeProgressState(
        wx.getStorageSync("penny_mini_progress_v1"),
        validLessonIds,
        validQuestionIds
      );
      this.setData({ completed: state.completedTopics.includes(id) });
    } catch (error) {
      this.setData({ completed: false });
    }
  },

  toggleComplete() {
    const lesson = this.data.lesson;
    if (!lesson) return;
    const id = lesson.id;
    try {
      const state = normalizeProgressState(
        wx.getStorageSync("penny_mini_progress_v1"),
        validLessonIds,
        validQuestionIds
      );
      const next = state.completedTopics.includes(id)
        ? state.completedTopics.filter(item => item !== id)
        : state.completedTopics.concat(id);
      wx.setStorageSync("penny_mini_progress_v1", {
        ...state,
        completedTopics: next
      });
      this.setData({ completed: next.includes(id) });
      wx.showToast({ title: next.includes(id) ? "已记录完成" : "已取消完成", icon: "success" });
    } catch (error) {
      wx.showToast({ title: "本机存储不可用", icon: "none" });
    }
  },

  selectVisualStep(event) {
    const index = Number(event && event.currentTarget && event.currentTarget.dataset
      ? event.currentTarget.dataset.index
      : NaN);
    const steps = this.data.visualLesson && this.data.visualLesson.steps;
    if (!Number.isSafeInteger(index) || !Array.isArray(steps) || index < 0 || index >= steps.length) {
      wx.showToast({ title: "图解步骤无效", icon: "none" });
      return;
    }
    this.setData({ visualStepIndex: index, visualStep: steps[index] });
  },

  openPractice() {
    const lesson = this.data.lesson;
    if (!lesson || !lesson.quiz) {
      wx.showToast({ title: "本课自测暂不可用", icon: "none" });
      return;
    }
    wx.navigateTo({ url: "/pages/practice/index?id=" + encodeURIComponent(lesson.id) });
  },

  copySource() {
    const url = this.data.lesson && this.data.lesson.source && this.data.lesson.source.url;
    if (!url) {
      wx.showToast({ title: "来源链接暂不可用", icon: "none" });
      return;
    }
    wx.setClipboardData({
      data: url,
      success: () => wx.showToast({ title: "来源链接已复制", icon: "success" })
    });
  }
});
