const { getLesson } = require("../../utils/content");

Page({
  data: { lesson: null, completed: false },

  onLoad(options) {
    const lesson = getLesson(options.id || "functions");
    if (!lesson) {
      this.setData({ lesson: null });
      wx.showToast({ title: "课程不存在或尚未开放", icon: "none" });
      return;
    }
    this.setData({ lesson });
    this.refreshProgress();
  },

  onShow() {
    if (this.data.lesson) this.refreshProgress();
  },

  refreshProgress() {
    const id = this.data.lesson && this.data.lesson.id;
    if (!id) return;
    try {
      const state = wx.getStorageSync("penny_mini_progress_v1") || { completedTopics: [] };
      this.setData({
        completed: Array.isArray(state.completedTopics) && state.completedTopics.includes(id)
      });
    } catch (error) {
      this.setData({ completed: false });
    }
  },

  toggleComplete() {
    const lesson = this.data.lesson;
    if (!lesson) return;
    const id = lesson.id;
    try {
      const state = wx.getStorageSync("penny_mini_progress_v1") || { completedTopics: [], attempts: 0 };
      const current = Array.isArray(state.completedTopics) ? state.completedTopics : [];
      const next = current.includes(id) ? current.filter(item => item !== id) : current.concat(id);
      wx.setStorageSync("penny_mini_progress_v1", {
        completedTopics: next,
        attempts: Number(state.attempts) || 0
      });
      this.setData({ completed: next.includes(id) });
      wx.showToast({ title: next.includes(id) ? "已记录完成" : "已取消完成", icon: "success" });
    } catch (error) {
      wx.showToast({ title: "本机存储不可用", icon: "none" });
    }
  },

  openPractice() {
    const lesson = this.data.lesson;
    if (!lesson || !lesson.quiz) {
      wx.showToast({ title: "本课自测暂不可用", icon: "none" });
      return;
    }
    wx.navigateTo({ url: "/pages/practice/index?id=" + lesson.id });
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