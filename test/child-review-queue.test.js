// 孩子模式复核队列隔离（2026-12-11）：
// 教室首页的逐题复核队列只服务家长人工核验，展示待核验题目的题干、
// 标准答案与解析。孩子模式下该队列必须整个隐藏——待核验题目（小学组
// p044 / p068 / p109）不在已核验题池内，绝不能以任何路径出现在孩子
// 可见的渲染输出里。通用模式下队列保持不变。
// 用真实 legacy-app.js 代码段 + 真实 classroom v3 渲染在 vm 里跑
//（同 test/learning-workflow.test.js 的代码段抽取模式），不用复制实现自证。

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { summarizeLearningTrajectory } from "../src/domain/index.js";

const appSource = fs.readFileSync(new URL("../assets/js/legacy-app.js", import.meta.url), "utf8");
const classroomSource = fs.readFileSync(
  new URL("../assets/js/astronomy-classroom-v3.js", import.meta.url), "utf8");

const escStart = appSource.indexOf("function esc(s){");
const escEnd = appSource.indexOf("\n", escStart);
const escFn = appSource.slice(escStart, escEnd);
const answerStart = appSource.indexOf("function answerText(q){");
const answerEnd = appSource.indexOf("\n}\n", answerStart) + 3;
const answerFn = appSource.slice(answerStart, answerEnd);
const blockStart = appSource.indexOf("function isRejectedQuestion(q){");
const blockEnd = appSource.indexOf(
  "/* ==========================================\n   状态与路由", blockStart);
const workflowBlock = appSource.slice(blockStart, blockEnd);
const evStart = appSource.indexOf("window.getQuestionEvidenceSummary = function(){");
const evEnd = appSource.indexOf("\nvar timers", evStart);
const evidenceFn = appSource.slice(evStart, evEnd);
assert.ok(escStart >= 0 && answerStart >= 0 && answerEnd > answerStart &&
  blockStart >= 0 && blockEnd > blockStart &&
  evStart >= 0 && evEnd > evStart,
  "all legacy-app segments must be extractable");

// 夹具题库：3 道待核验小学题用题库原文（题干/答案/解析）；其余为支架题。
const Q = [
  {id: "p001", level: "小学", category: "太阳系", type: "fill",
   stem: "夹具题干·已核验 p001", answer: ["夹具答案 p001"], explanation: "夹具解析 p001"},
  {id: "p002", level: "小学", category: "太阳系", type: "fill",
   stem: "夹具题干·已核验 p002", answer: ["夹具答案 p002"], explanation: "夹具解析 p002"},
  {id: "p026", level: "小学", category: "月相", type: "fill",
   stem: "夹具题干·已核验 p026", answer: ["夹具答案 p026"], explanation: "夹具解析 p026"},
  {id: "p044", level: "小学", category: "星座", type: "fill",
   stem: "北斗七星勺头的两颗星连线，朝勺口方向延长约5倍，可以找到______。",
   answer: ["北极星"], explanation: "勺头两星连线延长5倍找到北极星。"},
  {id: "p068", level: "小学", category: "恒星", type: "judge",
   stem: "太阳是一颗中等质量的恒星。", answer: 0, explanation: "太阳是G2V型中等质量恒星。"},
  {id: "p076", level: "小学", category: "日食月食", type: "fill",
   stem: "夹具题干·已核验 p076", answer: ["夹具答案 p076"], explanation: "夹具解析 p076"},
  {id: "p109", level: "小学", category: "月球", type: "single",
   stem: "月球表面通常无法像地球空气中那样传播声音，原因是？",
   options: ["温度太低", "缺少足够致密的传播介质", "引力太小", "没有水"],
   answer: 1, explanation: "声音是机械波，需要有足够密集的介质传递振动；月球只有极稀薄的外逸层，不能支持通常意义上的空气传声。"},
  {id: "j001", level: "初中", category: "天球坐标", type: "fill",
   stem: "夹具题干·初中待核验 j001", answer: ["夹具答案 j001"], explanation: "夹具解析 j001"}
];
const EVIDENCE = {
  p001: {status: "verified", sources: []},
  p002: {status: "verified", sources: []},
  p026: {status: "verified", sources: []},
  p044: {status: "review-needed", sources: []},
  p068: {status: "review-needed", sources: []},
  p076: {status: "verified", sources: []},
  p109: {status: "review-needed", sources: []},
  j001: {status: "review-needed", sources: []}
};
const KNOWLEDGE = [
  {id: "k1", level: "小学", category: "太阳系"},
  {id: "k2", level: "小学", category: "月相"},
  {id: "k3", level: "小学", category: "星座"},
  {id: "k4", level: "小学", category: "恒星"},
  {id: "k5", level: "小学", category: "日食月食"},
  {id: "k6", level: "小学", category: "月球"},
  {id: "k7", level: "初中", category: "天球坐标"}
];
const NEWS = [{id: "n1"}, {id: "n2"}, {id: "n3"}];

