const { domains, lessons, getQuestionCardIds } = require("../../utils/content");
const { normalizeProgressState } = require("../../utils/progress");
const { getDueQuestionReviews } = require("../../utils/review");

const validLessonIds = new Set(Object.keys(lessons));
const validQuestionIds = new Set(getQuestionCardIds());

Page({
  data: {
    domains,
    featured: lessons.functions,
    progress: 0,
    lessonTotal: Object.keys(lessons).length,
    progressPercent: 0,
    dueReviewCount: 0
  },

  onShow() {
    try {
      const state = normalizeProgressState(
        wx.getStorageSync("penny_mini_progress_v1"),
        validLessonIds,
        validQuestionIds
      );
      const count = state.completedTopics.length;
      const total = Object.keys(lessons).length;
      const dueReviewCount = getDueQuestionReviews(
        state.questionReviews,
        Date.now(),
        validQuestionIds
      ).length;
      this.setData({
        progress: count,
        lessonTotal: total,
        progressPercent: total ? Math.min(100, Math.round(count / total * 100)) : 0,
        dueReviewCount
      });
    } catch (error) {
      this.setData({ progress: 0, lessonTotal: Object.keys(lessons).length, progressPercent: 0, dueReviewCount: 0 });
    }
  },

  openSubjects() {
    wx.switchTab({ url: "/pages/subjects/index" });
  },

  openLesson() {
    wx.navigateTo({ url: "/pages/lesson/index?id=functions" });
  },

  openDueReview() {
    if (!this.data.dueReviewCount) {
      wx.showToast({ title: "今天暂无到期复习", icon: "none" });
      return;
    }
    wx.navigateTo({ url: "/pages/practice/index?mode=due" });
  }
});
