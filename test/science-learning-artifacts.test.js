import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/science-learning-artifacts-v1.js', import.meta.url), 'utf8');
const sandbox = {window:{}};
vm.runInNewContext(source, sandbox, {filename:'science-learning-artifacts-v1.js'});
const api = sandbox.window.PennyScienceArtifacts;
const now = '2026-12-15T12:00:00.000Z';
const metadata = {topicId:'mechanics',lessonVersion:'1.0.0',title:'力学实践',now};

function validDraft(topicId = 'mechanics') {
  return api.normalize({
    workSummary:'记录小车实验的原始位置、时间间隔、计算过程和拟合结果。',
    evidence:'本机实验数据表；视频帧号 001-120；尺标校准记录。',
    reflection:'需要进一步检查帧率波动和像素到长度的标定误差。',
    score_accuracy:'2',score_method:'2',score_evidence:'1',score_limitations:'1'
  }, {...metadata,topicId});
}

test('learning artifact draft schema is bounded and validated', () => {
  const draft = validDraft();
  assert.equal(draft.status, 'draft');
  assert.equal(draft.submittedAt, null);
  assert.equal(draft.reviewerStatus, 'not-reviewed');
  assert.equal(api.validate([draft], ['mechanics']).valid, true);
  assert.equal(api.validate([draft], ['statistics']).valid, false);
});

test('submission requires substantive evidence, reflection and all four self-ratings', () => {
  assert.throws(() => api.normalize({
    workSummary:'太短', evidence:'无', reflection:'无',
    score_accuracy:'0',score_method:'0',score_evidence:'0',score_limitations:'0'
  }, {...metadata,submit:true}), /至少 30 字/);
  const submitted = api.normalize({
    workSummary:'已完成位置数据整理、时间标定、速度计算和加速度拟合，并记录完整计算步骤。',
    evidence:'原始位置表、视频帧号、标尺标定记录和计算表保存在本机学习档案中。',
    reflection:'当前结果受视频帧率和像素标定影响，下一轮将用独立测量复核。',
    score_accuracy:'2',score_method:'2',score_evidence:'2',score_limitations:'1'
  }, {...metadata,submit:true});
  assert.equal(submitted.status, 'submitted');
  assert.equal(submitted.submittedAt, now);
  assert.equal(submitted.reviewerStatus, 'not-reviewed');
  assert.equal(api.validate([submitted], ['mechanics']).valid, true);
});

test('validation rejects duplicate topics, altered review status and malformed scores', () => {
  const draft = validDraft();
  assert.ok(api.validate([draft,draft], ['mechanics']).errors.some(error=>error.includes('duplicate-topic')));
  assert.ok(api.validate([{...draft,reviewerStatus:'reviewed'}], ['mechanics']).errors.some(error=>error.includes('must-remain-unreviewed')));
  assert.ok(api.validate([{...draft,selfAssessment:{accuracy:3,method:1,evidence:1,limitations:1}}], ['mechanics']).errors.some(error=>error.includes('invalid-self-assessment')));
});

test('portfolio capacity covers all 24 current topics and retains safe headroom', () => {
  const topicIds = Array.from({length:24}, (_, index) => 'topic-' + index);
  const records = topicIds.map(topicId => validDraft(topicId));
  assert.equal(api.maxRecords, 32);
  assert.equal(api.validate(records, topicIds).valid, true,
    'one learning artifact for each of the 24 curriculum topics must remain valid');
  const overLimit = Array.from({length:33}, (_, index) => validDraft('future-topic-' + index));
  assert.ok(api.validate(overLimit, overLimit.map(record => record.topicId)).errors.includes('record-limit-exceeded'));
});
