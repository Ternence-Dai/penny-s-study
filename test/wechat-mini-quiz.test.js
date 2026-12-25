import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { nextReviewDate as canonicalNextReviewDate } from "../src/domain/index.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const catalogSource = await readFile(path.join(root, "miniprogram/utils/content.js"), "utf8");
const moduleRecord = { exports: {} };
runInNewContext(catalogSource, {
  module: moduleRecord,
  exports: moduleRecord.exports
}, {
  filename: "miniprogram/utils/content.js",
  timeout: 1000
});
const lessons = moduleRecord.exports.lessons;
const reviewSource = await readFile(path.join(root, "miniprogram/utils/review.js"), "utf8");
const reviewModuleRecord = { exports: {} };
runInNewContext(reviewSource, {
  module: reviewModuleRecord,
  exports: reviewModuleRecord.exports,
  Set,
  Number,
  Date,
  Math
}, {
  filename: "miniprogram/utils/review.js",
  timeout: 1000
});
const review = reviewModuleRecord.exports;

test("all twenty-five mini-program lessons provide four distinct, answerable questions", () => {
  assert.equal(Object.keys(lessons).length, 25);
  let questionTotal = 0;
  for (const [lessonId, lesson] of Object.entries(lessons)) {
    const questions = lesson.quiz?.questions;
    assert.ok(Array.isArray(questions), lessonId + " must expose a question bank");
    assert.equal(questions.length, 4, lessonId + " must contain four questions");
    const prompts = new Set();
    for (const [index, question] of questions.entries()) {
      assert.ok(question.prompt.length >= 8, lessonId + " question " + index + " needs a clear prompt");
      assert.equal(prompts.has(question.prompt), false, lessonId + " question prompts must be unique");
      prompts.add(question.prompt);
      assert.equal(question.options.length, 4, lessonId + " question " + index + " needs four choices");
      assert.equal(new Set(question.options).size, 4, lessonId + " question " + index + " choices must be distinct");
      assert.ok(question.options.every(option => typeof option === "string" && option.trim()));
      assert.ok(Number.isInteger(question.answer) && question.answer >= 0 && question.answer < 4);
      assert.ok(question.feedback.length >= 20, lessonId + " question " + index + " needs explanatory feedback");
      questionTotal += 1;
    }
    assert.equal(lesson.quiz.prompt, questions[0].prompt, lessonId + " legacy prompt must match question one");
    assert.equal(lesson.quiz.answer, questions[0].answer, lessonId + " legacy answer must match question one");
    assert.equal(JSON.stringify(lesson.quiz.options), JSON.stringify(questions[0].options));
    assert.equal(lesson.quiz.feedback, questions[0].feedback);
  }
  assert.equal(questionTotal, 100);
});

test("practice page advances only after submission and saves one result per completed session", async () => {
  const practice = await readFile(path.join(root, "miniprogram/pages/practice/index.js"), "utf8");
  assert.match(practice, /loadQuestion\(index, score, afterLoad\)/);
  assert.match(practice, /if \(!this\.data\.submitted \|\| !this\.questions\)/);
  assert.match(practice, /const nextScore = this\.data\.score \+ \(this\.data\.correct \? 1 : 0\)/);
  assert.match(practice, /if \(this\.advancing\) return/);
  assert.match(practice, /finishPractice\(nextScore\)/);
  assert.match(practice, /attempts: \(Number\(state\.attempts\) \|\| 0\) \+ 1/);
  assert.match(practice, /lastQuiz:/);
  assert.equal((practice.match(/attempts: \(Number\(state\.attempts\) \|\| 0\) \+ 1/g) || []).length, 1);
  assert.match(practice, /this\.sessionResults\[this\.data\.questionIndex\] =/);
  assert.match(practice, /const reviewItems = \(this\.sessionResults \|\| \[\]\)/);
  assert.match(practice, /missedQuestionIndexes: reviewItems\.map/);
  assert.match(practice, /this\.sessionResults = \[\];/);
});

test("practice result page renders the selected answer, correct answer and explanation for each miss", async () => {
  const wxml = await readFile(path.join(root, "miniprogram/pages/practice/index.wxml"), "utf8");
  const styles = await readFile(path.join(root, "miniprogram/pages/practice/index.wxss"), "utf8");
  assert.match(wxml, /本轮错题复盘/);
  assert.match(wxml, /你的选择/);
  assert.match(wxml, /正确答案/);
  assert.match(wxml, /解析/);
  assert.match(wxml, /wx:for="{{reviewItems}}"/);
  assert.match(wxml, /wx:if="{{missedCount === 0}}"/);
  assert.match(styles, /\.review-item/);
  assert.match(styles, /\.review-answer\.wrong/);
  assert.match(styles, /\.review-answer\.right/);
});


