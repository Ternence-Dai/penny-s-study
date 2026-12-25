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
  return { ...source, completedTopics, attempts, questionReviews };
}

module.exports = { normalizeProgressState };
