function resolvePracticeRoute(options, getLesson) {
  if (options && typeof options === "object" && options.mode === "due") {
    return { mode: "due" };
  }

  if (!options || typeof options !== "object" ||
      typeof options.id !== "string" || options.id.trim() === "") {
    return { mode: "invalid", reason: "missing-id" };
  }

  if (typeof getLesson !== "function") {
    return { mode: "invalid", reason: "resolver-unavailable" };
  }

  const lesson = getLesson(options.id.trim());
  if (!lesson) return { mode: "invalid", reason: "unknown-lesson" };
  if (!lesson.quiz) return { mode: "invalid", reason: "quiz-unavailable" };

  return { mode: "lesson", lesson };
}

module.exports = { resolvePracticeRoute };
