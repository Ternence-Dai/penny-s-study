import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {
  summarizeLearningTrajectory,
  TRAJECTORY_WINDOW_WEEKS,
  TRAJECTORY_MIN_WEEKLY_SAMPLE
} from "../src/domain/index.js";

// All fixtures are built from LOCAL calendar components at local noon,
// so day bucketing is exact in whatever timezone the suite runs in.
// "Today" for the fixtures is local 2026-11-30; the 12-week window is
// therefore local 2026-09-08 .. 2026-11-30.
const noon = (y, m, d) => new Date(y, m, d, 12).getTime();
const NOW = noon(2026, 10, 30);
const dayMs = (offsetFromToday) => {
  const base = new Date(2026, 10, 30, 12);
  base.setDate(base.getDate() + offsetFromToday);
  return base.getTime();
};
const entry = (id, correct, at) => ({ id, correct, at, state: { book: "none" } });
const CATS = { q1: "太阳系", q2: "太阳系", q3: "月相", q4: "恒星" };

test("trajectory: empty log yields a zeroed, well-formed summary", () => {
  const s = summarizeLearningTrajectory([], { nowMs: NOW, categoryById: CATS });
  assert.equal(s.windowWeeks, TRAJECTORY_WINDOW_WEEKS);
  assert.equal(s.windowStart, "2026-09-08");
  assert.equal(s.windowEnd, "2026-11-30");
  assert.equal(s.daily.length, 84);
  assert.ok(s.daily.every(cell => cell.count === 0));
  assert.equal(s.maxDailyCount, 0);
  assert.deepEqual(s.totals, {
    attempts: 0, correct: 0, accuracy: null, activeDays: 0,
    currentStreakDays: 0, longestStreakDays: 0, lastDay: null
  });
  assert.deepEqual(s.categories, []);
  assert.equal(s.uncategorizedAttempts, 0);
  assert.ok(Object.isFrozen(s) && Object.isFrozen(s.totals) && Object.isFrozen(s.daily));
});

test("trajectory: a single entry lands on today's heatmap cell", () => {
  const s = summarizeLearningTrajectory([entry("q1", true, NOW)], { nowMs: NOW, categoryById: CATS });
  assert.equal(s.totals.attempts, 1);
  assert.equal(s.totals.accuracy, 1);
  assert.equal(s.totals.activeDays, 1);
  assert.equal(s.totals.currentStreakDays, 1);
  assert.equal(s.totals.longestStreakDays, 1);
  assert.equal(s.totals.lastDay, "2026-11-30");
  assert.equal(s.daily[83].date, "2026-11-30");
  assert.equal(s.daily[83].count, 1);
  assert.equal(s.maxDailyCount, 1);
  // One attempt is far below the weekly sample floor: no accuracy shown.
  assert.equal(s.categories.length, 1);
  assert.equal(s.categories[0].weeks[11].attempts, 1);
  assert.equal(s.categories[0].weeks[11].accuracy, null);
  assert.equal(s.categories[0].weeks[11].sufficient, false);
});

test("trajectory: window boundary — start day counts, the day before only counts in totals", () => {
  const log = [
    entry("q1", true, dayMs(-83)),  // 2026-09-08, first window day
    entry("q1", false, dayMs(-84)), // 2026-09-07, just outside the window
    entry("q3", true, dayMs(-200))  // far outside: totals/streaks only
  ];
  const s = summarizeLearningTrajectory(log, { nowMs: NOW, categoryById: CATS });
  assert.equal(s.daily[0].date, "2026-09-08");
  assert.equal(s.daily[0].count, 1);
  assert.equal(s.daily.reduce((sum, c) => sum + c.count, 0), 1);
  assert.equal(s.totals.attempts, 3);
  assert.equal(s.totals.correct, 2);
  assert.equal(s.totals.activeDays, 3);
  const solar = s.categories.find(c => c.category === "太阳系");
  assert.equal(solar.totalAttempts, 1); // only the in-window one
  assert.equal(s.categories.find(c => c.category === "月相"), undefined);
});

