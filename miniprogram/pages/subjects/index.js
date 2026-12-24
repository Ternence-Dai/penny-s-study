const {
  domains,
  lessons,
  getLessonsForDomain,
  getQuestionCardIds
} = require("../../utils/content");
const { normalizeProgressState } = require("../../utils/progress");

const STORAGE_KEY = "penny_mini_progress_v1";
const validLessonIds = new Set(Object.keys(lessons));
const validQuestionIds = new Set(getQuestionCardIds());

function buildDomainCatalog(progress) {
  return domains.map(domain => {
    const completed = new Set(progress.completedTopics);
    const availableLessons = getLessonsForDomain(domain.id).map(lesson => ({
      id: lesson.id,
      title: lesson.title,
      duration: lesson.duration,
      level: lesson.level,
      objectivePreview: lesson.objectives[0],
      visualTitle: lesson.visual.title,
      sectionCount: lesson.sections.length,
      questionCount: lesson.quiz.questions.length,
      sourcePublisher: lesson.source.publisher,
      completed: completed.has(lesson.id),
      reviewLabel: lesson.reviewStatus === "review-needed" ? "待学科审校" : "已审校"
    }));
    return {
      ...domain,
      lessons: availableLessons,
      lessonCount: availableLessons.length,
      completedCount: availableLessons.filter(lesson => lesson.completed).length
    };
  });
}

Page({
  data: {
    domains: [],
    lessonTotal: Object.keys(lessons).length,
    questionTotal: getQuestionCardIds().length,
    completedLessons: 0
  },

  onShow() {
    this.refreshCatalog();
  },

  refreshCatalog() {
    let progress;
    try {
      progress = normalizeProgressState(
        wx.getStorageSync(STORAGE_KEY),
        validLessonIds,
        validQuestionIds
      );
    } catch (error) {
      progress = normalizeProgressState(null, validLessonIds, validQuestionIds);
    }
    const catalog = buildDomainCatalog(progress);
    this.setData({
      domains: catalog,
      lessonTotal: Object.keys(lessons).length,
      questionTotal: validQuestionIds.size,
      completedLessons: progress.completedTopics.length
    });
  },

  openLesson(event) {
    const id = event && event.currentTarget && event.currentTarget.dataset
      ? event.currentTarget.dataset.id
      : "";
    if (typeof id !== "string" || !validLessonIds.has(id)) {
      wx.showToast({ title: "课程不存在或暂未开放", icon: "none" });
      return;
    }
    wx.navigateTo({ url: "/pages/lesson/index?id=" + encodeURIComponent(id) });
  }
});
