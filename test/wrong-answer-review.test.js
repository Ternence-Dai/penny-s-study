import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = fs.readFileSync(path.resolve(here, '../assets/js/science-wrong-answer-review-v1.js'), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { filename: 'science-wrong-answer-review-v1.js' });
const review = sandbox.window.PennyScienceWrongAnswerReview;
assert.ok(review && typeof review.collect === 'function');

const topics = [
  { id: 'physics', subjectName: '物理学', name: '力学与运动' },
  { id: 'math', subjectName: '数学与统计', name: '统计推断' }
];
const questions = new Map([
  ['physics:q-force', {
    questionId: 'q-force',
    prompt: '合力与加速度的关系是什么？',
    answerId: 'b',
    options: [{ id: 'a', label: '与质量成正比' }, { id: 'b', label: '与合力成正比' }],
    explanation: '由牛顿第二定律，合力等于质量乘以加速度。'
  }],
  ['math:q-sample', {
    questionId: 'q-sample',
    prompt: '样本均值用于估计什么？',
    answerId: 'a',
    options: [{ id: 'a', label: '总体均值' }, { id: 'b', label: '总体方差' }],
    explanation: '样本均值是总体均值的常用点估计量。'
  }],
  ['physics:q-energy', {
    questionId: 'q-energy',
    prompt: '孤立系统的总能量如何变化？',
    answerId: 'a',
    options: [{ id: 'a', label: '保持不变' }, { id: 'b', label: '持续增加' }],
    explanation: '孤立系统不与环境交换能量。'
  }]
]);
const lookup = (topicId, questionId) => questions.get(topicId + ':' + questionId) || null;
const row = (topicId, questionId, selectedOptionId, correct, at) => ({
  topicId, questionId, selectedOptionId, correct, at
});

test('groups wrong answers by topic and question, and resolves only after a later correct attempt', () => {
  const attempts = [
    row('physics', 'q-force', 'a', false, '2026-12-14T08:00:00.000Z'),
    row('math', 'q-sample', 'b', false, '2026-12-14T09:00:00.000Z'),
    row('physics', 'q-energy', 'a', true, '2026-12-14T10:00:00.000Z'),
    row('physics', 'q-force', 'a', false, '2026-12-15T08:00:00.000Z'),
    row('math', 'q-sample', 'a', true, '2026-12-15T09:00:00.000Z')
  ];
  const before = JSON.stringify(attempts);
  const result = JSON.parse(JSON.stringify(review.collect(attempts, topics, lookup)));

  assert.equal(result.wrongAttemptCount, 3);
  assert.equal(result.unresolvedCount, 1);
  assert.equal(result.correctedCount, 1);
  assert.deepEqual(result.items.map(item => item.question.questionId), ['q-force', 'q-sample']);
  assert.equal(result.items[0].wrongCount, 2);
  assert.equal(result.items[0].resolved, false);
  assert.equal(result.items[0].lastWrongOptionLabel, '与质量成正比');
  assert.equal(result.items[0].correctOptionLabel, '与合力成正比');
  assert.equal(result.items[1].resolved, true);
  assert.equal(JSON.stringify(attempts), before, 'aggregation must not mutate saved attempts');
});

test('ignores unknown topics, missing questions, invalid attempts and questions never answered incorrectly', () => {
  const attempts = [
    row('physics', 'q-energy', 'a', true, '2026-12-14T10:00:00.000Z'),
    row('unknown', 'q-force', 'a', false, '2026-12-15T08:00:00.000Z'),
    row('physics', 'missing', 'a', false, '2026-12-15T08:00:00.000Z'),
    row('physics', 'q-force', 'not-an-option', false, '2026-12-15T08:00:00.000Z'),
    row('physics', 'q-force', 'a', false, 'not-a-date')
  ];
  const result = JSON.parse(JSON.stringify(review.collect(attempts, topics, lookup)));
  assert.equal(result.items.length, 0);
  assert.equal(result.wrongAttemptCount, 0);
  assert.equal(result.unresolvedCount, 0);
  assert.equal(result.correctedCount, 0);
});

test('rejects invalid integration arguments instead of silently manufacturing an empty queue', () => {
  assert.throws(() => review.collect(null, topics, lookup), /Wrong-answer review requires attempts/);
  assert.throws(() => review.collect([], null, lookup), /Wrong-answer review requires attempts/);
  assert.throws(() => review.collect([], topics, null), /Wrong-answer review requires attempts/);
});