// 待核验小学题的真实内容片段：孩子模式渲染输出里一处都不能出现。
const LEAKED = [
  "P044", "P068", "P109",
  "北斗七星勺头的两颗星连线",
  "北极星",
  "勺头两星连线延长5倍找到北极星",
  "太阳是一颗中等质量的恒星",
  "太阳是G2V型中等质量恒星",
  "月球表面通常无法像地球空气中那样传播声音",
  "声音是机械波，需要有足够密集的介质传递振动"
];

function makeContext(seed = {}) {
  const listeners = {};
  const sandbox = {
    console: {warn() {}, error() {}},
    alert() {},
    window: {},
    Q: Q.map(q => ({...q, answer: Array.isArray(q.answer) ? [...q.answer] : q.answer,
      options: q.options ? [...q.options] : undefined})),
    NEWS: NEWS.map(n => ({...n})),
    KNOWLEDGE: KNOWLEDGE.map(k => ({...k})),
    LETTERS: ["A", "B", "C", "D", "E", "F"],
    questionEvidenceLoadState: seed.loadState || "ready",
    questionEvidenceById: seed.evidence || {...EVIDENCE},
    state: {
      page: "home", level: seed.level || "小学",
      childMode: !!seed.childMode, introGroup: seed.introGroup || null
    },
    Store: {
      getStats: () => ({total: 0, rate: 0, days: 0}),
      getActivePractice: () => null,
      getWrong: () => seed.wrong || [],
      getQStats: () => seed.qstats || {},
      getGraduated: () => []
    },
    readAttemptLog: () => [],
    summarizeLearningTrajectory,
    renderHome: () => "<div>OLD-HOME</div>",
    render() {},
    go() {}, startPractice() {}, startExam() {},
    document: {
      documentElement: {dataset: {}},
      // The classroom binds two click listeners (review toggle + topic
      // actions); keep all of them, in registration order.
      addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); }
    }
  };
  vm.runInNewContext(
    escFn + "\n" + answerFn + "\n" + evidenceFn + "\n" + workflowBlock + "\n" +
    classroomSource,
    sandbox
  );
  sandbox.renderClassroom = () => sandbox.window.renderAstronomyClassroom();
  sandbox.expandReviewQueue = () => {
    const clicks = listeners.click || [];
    assert.ok(clicks.length > 0, "classroom must bind a click listener on first render");
    const event = {target: {closest: sel => sel === "[data-question-review-toggle]" ? {} : null}};
    for (const click of clicks) click(event);
  };
  return sandbox;
}

const assertNoLeak = (html, where) => {
  for (const fragment of LEAKED) {
    assert.doesNotMatch(html, new RegExp(fragment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
      where + " must not expose review-needed content: " + fragment);
  }
};

test("child mode: classroom home contains no review queue at all", () => {
  const ctx = makeContext({childMode: true});
  const html = ctx.renderClassroom();
  assert.doesNotMatch(html, /classroom-review-queue/);
  assert.doesNotMatch(html, /打开逐题复核队列/);
  assertNoLeak(html, "child mode initial render");
});

test("child mode: expanding the queue still exposes nothing (the leak)", () => {
  const ctx = makeContext({childMode: true});
  ctx.renderClassroom();
  ctx.expandReviewQueue();
  const html = ctx.renderClassroom();
  assert.doesNotMatch(html, /classroom-review-queue/);
  assert.doesNotMatch(html, /打开逐题复核队列/);
  assertNoLeak(html, "child mode expanded render");
});

test("child mode with an intro group selected also hides the queue", () => {
  const ctx = makeContext({childMode: true, introGroup: "行星常识"});
  ctx.renderClassroom();
  ctx.expandReviewQueue();
  const html = ctx.renderClassroom();
  assert.doesNotMatch(html, /classroom-review-queue/);
  assertNoLeak(html, "child mode with intro group");
});

test("general mode: the review queue still lists the 3 elementary review-needed items", () => {
  const ctx = makeContext();
  ctx.renderClassroom();
  ctx.expandReviewQueue();
  const html = ctx.renderClassroom();
  assert.match(html, /classroom-review-queue/);
  assert.match(html, /打开逐题复核队列/);
  for (const id of ["P044", "P068", "P109"]) assert.match(html, new RegExp(id));
  assert.match(html, /北斗七星勺头的两颗星连线/);
  assert.match(html, /北极星/);
  assert.match(html, /太阳是G2V型中等质量恒星/);
  assert.match(html, /月球表面通常无法像地球空气中那样传播声音/);
});

test("child mode: the classroom home itself still renders", () => {
  const ctx = makeContext({childMode: true});
  const html = ctx.renderClassroom();
  assert.match(html, /星赛通/);
  assert.match(html, /classroom-module-grid/);
  assert.match(html, /OLD-HOME/);
});
