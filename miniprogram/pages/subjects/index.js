const { domains, getLessonsForDomain } = require("../../utils/content");

Page({
  data: {
    domains: domains.map(domain => ({
      ...domain,
      lessonCount: getLessonsForDomain(domain.id).length
    }))
  },

  openDomain(event) {
    const id = event.currentTarget.dataset.id;
    const availableLessons = getLessonsForDomain(id);
    if (!availableLessons.length) {
      wx.showToast({ title: "该学科暂时没有可用课程", icon: "none" });
      return;
    }
    if (availableLessons.length === 1) {
      wx.navigateTo({ url: "/pages/lesson/index?id=" + availableLessons[0].id });
      return;
    }
    wx.showActionSheet({
      itemList: availableLessons.map(lesson => lesson.title),
      success: result => {
        const selected = availableLessons[result.tapIndex];
        if (selected) wx.navigateTo({ url: "/pages/lesson/index?id=" + selected.id });
      }
    });
  }
});