test("trajectory: weekly accuracy appears only at the sample floor", () => {
  const log = [];
  // 太阳系： this week 5 attempts, 3 correct -> sufficient, 0.6
  for (let i = 0; i < 5; i++) log.push(entry("q1", i < 3, dayMs(-i)));
  // 月相： this week 4 attempts, all correct -> still insufficient
  for (let i = 0; i < 4; i++) log.push(entry("q3", true, dayMs(-i)));
  // 恒星： last week (offset -7..-13) 6 attempts, 6 correct -> 1
  for (let i = 0; i < 6; i++) log.push(entry("q4", true, dayMs(-7 - i)));
  const s = summarizeLearningTrajectory(log, { nowMs: NOW, categoryById: CATS });
  const byCat = Object.fromEntries(s.categories.map(c => [c.category, c]));
  assert.equal(byCat["太阳系"].weeks[11].sufficient, true);
  assert.equal(byCat["太阳系"].weeks[11].accuracy, 0.6);
  assert.equal(byCat["月相"].weeks[11].attempts, TRAJECTORY_MIN_WEEKLY_SAMPLE - 1);
  assert.equal(byCat["月相"].weeks[11].accuracy, null);
  assert.equal(byCat["月相"].weeks[11].sufficient, false);
  assert.equal(byCat["恒星"].weeks[10].accuracy, 1);
  assert.equal(byCat["恒星"].weeks[11].attempts, 0);
  // Categories sort by in-window volume, descending.
  assert.deepEqual(s.categories.map(c => c.category), ["恒星", "太阳系", "月相"]);
});

test("trajectory: streaks — current runs to today or yesterday, longest spans gaps", () => {
  const log = [
    entry("q1", true, dayMs(0)), entry("q1", true, dayMs(-1)), entry("q1", true, dayMs(-2)),
    entry("q1", true, dayMs(-10)), entry("q1", true, dayMs(-11)),
    entry("q1", true, dayMs(-12)), entry("q1", true, dayMs(-13))
  ];
  const s = summarizeLearningTrajectory(log, { nowMs: NOW, categoryById: CATS });
  assert.equal(s.totals.currentStreakDays, 3);
  assert.equal(s.totals.longestStreakDays, 4);
  assert.equal(s.totals.activeDays, 7);

  const yesterdayOnly = summarizeLearningTrajectory(
    [entry("q1", true, dayMs(-1)), entry("q1", true, dayMs(-2))], { nowMs: NOW, categoryById: CATS });
  assert.equal(yesterdayOnly.totals.currentStreakDays, 2);

  const stale = summarizeLearningTrajectory(
    [entry("q1", true, dayMs(-3))], { nowMs: NOW, categoryById: CATS });
  assert.equal(stale.totals.currentStreakDays, 0);
  assert.equal(stale.totals.longestStreakDays, 1);
});

test("trajectory: unknown question ids are counted apart, never dropped silently", () => {
  const log = [entry("ghost-1", true, NOW), entry("q1", false, NOW)];
  const s = summarizeLearningTrajectory(log, { nowMs: NOW, categoryById: CATS });
  assert.equal(s.uncategorizedAttempts, 1);
  assert.equal(s.totals.attempts, 2);
  assert.equal(s.daily[83].count, 2); // heatmap still counts every attempt
  assert.equal(s.categories.length, 1);
  assert.equal(s.categories[0].totalAttempts, 1);
});

test("trajectory: categoryById may be a Map", () => {
  const s = summarizeLearningTrajectory([entry("q1", true, NOW)],
    { nowMs: NOW, categoryById: new Map(Object.entries(CATS)) });
  assert.equal(s.categories[0].category, "太阳系");
});

test("trajectory: malformed input is rejected, never guessed", () => {
  assert.throws(() => summarizeLearningTrajectory("nope", { nowMs: NOW }), TypeError);
  assert.throws(() => summarizeLearningTrajectory([null], { nowMs: NOW }), TypeError);
  assert.throws(() => summarizeLearningTrajectory([{ id: "q1", at: NOW }], { nowMs: NOW }), TypeError);
  assert.throws(() => summarizeLearningTrajectory([{ id: "q1", correct: true, at: -1 }], { nowMs: NOW }), TypeError);
  assert.throws(() => summarizeLearningTrajectory([], { nowMs: -5 }), RangeError);
  assert.throws(() => summarizeLearningTrajectory([], { nowMs: 1.5 }), RangeError);
});

