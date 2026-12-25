function dateOrdinal(dateKey) {
  if (typeof dateKey !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const parts = dateKey.split("-").map(Number);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(parts[0], parts[1] - 1, parts[2]);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dateKey) return null;
  return Math.floor(date.getTime() / 86400000);
}

function selectDailyLesson(lessonList, completedIds, dateKey) {
  const ordinal = dateOrdinal(dateKey);
  const seen = new Set();
  const catalog = [];
  (Array.isArray(lessonList) ? lessonList : []).forEach(lesson => {
    if (!lesson || typeof lesson !== "object" || typeof lesson.id !== "string") return;
    const id = lesson.id.trim();
    if (!id || seen.has(id)) return;
    seen.add(id);
    catalog.push(lesson);
  });

  if (ordinal === null || catalog.length === 0) {
    return {
      lesson: null,
      mode: "unavailable",
      catalogCount: catalog.length,
      pendingCount: 0,
      rotationIndex: -1
    };
  }

  const completed = new Set(
    Array.isArray(completedIds)
      ? completedIds.filter(id => typeof id === "string")
      : []
  );
  const pending = catalog.filter(lesson => !completed.has(lesson.id));
  const pool = pending.length > 0 ? pending : catalog;
  const rotationIndex = ((ordinal % pool.length) + pool.length) % pool.length;

  return {
    lesson: pool[rotationIndex],
    mode: pending.length > 0 ? "discover" : "review",
    catalogCount: catalog.length,
    pendingCount: pending.length,
    rotationIndex
  };
}

module.exports = { selectDailyLesson, dateOrdinal };
