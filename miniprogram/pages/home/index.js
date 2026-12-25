const { domains, lessons, getLesson, getDomain, getQuestionCardIds } = require("../../utils/content");
const { normalizeProgressState } = require("../../utils/progress");
const { getDueQuestionReviews } = require("../../utils/review");

const validLessonIds = new Set(Object.keys(lessons));
const validQuestionIds = new Set(getQuestionCardIds());

Page({
  data: {
    domains,
    featured: lessons.functions,
    continueLesson: { ...lessons.functions, domainName: "数学与统计", domainIcon: "∑" },
    continueLabel: "开始第一课",
    lastLessonVisitedAt: "",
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
      const recentLesson = state.lastLessonId ? getLesson(state.lastLessonId) : null;
      const continueLesson = recentLesson || lessons.functions;
      const continueDomain = getDomain(continueLesson.domainId);
      const dueReviewCount = getDueQuestionReviews(
        state.questionReviews,
        Date.now(),
        validQuestionIds
      ).length;
      this.setData({
        progress: count,
        lessonTotal: total,
        continueLesson: {
          ...continueLesson,
          domainName: continueDomain ? continueDomain.name : continueLesson.domainId,
          domainIcon: continueDomain ? continueDomain.icon : "∑"
        },
        continueLabel: recentLesson ? "继续上次学习" : "开始第一课",
        lastLessonVisitedAt: recentLesson ? state.lastLessonVisitedAt : "",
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
    const lessonId = this.data.continueLesson && this.data.continueLesson.id
      ? this.data.continueLesson.id
      : "functions";
    wx.navigateTo({ url: "/pages/lesson/index?id=" + encodeURIComponent(lessonId) });
  },

  openDueReview() {
    if (!this.data.dueReviewCount) {
      wx.showToast({ title: "今天暂无到期复习", icon: "none" });
      return;
    }
    wx.navigateTo({ url: "/pages/practice/index?mode=due" });
  }
});
