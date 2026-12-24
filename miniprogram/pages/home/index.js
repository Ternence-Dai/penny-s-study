const { domains, lessons } = require("../../utils/content");
const { normalizeProgressState } = require("../../utils/progress");

Page({
  data: {
    domains,
    featured: lessons.functions,
    progress: 0,
    lessonTotal: Object.keys(lessons).length,
    progressPercent: 0
  },

  onShow() {
    try {
      const state = normalizeProgressState(
        wx.getStorageSync("penny_mini_progress_v1"),
        new Set(Object.keys(lessons))
      );
      const count = state.completedTopics.length;
      const total = Object.keys(lessons).length;
      this.setData({
        progress: count,
        lessonTotal: total,
        progressPercent: total ? Math.min(100, Math.round(count / total * 100)) : 0
      });
    } catch (error) {
      this.setData({ progress: 0, lessonTotal: Object.keys(lessons).length, progressPercent: 0 });
    }
  },

  openSubjects() {
    wx.switchTab({ url: "/pages/subjects/index" });
  },

  openLesson() {
    wx.navigateTo({ url: "/pages/lesson/index?id=functions" });
  }
});