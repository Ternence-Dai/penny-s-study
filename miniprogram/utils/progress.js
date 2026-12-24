function normalizeProgressState(value, validLessonIds) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const validIds = validLessonIds instanceof Set ? validLessonIds : new Set();
  const completedTopics = Array.isArray(source.completedTopics)
    ? [...new Set(source.completedTopics.filter(id => typeof id === "string" && validIds.has(id)))]
    : [];
  const attempts = Number.isSafeInteger(source.attempts) && source.attempts >= 0
    ? source.attempts
    : 0;
  return { ...source, completedTopics, attempts };
}

module.exports = { normalizeProgressState };
