// 学习流程三段视图（2026-12-11）：首页“原始输入 → 整理理解 → 主动备考”。
// 只测新增的 learningWorkflowData / renderLearningWorkflowSection，
// 用真实 legacy-app.js 代码段在 vm 里跑（同 test/fsrs-shadow.test.js 的
// 代码段抽取模式），不用复制实现自证。题库与证据用小夹具：
//   小学 verified 5 题（p001/p002 太阳系、p026/p106 月相、p076 日食月食），
//   小学 review-needed 1 题（p044 月相）、rejected 1 题（p024 太阳系），
//   初中 verified 1 题（j001 天球坐标）。
// 白名单 ASTRONOMY_INTRO_GROUPS 是真实代码：夹具下行星常识 2 / 月相与月球 2 /
// 太阳与食象 1 / 四季与昼夜 0 / 观测基础 0，启蒙子集 5 题；孩子池 5 题。

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { summarizeLearningTrajectory } from "../src/domain/index.js";

const appSource = fs.readFileSync(new URL("../assets/js/legacy-app.js", import.meta.url), "utf8");
const classroomSource = fs.readFileSync(
  new URL("../assets/js/astronomy-classroom-v3.js", import.meta.url), "utf8");
const indexHtml = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const workerSource = fs.readFileSync(new URL("../service-worker.js", import.meta.url), "utf8");

const escStart = appSource.indexOf("function esc(s){");
const escEnd = appSource.indexOf("\n", escStart);
const escFn = appSource.slice(escStart, escEnd);
const blockStart = appSource.indexOf("function isRejectedQuestion(q){");
const blockEnd = appSource.indexOf(
  "/* ==========================================\n   状态与路由", blockStart);
const workflowBlock = appSource.slice(blockStart, blockEnd);
const evStart = appSource.indexOf("window.getQuestionEvidenceSummary = function(){");
const evEnd = appSource.indexOf("\nvar timers", evStart);
const evidenceFn = appSource.slice(evStart, evEnd);
const newCodeStart = workflowBlock.indexOf("function learningWorkflowTopicStats");
const newCode = workflowBlock.slice(newCodeStart);
assert.ok(escStart >= 0 && escEnd > escStart && blockStart >= 0 && blockEnd > blockStart &&
  evStart >= 0 && evEnd > evStart && newCodeStart >= 0,
  "all legacy-app segments must be extractable");

const Q = [
  {id: "p001", level: "小学", category: "太阳系"},
  {id: "p002", level: "小学", category: "太阳系"},
  {id: "p024", level: "小学", category: "太阳系"},
  {id: "p026", level: "小学", category: "月相"},
  {id: "p044", level: "小学", category: "月相"},
  {id: "p106", level: "小学", category: "月相"},
  {id: "p076", level: "小学", category: "日食月食"},
  {id: "j001", level: "初中", category: "天球坐标"}
];
const EVIDENCE = {
  p001: {status: "verified", sources: []},
  p002: {status: "verified", sources: []},
  p024: {status: "rejected", sources: []},
  p026: {status: "verified", sources: []},
  p044: {status: "review-needed", sources: []},
  p106: {status: "verified", sources: []},
  p076: {status: "verified", sources: []},
  j001: {status: "verified", sources: []}
};
const KNOWLEDGE = [
  {id: "k1", level: "小学", category: "太阳系"},
  {id: "k2", level: "小学", category: "月相"},
  {id: "k3", level: "初中", category: "天球坐标"}
];
const NEWS = [{id: "n1"}, {id: "n2"}, {id: "n3"}];

function makeContext(seed = {}) {
  const sandbox = {
    console: {warn() {}, error() {}},
    alert() {},
    window: {},
    Q: Q.map(q => ({...q})),
    NEWS: NEWS.map(n => ({...n})),
    KNOWLEDGE: KNOWLEDGE.map(k => ({...k})),
    questionEvidenceLoadState: seed.loadState || "ready",
    questionEvidenceById: seed.evidence || {...EVIDENCE},
    state: {
      page: "home", level: seed.level || "小学",
      childMode: !!seed.childMode, introGroup: seed.introGroup || null
    },
    Store: {
      getQStats: () => seed.qstats || {},
      getWrong: () => seed.wrong || [],
      getGraduated: () => seed.graduated || []
    },
    readAttemptLog: () => seed.attempts || [],
    summarizeLearningTrajectory,
    go() {}, startPractice() {}, startExam() {}
  };
  vm.runInNewContext(
    escFn + "\n" + evidenceFn + "\n" + workflowBlock +
    "\nthis.api={learningWorkflowData,renderLearningWorkflowSection," +
    "getMastery,getChildQuestions,getAstronomyIntroQuestions,getQuestions};",
    sandbox
  );
  return sandbox;
}

// Values built inside the vm have a different realm prototype, so
// deepStrictEqual rejects them; normalize through JSON first.
const plain = (v) => JSON.parse(JSON.stringify(v));

