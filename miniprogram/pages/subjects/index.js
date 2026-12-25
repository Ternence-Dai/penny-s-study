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
const progressFilterIds = new Set(["all", "incomplete", "completed"]);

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

function includesQuery(value, query) {
  return String(value == null ? "" : value).toLocaleLowerCase().includes(query);
}

function filterCatalog(catalog, query, domainId, progressFilter) {
  return catalog.reduce((visible, domain) => {
    if (domainId !== "all" && domain.id !== domainId) return visible;
    const domainMatches = query && [
      domain.id, domain.name, domain.en, domain.topicSummary
    ].some(value => includesQuery(value, query));
    const matchingLessons = domain.lessons.filter(lesson => {
      if (progressFilter === "completed" && !lesson.completed) return false;
      if (progressFilter === "incomplete" && lesson.completed) return false;
      if (!query || domainMatches) return true;
      return [
        lesson.id, lesson.title, lesson.objectivePreview, lesson.visualTitle,
        lesson.sourcePublisher, lesson.duration, lesson.level
      ].some(value => includesQuery(value, query));
    });
    if (matchingLessons.length) visible.push({ ...domain, lessons: matchingLessons });
    return visible;
  }, []);
}

Page({
  data: {
    domains: [],
    domainOptions: [],
    progressOptions: [
      { id: "all", label: "全部进度" },
      { id: "incomplete", label: "未完成" },
      { id: "completed", label: "已完成" }
    ],
    searchText: "",
    selectedDomainId: "all",
    progressFilter: "all",
    lessonTotal: Object.keys(lessons).length,
    questionTotal: getQuestionCardIds().length,
    completedLessons: 0,
    visibleLessonCount: 0,
    hasActiveFilters: false,
    hasResults: true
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
    this._catalogDomains = buildDomainCatalog(progress);
    this.setData({
      domainOptions: [{ id: "all", name: "全部学科" }].concat(
        this._catalogDomains.map(domain => ({ id: domain.id, name: domain.name }))
      ),
      lessonTotal: Object.keys(lessons).length,
      questionTotal: validQuestionIds.size,
      completedLessons: progress.completedTopics.length
    });
    this.applyFilters();
  },

  applyFilters() {
    const query = String(this.data.searchText || "").trim().toLocaleLowerCase();
    const domainId = this.data.selectedDomainId || "all";
    const progressFilter = progressFilterIds.has(this.data.progressFilter)
      ? this.data.progressFilter
      : "all";
    const domainsVisible = filterCatalog(
      this._catalogDomains || [],
      query,
      domainId,
      progressFilter
    );
    const visibleLessonCount = domainsVisible.reduce(
      (total, domain) => total + domain.lessons.length,
      0
    );
    this.setData({
      domains: domainsVisible,
      visibleLessonCount,
      hasResults: visibleLessonCount > 0,
      hasActiveFilters: Boolean(query || domainId !== "all" || progressFilter !== "all")
    });
  },

  onSearchInput(event) {
    const value = event && event.detail ? event.detail.value : "";
    this.setData({ searchText: typeof value === "string" ? value : "" });
    this.applyFilters();
  },

  selectDomain(event) {
    const id = event && event.currentTarget && event.currentTarget.dataset
      ? event.currentTarget.dataset.id
      : "all";
    const validDomain = id === "all" || (this._catalogDomains || []).some(domain => domain.id === id);
    this.setData({ selectedDomainId: validDomain ? id : "all" });
    this.applyFilters();
  },

  selectProgressFilter(event) {
    const id = event && event.currentTarget && event.currentTarget.dataset
      ? event.currentTarget.dataset.id
      : "all";
    this.setData({ progressFilter: progressFilterIds.has(id) ? id : "all" });
    this.applyFilters();
  },

  clearFilters() {
    this.setData({
      searchText: "",
      selectedDomainId: "all",
      progressFilter: "all"
    });
    this.applyFilters();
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