// ---- UI wiring: the real legacy-app trajectory block in a vm ----

const appSource = fs.readFileSync(new URL("../assets/js/legacy-app.js", import.meta.url), "utf8");
const blockStart = appSource.indexOf("/* ---------------- 学习轨迹（家长页只读聚合） ----------------");
const blockEnd = appSource.indexOf("/* ---------------- 学习轨迹结束 ---------------- */", blockStart);
assert.ok(blockStart >= 0 && blockEnd > blockStart, "trajectory block must exist in legacy-app.js");
const trajectoryBlock = appSource.slice(blockStart, blockEnd);

function makeTrajectoryApi({ childMode, log }) {
  const sandbox = {
    console: { warn() {}, error() {} },
    Q: [
      { id: "q1", category: "太阳系" }, { id: "q2", category: "太阳系" },
      { id: "q3", category: "月相" }, { id: "q4", category: "恒星" }
    ],
    state: { childMode },
    esc: (v) => String(v),
    readAttemptLog: () => log
  };
  vm.runInNewContext(
    trajectoryBlock +
    "\nthis.api={summarizeLearningTrajectory,renderTrajectorySection};",
    sandbox
  );
  return sandbox.api;
}

test("trajectory mirror: legacy mirror matches the domain summary on shared fixtures", () => {
  // Deterministic pseudo-random fixture across the whole window and beyond.
  let seed = 20261130;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const ids = ["q1", "q2", "q3", "q4", "ghost-x"];
  const log = [];
  for (let i = 0; i < 400; i++) {
    log.push(entry(ids[Math.floor(rand() * ids.length)], rand() < 0.62, dayMs(-Math.floor(rand() * 120))));
  }
  const domain = summarizeLearningTrajectory(log, { nowMs: NOW, categoryById: CATS });
  const api = makeTrajectoryApi({ childMode: false, log: [] });
  const mirror = api.summarizeLearningTrajectory(log, { nowMs: NOW, categoryById: CATS });
  assert.deepEqual(JSON.parse(JSON.stringify(mirror)), JSON.parse(JSON.stringify(domain)));
});

test("trajectory ui: child mode renders nothing at all", () => {
  const api = makeTrajectoryApi({ childMode: true, log: [entry("q1", true, Date.now())] });
  assert.equal(api.renderTrajectorySection(), "");
});

test("trajectory ui: empty log renders the honest empty state", () => {
  const api = makeTrajectoryApi({ childMode: false, log: [] });
  const html = api.renderTrajectorySection();
  assert.match(html, /学习轨迹/);
  assert.match(html, /暂无作答流水/);
});

test("trajectory ui: seeded log renders heatmap, streaks and the sample-floor note", () => {
  const now = Date.now();
  const log = [];
  for (let i = 0; i < 5; i++) log.push(entry("q1", i < 4, now - i * 3600000));
  for (let i = 0; i < 2; i++) log.push(entry("q3", true, now - i * 3600000));
  const api = makeTrajectoryApi({ childMode: false, log });
  const html = api.renderTrajectorySection();
  assert.match(html, /学习轨迹/);
  assert.match(html, /每日练习量/);
  assert.match(html, /连续学习/);
  assert.match(html, /太阳系/);
  assert.match(html, /本周正确率 80%/);
  assert.match(html, /月相/);
  assert.match(html, /本周样本不足（2 题），不下结论/);
});

test("trajectory ui: profile page wires the section in", () => {
  const profileStart = appSource.indexOf("function renderProfile(){");
  const profileEnd = appSource.indexOf("function clearAI()", profileStart);
  assert.ok(profileStart >= 0 && profileEnd > profileStart);
  assert.match(appSource.slice(profileStart, profileEnd), /h \+= renderTrajectorySection\(\);/);
});
