const { normalizeQuestionReviewRecords } = require("./review");

function normalizeProgressState(value, validLessonIds, validQuestionIds) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const validIds = validLessonIds && typeof validLessonIds.has === "function" ? validLessonIds : new Set();
  const questionIds = validQuestionIds && typeof validQuestionIds.has === "function" ? validQuestionIds : new Set();
  const completedTopics = Array.isArray(source.completedTopics)
    ? [...new Set(source.completedTopics.filter(id => typeof id === "string" && validIds.has(id)))]
    : [];
  const attempts = Number.isSafeInteger(source.attempts) && source.attempts >= 0
    ? source.attempts
    : 0;
  const questionReviews = normalizeQuestionReviewRecords(source.questionReviews, questionIds);
  const lastLessonId = typeof source.lastLessonId === "string" && validIds.has(source.lastLessonId)
    ? source.lastLessonId
    : "";
  const visitedTimestamp = lastLessonId && typeof source.lastLessonVisitedAt === "string"
    ? Date.parse(source.lastLessonVisitedAt)
    : NaN;
  const lastLessonVisitedAt = Number.isFinite(visitedTimestamp)
    ? new Date(visitedTimestamp).toISOString()
    : "";
  return { ...source, completedTopics, attempts, questionReviews, lastLessonId, lastLessonVisitedAt };
}

function markLessonVisited(value, lessonId, visitedAt, validLessonIds, validQuestionIds) {
  const validIds = validLessonIds && typeof validLessonIds.has === "function" ? validLessonIds : new Set();
  if (typeof lessonId !== "string" || !validIds.has(lessonId)) {
    throw new Error("课程编号无效，无法记录最近学习");
  }
  const timestamp = typeof visitedAt === "string" ? Date.parse(visitedAt) : NaN;
  if (!Number.isFinite(timestamp)) throw new Error("最近学习时间无效");
  const state = normalizeProgressState(value, validIds, validQuestionIds);
  return {
    ...state,
    lastLessonId: lessonId,
    lastLessonVisitedAt: new Date(timestamp).toISOString()
  };
}

module.exports = { normalizeProgressState, markLessonVisited };