test("general mode stage 1 matches the evidence summary and the child getters", () => {
  const ctx = makeContext();
  const d = ctx.api.learningWorkflowData();
  assert.equal(d.childMode, false);
  assert.equal(d.evidenceReady, true);
  assert.deepEqual(
    {total: d.stage1.total, verified: d.stage1.verified,
     reviewNeeded: d.stage1.reviewNeeded, rejected: d.stage1.rejected},
    {total: 8, verified: 6, reviewNeeded: 1, rejected: 1});
  assert.equal(d.stage1.childPool, 5);
  assert.equal(d.stage1.introTotal, 5);
  assert.equal(d.stage1.newsCount, 3);
  assert.equal(d.stage1.notesState, "未记录");
  assert.equal(d.stage2.knowledgeCount, 2);
});

test("child mode stage 1 shows only the child pool and intro-group counts", () => {
  const ctx = makeContext({childMode: true});
  const d = ctx.api.learningWorkflowData();
  assert.equal(d.childMode, true);
  assert.equal(d.evidenceReady, true);
  assert.equal(d.stage1.childPool, 5);
  assert.equal(d.stage1.introTotal, 5);
  assert.deepEqual(plain(d.stage1.introGroups), [
    {name: "行星常识", count: 2},
    {name: "月相与月球", count: 2},
    {name: "太阳与食象", count: 1},
    {name: "四季与昼夜", count: 0},
    {name: "观测基础", count: 0}
  ]);
  assert.equal(d.stage1.total, undefined);
  assert.equal(d.stage1.verified, undefined);
  assert.equal(d.stage1.reviewNeeded, undefined);
  assert.equal(d.stage1.rejected, undefined);
});

test("child mode with an intro group selected still reports the full child pool", () => {
  const ctx = makeContext({childMode: true, introGroup: "行星常识"});
  const d = ctx.api.learningWorkflowData();
  assert.equal(d.stage1.childPool, 5);
  assert.equal(d.stage2.topicCount, 3);
  assert.equal(d.stage2.topics.find(t => t.category === "太阳系").total, 2);
});

test("general mode topics match getMastery per category", () => {
  const ctx = makeContext({
    qstats: {p001: {t: 3, c: 2}, p026: {t: 2, c: 2}, p044: {t: 5, c: 1}},
    wrong: [{id: "p026"}, {id: "p044"}]
  });
  const d = ctx.api.learningWorkflowData();
  for (const category of ["太阳系", "月相", "日食月食"]) {
    const topic = d.stage2.topics.find(t => t.category === category);
    const m = ctx.api.getMastery("小学", category);
    assert.deepEqual(
      {total: topic.total, answered: topic.answered, correct: topic.correct,
       rate: topic.rate, wrongCount: topic.wrongCount},
      {total: m.total, answered: m.answered, correct: m.correct,
       rate: m.rate, wrongCount: m.wrongCount},
      "workflow topic must agree with getMastery for " + category);
  }
});

test("child mode topics use child-pool denominators, never the full level", () => {
  const ctx = makeContext({childMode: true});
  const d = ctx.api.learningWorkflowData();
  assert.equal(d.stage2.topicCount, 3);
  assert.equal(d.stage2.topics.find(t => t.category === "太阳系").total, 2);
  assert.equal(d.stage2.topics.find(t => t.category === "月相").total, 2);
  assert.equal(d.stage2.topics.find(t => t.category === "日食月食").total, 1);
  assert.equal(d.stage2.topics.find(t => t.category === "天球坐标"), undefined);
  const general = makeContext();
  const gd = general.api.learningWorkflowData();
  assert.equal(gd.stage2.topics.find(t => t.category === "月相").total, 3);
});

test("evidence not ready fails closed: no counts are presented as real", () => {
  const ctx = makeContext({loadState: "loading"});
  const d = ctx.api.learningWorkflowData();
  assert.equal(d.evidenceReady, false);
  assert.equal(d.stage1.total, undefined);
  const html = ctx.api.renderLearningWorkflowSection();
  assert.match(html, /题目来源清单/);
  assert.match(html, /加载中/);
  assert.doesNotMatch(html, /题库总量/);
  assert.doesNotMatch(html, /孩子练习题池/);
  const child = makeContext({childMode: true, loadState: "loading"});
  assert.equal(child.api.learningWorkflowData().stage1.childPool, 0);
  assert.match(child.api.renderLearningWorkflowSection(), /题目来源清单/);
  assert.match(child.api.renderLearningWorkflowSection(), /加载中/);
});

test("empty attempt log renders honest empty states, never fabricated zeroes as progress", () => {
  const ctx = makeContext();
  const d = ctx.api.learningWorkflowData();
  assert.equal(d.stage3.hasAttempts, false);
  assert.equal(d.stage3.wrongTotal, 0);
  assert.equal(d.stage3.dueReview, 0);
  assert.ok(d.stage2.topics.every(t => t.status === "new"));
  assert.equal(d.trajectory.totals.attempts, 0);
  const html = ctx.api.renderLearningWorkflowSection();
  assert.match(html, /暂无作答记录/);
  assert.match(html, /尚未开始/);
});

