const { domains, lessons, getLesson, getDomain, getQuestionCardIds } = require("../../utils/content");
const { normalizeProgressState } = require("../../utils/progress");
const { getDueQuestionReviews } = require("../../utils/review");
const { getVisualLesson } = require("../../utils/visual-lessons");
const { selectDailyLesson } = require("../../utils/daily-recommendation.cjs");

const validLessonIds = new Set(Object.keys(lessons));
const validQuestionIds = new Set(getQuestionCardIds());

function localDateKey(date) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) return "";
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function buildDailyLesson(selection) {
  const lesson = selection && selection.lesson;
  if (!lesson) return null;
  const domain = getDomain(lesson.domainId);
  const visual = getVisualLesson(lesson.id);
  return {
    ...lesson,
    domainName: domain ? domain.name : lesson.domainId,
    domainIcon: domain ? domain.icon : "✦",
    visualAsset: visual ? visual.asset : "",
    visualAlt: visual ? visual.alt : "",
    visualTitle: visual ? visual.title : (lesson.visual ? lesson.visual.title : ""),
    objectivePreview: Array.isArray(lesson.objectives) ? (lesson.objectives[0] || "") : "",
    modeLabel: selection.mode === "review" ? "已完成课程 · 今日回顾" : "未完成课程 · 今日推荐"
  };
}

Page({
  data: {
    domains,
    dailyLesson: null,
    dailyCycleLabel: "未完成课程优先 · 每日轮换",
    dailyPendingCount: 0,
    hasContinueLesson: false,
    continueLesson: null,
    continueLabel: "继续上次学习",
    lastLessonVisitedAt: "",
    progress: 0,
    lessonTotal: Object.keys(lessons).length,
    progressPercent: 0,
    dueReviewCount: 0
  },

  onShow() {
    let state;
    try {
      state = normalizeProgressState(
        wx.getStorageSync("penny_mini_progress_v1"),
        validLessonIds,
        validQuestionIds
      );
    } catch (error) {
      state = normalizeProgressState(null, validLessonIds, validQuestionIds);
    }

    const count = state.completedTopics.length;
    const total = Object.keys(lessons).length;
    const recentLesson = state.lastLessonId ? getLesson(state.lastLessonId) : null;
    const continueDomain = recentLesson ? getDomain(recentLesson.domainId) : null;
    const dailySelection = selectDailyLesson(
      Object.values(lessons),
      state.completedTopics,
      localDateKey(new Date())
    );
    const dailyLesson = buildDailyLesson(dailySelection);
    const dueReviewCount = getDueQuestionReviews(
      state.questionReviews,
      Date.now(),
      validQuestionIds
    ).length;

    this.setData({
      dailyLesson,
      dailyCycleLabel: dailySelection.mode === "review"
        ? "全部课程已完成 · 按日回顾轮换"
        : "未完成课程优先 · 每日轮换",
      dailyPendingCount: dailySelection.pendingCount,
      hasContinueLesson: Boolean(recentLesson),
      continueLesson: recentLesson ? {
        ...recentLesson,
        domainName: continueDomain ? continueDomain.name : recentLesson.domainId,
        domainIcon: continueDomain ? continueDomain.icon : "✦"
      } : null,
      continueLabel: "继续上次学习",
      lastLessonVisitedAt: recentLesson ? state.lastLessonVisitedAt : "",
      progress: count,
      lessonTotal: total,
      progressPercent: total ? Math.min(100, Math.round(count / total * 100)) : 0,
      dueReviewCount
    });
  },

  openSubjects() {
    wx.switchTab({ url: "/pages/subjects/index" });
  },

  openDailyLesson() {
    const lessonId = this.data.dailyLesson && this.data.dailyLesson.id;
    if (typeof lessonId !== "string" || !validLessonIds.has(lessonId)) {
      wx.showToast({ title: "今日课程暂不可用", icon: "none" });
      return;
    }
    wx.navigateTo({ url: "/pages/lesson/index?id=" + encodeURIComponent(lessonId) });
  },

  openLesson() {
    const lessonId = this.data.continueLesson && this.data.continueLesson.id;
    if (typeof lessonId !== "string" || !validLessonIds.has(lessonId)) {
      wx.showToast({ title: "没有可继续的课程", icon: "none" });
      return;
    }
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
