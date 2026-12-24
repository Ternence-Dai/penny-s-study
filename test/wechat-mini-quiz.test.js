import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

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