test("mini-program review intervals remain identical to the canonical learning scheduler", () => {
  const reviewedAtValues = [
    "2026-12-24T08:00:00.000Z",
    "2026-12-24T16:00:00+08:00"
  ];
  for (const reviewedAt of reviewedAtValues) {
    for (const quality of [0, 1, 2, 3, 4, 5]) {
      for (const previousIntervalDays of [0, 1, 2, 7, 30, 3650]) {
        const expected = canonicalNextReviewDate({ reviewedAt, quality, previousIntervalDays });
        const actual = review.nextReviewDate({ reviewedAt, quality, previousIntervalDays });
        assert.equal(actual.intervalDays, expected.intervalDays);
        assert.equal(actual.dueAt, expected.dueAt);
      }
    }
  }
});

test("local question review records are bounded, validated and due items are ordered", () => {
  const validIds = new Set(["functions:0", "functions:1", "mechanics:0"]);
  const reviewedAt = "2026-12-24T08:00:00.000Z";
  const records = review.recordQuestionReviews({}, [
    { cardId: "functions:0", correct: false },
    { cardId: "functions:1", correct: true }
  ], reviewedAt, validIds);

  assert.equal(records["functions:0"].intervalDays, 1);
  assert.equal(records["functions:0"].lastQuality, 1);
  assert.equal(records["functions:1"].intervalDays, 1);
  assert.equal(records["functions:1"].lastQuality, 4);
  assert.equal(records["functions:1"].lastCorrect, true);

  const beforeDue = review.getDueQuestionReviews(records, Date.parse(reviewedAt), validIds);
  assert.equal(beforeDue.length, 0);
  const dueAt = Date.parse("2026-12-25T08:00:00.000Z");
  const due = review.getDueQuestionReviews(records, dueAt, validIds);
  assert.deepEqual(Array.from(due, item => item.cardId), ["functions:0", "functions:1"]);

  const secondReview = review.recordQuestionReviews(records, [
    { cardId: "functions:1", correct: true }
  ], "2026-12-25T08:00:00.000Z", validIds);
  assert.equal(secondReview["functions:1"].reviewCount, 2);
  assert.equal(secondReview["functions:1"].intervalDays, 3);
});

test("review normalization rejects unknown ids, impossible dates and inconsistent intervals", () => {
  const validIds = new Set(["functions:0"]);
  const good = {
    reviewedAt: "2026-12-24T08:00:00.000Z",
    dueAt: "2026-12-25T08:00:00.000Z",
    intervalDays: 1,
    reviewCount: 1,
    lastQuality: 4,
    lastCorrect: true
  };
  const normalized = review.normalizeQuestionReviewRecords({
    "functions:0": good,
    "functions:1": good,
    "functions:0-bad": { ...good, reviewedAt: "2026-02-30T08:00:00.000Z" },
    "functions:0-invalid": { ...good, dueAt: "2026-12-26T08:00:00.000Z" }
  }, validIds);
  assert.deepEqual(Object.keys(normalized), ["functions:0"]);
  assert.equal(normalized["functions:0"].lastCorrect, true);
  assert.throws(() => review.nextReviewDate({
    reviewedAt: "2026-02-30T08:00:00.000Z",
    quality: 4,
    previousIntervalDays: 0
  }), error => error && error.name === "TypeError");
  assert.throws(() => review.recordQuestionReviews({}, [
    { cardId: "not-in-bank:0", correct: true }
  ], "2026-12-24T08:00:00.000Z", validIds), error => error && error.name === "TypeError");
  assert.throws(() => review.recordQuestionReviews({}, [
    { cardId: "functions:0", correct: true },
    { cardId: "functions:0", correct: false }
  ], "2026-12-24T08:00:00.000Z", validIds), error => error && error.name === "TypeError");
});

test("home, practice and profile expose the local due-review workflow", async () => {
  const home = await readFile(path.join(root, "miniprogram/pages/home/index.wxml"), "utf8");
  const homeJs = await readFile(path.join(root, "miniprogram/pages/home/index.js"), "utf8");
  const profile = await readFile(path.join(root, "miniprogram/pages/profile/index.wxml"), "utf8");
  const practice = await readFile(path.join(root, "miniprogram/pages/practice/index.js"), "utf8");
  assert.match(home, /到期复习/);
  assert.match(homeJs, /getDueQuestionReviews/);
  assert.match(homeJs, /pages\/practice\/index\?mode=due/);
  assert.match(profile, /待复习题目/);
  const practiceRoute = await readFile(path.join(root, "miniprogram/utils/practice-route.js"), "utf8");
  assert.match(practice, /resolvePracticeRoute\\(options, getLesson\\)/);
  assert.match(practiceRoute, /options\\.mode === "due"/);
  assert.match(practice, /recordQuestionReviews/);
  assert.match(practice, /getDueQuestionReviews/);
});
