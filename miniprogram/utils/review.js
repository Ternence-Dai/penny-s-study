const DAY_MS = 86400000;
const MAX_REVIEW_RECORDS = 500;

function parseReviewTimestamp(value) {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.\d{1,3})?)?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (month < 1 || month > 12 || day < 1 || day > days[month - 1]) return null;
  if (match[7] !== "Z") {
    const hour = Number(match[9]);
    const minute = Number(match[10]);
    if (minute > 59 || hour > 14 || (hour === 14 && minute !== 0) ||
        (match[8] === "-" && hour === 0 && minute === 0)) return null;
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return null;
  const yearUTC = new Date(timestamp).getUTCFullYear();
  if (yearUTC < 0 || yearUTC > 9999) return null;
  return timestamp;
}

function nextReviewDate({ reviewedAt, quality, previousIntervalDays = 0 }) {
  const reviewedTimestamp = parseReviewTimestamp(reviewedAt);
  if (reviewedTimestamp === null) {
    throw new TypeError("reviewedAt must be a valid ISO timestamp with an explicit timezone");
  }
  if (!Number.isSafeInteger(quality) || quality < 0 || quality > 5) {
    throw new RangeError("quality must be an integer from 0 to 5");
  }
  if (!Number.isSafeInteger(previousIntervalDays) || previousIntervalDays < 0 || previousIntervalDays > 3650) {
    throw new RangeError("previousIntervalDays must be a safe integer from 0 to 3650");
  }
  const interval = quality < 3 ? 1 : previousIntervalDays === 0 ? 1
    : Math.min(3650, Math.max(1, Math.round(previousIntervalDays * (quality >= 4 ? 2.5 : 1.5))));
  const due = new Date(reviewedTimestamp + interval * DAY_MS);
  if (!Number.isFinite(due.getTime()) || due.getUTCFullYear() < 0 || due.getUTCFullYear() > 9999) {
    throw new RangeError("review due date is outside the supported UTC year range");
  }
  return Object.freeze({ intervalDays: interval, dueAt: due.toISOString() });
}

function normalizeQuestionReviewRecords(value, validQuestionIds) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      !validQuestionIds || typeof validQuestionIds.has !== "function") return {};
  const records = [];
  for (const [cardId, entry] of Object.entries(value)) {
    if (!validQuestionIds.has(cardId) || !entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const reviewedTimestamp = parseReviewTimestamp(entry.reviewedAt);
    const dueTimestamp = parseReviewTimestamp(entry.dueAt);
    if (reviewedTimestamp === null || dueTimestamp === null) continue;
    if (!Number.isSafeInteger(entry.intervalDays) || entry.intervalDays < 1 || entry.intervalDays > 3650) continue;
    if (dueTimestamp !== reviewedTimestamp + entry.intervalDays * DAY_MS) continue;
    if (!Number.isSafeInteger(entry.reviewCount) || entry.reviewCount < 1 || entry.reviewCount > 1000000) continue;
    if (!Number.isSafeInteger(entry.lastQuality) || entry.lastQuality < 0 || entry.lastQuality > 5) continue;
    if (typeof entry.lastCorrect !== "boolean" || entry.lastCorrect !== (entry.lastQuality >= 3)) continue;
    records.push({
      cardId,
      reviewedAt: entry.reviewedAt,
      dueAt: entry.dueAt,
      intervalDays: entry.intervalDays,
      reviewCount: entry.reviewCount,
      lastQuality: entry.lastQuality,
      lastCorrect: entry.lastCorrect,
      reviewedTimestamp
    });
  }
  records.sort((left, right) => right.reviewedTimestamp - left.reviewedTimestamp || left.cardId.localeCompare(right.cardId));
  const normalized = {};
  for (const entry of records.slice(0, MAX_REVIEW_RECORDS)) {
    normalized[entry.cardId] = {
      reviewedAt: entry.reviewedAt,
      dueAt: entry.dueAt,
      intervalDays: entry.intervalDays,
      reviewCount: entry.reviewCount,
      lastQuality: entry.lastQuality,
      lastCorrect: entry.lastCorrect
    };
  }
  return normalized;
}

function recordQuestionReviews(records, outcomes, reviewedAt, validQuestionIds) {
  if (!Array.isArray(outcomes) || outcomes.length > 100) {
    throw new TypeError("outcomes must be an array of at most 100 question results");
  }
  const reviewedTimestamp = parseReviewTimestamp(reviewedAt);
  if (reviewedTimestamp === null) {
    throw new TypeError("reviewedAt must be a valid ISO timestamp with an explicit timezone");
  }
  const next = normalizeQuestionReviewRecords(records, validQuestionIds);
  const seen = new Set();
  for (const outcome of outcomes) {
    if (!outcome || typeof outcome !== "object" || Array.isArray(outcome) ||
        typeof outcome.cardId !== "string" || !validQuestionIds.has(outcome.cardId) ||
        typeof outcome.correct !== "boolean") {
      throw new TypeError("each review outcome must identify a valid question and boolean result");
    }
    if (seen.has(outcome.cardId)) throw new TypeError("a question may be scheduled only once per session");
    seen.add(outcome.cardId);
    const previous = next[outcome.cardId];
    const quality = outcome.correct ? 4 : 1;
    const plan = nextReviewDate({
      reviewedAt,
      quality,
      previousIntervalDays: previous ? previous.intervalDays : 0
    });
    next[outcome.cardId] = {
      reviewedAt,
      dueAt: plan.dueAt,
      intervalDays: plan.intervalDays,
      reviewCount: previous ? previous.reviewCount + 1 : 1,
      lastQuality: quality,
      lastCorrect: outcome.correct
    };
  }
  return next;
}

function getDueQuestionReviews(records, nowMs, validQuestionIds, limit = 100) {
  if (!Number.isSafeInteger(nowMs) || nowMs < 0) {
    throw new RangeError("nowMs must be a non-negative safe integer timestamp");
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new RangeError("limit must be an integer from 1 to 100");
  }
  const normalized = normalizeQuestionReviewRecords(records, validQuestionIds);
  return Object.entries(normalized)
    .filter((entry) => Date.parse(entry[1].dueAt) <= nowMs)
    .map(([cardId, record]) => {
      const separator = cardId.lastIndexOf(":");
      const questionIndex = Number(cardId.slice(separator + 1));
      return {
        cardId,
        lessonId: cardId.slice(0, separator),
        questionIndex,
        dueAt: record.dueAt,
        intervalDays: record.intervalDays,
        reviewCount: record.reviewCount
      };
    })
    .sort((left, right) => Date.parse(left.dueAt) - Date.parse(right.dueAt) || left.cardId.localeCompare(right.cardId))
    .slice(0, limit);
}

module.exports = {
  nextReviewDate,
  normalizeQuestionReviewRecords,
  recordQuestionReviews,
  getDueQuestionReviews
};
