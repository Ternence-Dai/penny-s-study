import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/science-domain-v1.js', import.meta.url), 'utf8');
const sandbox = { window: {}, URL };
vm.runInNewContext(source, sandbox, { filename: 'science-domain-v1.js' });
const domain = sandbox.window.PennyScienceDomain;

const topics = [
  { id: 'algebra', name: '函数基础', subjectName: '数学', time: '15 min' },
  { id: 'statistics', name: '统计推断', subjectName: '数学', time: '20 min' },
  { id: 'ml', name: '机器学习', subjectName: '计算机', time: '30 min' }
];
const edges = [
  { from: 'algebra', to: 'statistics', type: 'prerequisite', label: '函数先于统计建模' },
  { from: 'statistics', to: 'ml', type: 'prerequisite', label: '统计先于机器学习' }
];
const now = Date.parse('2026-12-15T12:00:00.000Z');

test('daily plan prioritizes the oldest due reviews before new learning', () => {
  const plan = domain.buildDailyPlan({
    topics,
    edges,
    completed: ['algebra', 'statistics'],
    reviewQueue: [
      { topic: topics[0], last: { dueAt: '2026-12-14T12:00:00.000Z' } },
      { topic: topics[1], last: { dueAt: '2026-12-13T12:00:00.000Z' } }
    ],
    minutesAvailable: 15,
    now
  });
  assert.deepEqual(Array.from(plan.tasks, task => task.topicId), ['statistics', 'algebra']);
  assert.deepEqual(Array.from(plan.tasks, task => task.type), ['review', 'review']);
  assert.equal(plan.plannedMinutes, 10);
  assert.equal(plan.remainingMinutes, 5);
  assert.equal(plan.dueReviewCount, 2);
});

test('new topics unlock only after every prerequisite is completed', () => {
  const locked = domain.buildDailyPlan({
    topics, edges, completed: [],
    reviewQueue: [], minutesAvailable: 15, now
  });
  assert.deepEqual(Array.from(locked.tasks, task => task.topicId), ['algebra']);
  assert.equal(locked.blockedTopicCount, 2);
  const next = domain.buildDailyPlan({
    topics, edges, completed: ['algebra'],
    reviewQueue: [], minutesAvailable: 20, now
  });
  assert.deepEqual(Array.from(next.tasks, task => task.topicId), ['statistics']);
  assert.equal(next.blockedTopicCount, 1);
});

test('daily plan never exceeds its time budget and can combine reviews with learning', () => {
  const plan = domain.buildDailyPlan({
    topics, edges, completed: ['algebra', 'statistics'],
    reviewQueue: [{ topic: topics[1], last: { dueAt: '2026-12-15T11:00:00.000Z' } }],
    minutesAvailable: 35, now
  });
  assert.deepEqual(Array.from(plan.tasks, task => [task.type, task.topicId, task.minutes]), [
    ['review', 'statistics', 5],
    ['learn', 'ml', 30]
  ]);
  assert.equal(plan.plannedMinutes, 35);
  assert.equal(plan.remainingMinutes, 0);
});

test('future, malformed and unknown review rows are ignored', () => {
  const plan = domain.buildDailyPlan({
    topics, edges, completed: ['algebra', 'statistics'],
    reviewQueue: [
      { topic: topics[0], last: { dueAt: '2026-12-16T12:00:00.000Z' } },
      { topic: { id: 'unknown' }, last: { dueAt: '2026-12-14T12:00:00.000Z' } },
      { topic: topics[1], last: { dueAt: 'not-a-date' } }
    ],
    minutesAvailable: 30, now
  });
  assert.equal(plan.dueReviewCount, 0);
  assert.equal(plan.tasks.some(task => task.type === 'review'), false);
});

test('daily plan validates time limits, graph integrity and duplicate topic ids', () => {
  assert.throws(() => domain.buildDailyPlan({
    topics, edges, completed: [], reviewQueue: [], minutesAvailable: 0, now
  }), RangeError);
  assert.throws(() => domain.buildDailyPlan({
    topics, edges, completed: [], reviewQueue: [], minutesAvailable: 15.5, now
  }), RangeError);
  assert.throws(() => domain.buildDailyPlan({
    topics: topics.concat(topics[0]), edges, completed: [], reviewQueue: [], minutesAvailable: 30, now
  }), /知识图谱无效/);
  assert.throws(() => domain.buildDailyPlan({
    topics, edges: [{ from: 'missing', to: 'ml', type: 'prerequisite' }],
    completed: [], reviewQueue: [], minutesAvailable: 30, now
  }), /知识图谱无效/);
});

test('completed topics produce no new-learning tasks', () => {
  const plan = domain.buildDailyPlan({
    topics, edges, completed: ['algebra', 'statistics', 'ml'],
    reviewQueue: [], minutesAvailable: 45, now
  });
  assert.equal(plan.tasks.length, 0);
  assert.equal(plan.remainingLearningCount, 0);
  assert.equal(plan.plannedMinutes, 0);
});