test("seeded attempts drive stage 3 and the parent trajectory line", () => {
  const now = Date.now();
  const ctx = makeContext({
    qstats: {p001: {t: 4, c: 4}, p002: {t: 4, c: 2}, p026: {t: 1, c: 1}},
    wrong: [{id: "p002", nextReviewAt: 0}],
    graduated: [{id: "p001", nextReviewAt: now + 86400000}],
    attempts: [
      {id: "p001", correct: true, at: now},
      {id: "p001", correct: true, at: now},
      {id: "p001", correct: true, at: now},
      {id: "p001", correct: true, at: now},
      {id: "p002", correct: false, at: now}
    ]
  });
  const d = ctx.api.learningWorkflowData();
  assert.equal(d.stage3.hasAttempts, true);
  assert.equal(d.stage3.startedTopics, 2);
  assert.equal(d.stage3.masteredTopics, 0);
  assert.deepEqual(plain(d.stage3.weakTopics.map(t => t.category)), ["太阳系"]);
  assert.equal(d.stage3.wrongTotal, 1);
  assert.equal(d.stage3.dueReview, 1);
  assert.equal(d.trajectory.totals.attempts, 5);
  assert.equal(d.trajectory.totals.accuracy, 0.8);
  const html = ctx.api.renderLearningWorkflowSection();
  assert.match(html, /累计 5 题 · 正确率 80% · 连续 1 天/);
  assert.match(html, /学习轨迹 · 近 12 周/);
});

test("child mode due review excludes unverified wrong rows", () => {
  const seed = {
    wrong: [
      {id: "p002", nextReviewAt: 0},
      {id: "p044", nextReviewAt: 0},
      {id: "p024", nextReviewAt: 0}
    ]
  };
  const general = makeContext(seed).api.learningWorkflowData();
  assert.equal(general.stage3.wrongTotal, 2);
  assert.equal(general.stage3.dueReview, 2);
  const child = makeContext({...seed, childMode: true}).api.learningWorkflowData();
  assert.equal(child.stage3.wrongTotal, 1);
  assert.equal(child.stage3.dueReview, 1);
  assert.equal(child.trajectory, null);
});

test("child mode render never exposes unverified content, trajectory, or FSRS", () => {
  const ctx = makeContext({
    childMode: true,
    qstats: {p044: {t: 2, c: 0}},
    wrong: [{id: "p044", nextReviewAt: 0}, {id: "p024", nextReviewAt: 0}]
  });
  const html = ctx.api.renderLearningWorkflowSection();
  assert.doesNotMatch(html, /p044|p024|j001/);
  assert.doesNotMatch(html, /学习轨迹/);
  assert.doesNotMatch(html, /FSRS/);
  assert.doesNotMatch(html, /<input/);
  assert.doesNotMatch(html, /闪卡|学习指南/);
  assert.match(html, /未记录/);
  assert.match(html, /孩子模式 · 只用已核验题/);
});

test("rendered section has the three stages and no import channel", () => {
  const html = makeContext().api.renderLearningWorkflowSection();
  assert.match(html, /原始输入/);
  assert.match(html, /整理理解/);
  assert.match(html, /主动备考/);
  assert.match(html, /第 1 步/);
  assert.match(html, /第 2 步/);
  assert.match(html, /第 3 步/);
  assert.doesNotMatch(html, /<input/);
  assert.doesNotMatch(html, /type="file"/);
  assert.match(html, /不设输入框、不导入外部笔记/);
  assert.doesNotMatch(html, /闪卡|学习指南/);
  assert.doesNotMatch(html, /FSRS/);
});

test("workflow code reads only through child-safe getters, never Q or the evidence map", () => {
  assert.doesNotMatch(newCode, /(^|[^\w$])Q([^\w$]|$)/);
  assert.doesNotMatch(newCode, /questionEvidenceById|questionEvidenceLoadState/);
  assert.doesNotMatch(newCode, /FSRS|flashcard|闪卡|学习指南/);
});

test("static wiring: classroom inserts the section after topicMap; page precaches the stylesheet", () => {
  const callAt = classroomSource.indexOf("renderLearningWorkflowSection()");
  assert.ok(classroomSource.includes(
    "typeof renderLearningWorkflowSection === 'function' ? renderLearningWorkflowSection() : ''"),
    "classroom must call the section behind a typeof guard");
  assert.ok(classroomSource.indexOf("topicMap +") < callAt,
    "the workflow section must render after the topic map");
  assert.ok(indexHtml.includes(
    '<link rel="stylesheet" href="./assets/css/learning-workflow-v1.css?v=20261211-workflow-v1">'));
  assert.ok(workerSource.includes(
    "'./assets/css/learning-workflow-v1.css?v=20261211-workflow-v1'"),
    "service worker must precache the workflow stylesheet");
  assert.match(workerSource, /const CACHE_NAME = 'penny-study-shell-v\\d+'/,
    'the offline shell must use an explicit versioned cache key');
});
