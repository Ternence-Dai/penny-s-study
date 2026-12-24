const { lessons, getQuestionCardIds } = require("../../utils/content");
const { normalizeProgressState } = require("../../utils/progress");
const { getDueQuestionReviews } = require("../../utils/review");

const validLessonIds = new Set(Object.keys(lessons));
const validQuestionIds = new Set(getQuestionCardIds());

Page({
  data: { completed: 0, attempts: 0, dueReviews: 0, reviewedQuestions: 0 },

  onShow() {
    try {
      const state = normalizeProgressState(
        wx.getStorageSync("penny_mini_progress_v1"),
        validLessonIds,
        validQuestionIds
      );
      this.setData({
        completed: state.completedTopics.length,
        attempts: state.attempts,
        dueReviews: getDueQuestionReviews(state.questionReviews, Date.now(), validQuestionIds).length,
        reviewedQuestions: Object.keys(state.questionReviews).length
      });
    } catch (error) {
      this.setData({ completed: 0, attempts: 0, dueReviews: 0, reviewedQuestions: 0 });
    }
  },

  clearProgress() {
    wx.showModal({
      title: "清除本机学习记录？",
      content: "此操作只清除当前设备中的学习进度、练习次数和复习计划，且无法恢复。",
      success: result => {
        if (!result.confirm) return;
        try {
          wx.setStorageSync("penny_mini_progress_v1", {
            completedTopics: [],
            attempts: 0,
            questionReviews: {},
            lastQuiz: null
          });
          this.onShow();
          wx.showToast({ title: "已清除", icon: "success" });
        } catch (error) {
          wx.showToast({ title: "清除失败", icon: "none" });
        }
      }
    });
  }
});
