import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const moduleRecord = { exports: {} };
const helperPath = new URL("../miniprogram/utils/daily-recommendation.js", import.meta.url);
vm.runInNewContext(
  readFileSync(helperPath, "utf8"),
  { module: moduleRecord, exports: moduleRecord.exports, Set, Date, Number, Math, String },
  { filename: "miniprogram/utils/daily-recommendation.js", timeout: 1000 }
);
const { selectDailyLesson, dateOrdinal } = moduleRecord.exports;

const lessons = [
  { id: "functions", title: "函数与变化" },
  { id: "energy", title: "能量守恒" },
  { id: "galvanic", title: "原电池" },
  { id: "exoplanets", title: "系外行星" }
];

test("daily recommendation is deterministic for the same local date", () => {
  const first = selectDailyLesson(lessons, [], "2026-12-25");
  const repeated = selectDailyLesson(lessons, [], "2026-12-25");
  assert.equal(first.lesson.id, repeated.lesson.id);
  assert.equal(first.rotationIndex, repeated.rotationIndex);
  assert.equal(first.mode, "discover");
  assert.equal(first.pendingCount, 4);
});

test("daily recommendation rotates through the incomplete course pool", () => {
  const completed = ["functions"];
  const first = selectDailyLesson(lessons, completed, "2026-12-25");
  const next = selectDailyLesson(lessons, completed, "2026-12-26");
  assert.notEqual(first.lesson.id, "functions");
  assert.notEqual(next.lesson.id, "functions");
  assert.notEqual(first.lesson.id, next.lesson.id);
  assert.equal(first.pendingCount, 3);
  assert.equal(next.pendingCount, 3);
});

test("all completed courses switch the daily recommendation to review mode", () => {
  const result = selectDailyLesson(lessons, lessons.map(lesson => lesson.id), "2026-12-25");
  assert.equal(result.mode, "review");
  assert.equal(result.pendingCount, 0);
  assert.equal(result.catalogCount, lessons.length);
  assert.ok(lessons.some(lesson => lesson.id === result.lesson.id));
});

test("duplicate or malformed lesson entries do not distort the rotation pool", () => {
  const result = selectDailyLesson([
    lessons[0], { ...lessons[0], title: "duplicate" }, null, { id: " " }, lessons[1]
  ], [], "2026-12-25");
  assert.equal(result.catalogCount, 2);
  assert.ok(["functions", "energy"].includes(result.lesson.id));
});

test("invalid dates and empty catalogs return an explicit unavailable result", () => {
  assert.equal(dateOrdinal("2026-02-30"), null);
  assert.equal(selectDailyLesson(lessons, [], "2026-02-30").mode, "unavailable");
  const empty = selectDailyLesson([], [], "2026-12-25");
  assert.equal(empty.lesson, null);
  assert.equal(empty.mode, "unavailable");
});
