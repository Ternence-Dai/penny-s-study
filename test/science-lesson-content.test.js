import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/science-lesson-content-v1.js', import.meta.url), 'utf8');
const evidenceSource = fs.readFileSync(new URL('../assets/js/science-topic-evidence-v1.js', import.meta.url), 'utf8');
const practiceSource = fs.readFileSync(new URL('../assets/js/science-practice-bank-v1.js', import.meta.url), 'utf8');
const attachmentSource = fs.readFileSync(new URL('../assets/js/science-evidence-files-v1.js', import.meta.url), 'utf8');
const sandbox = { window: {}, URL };
vm.runInNewContext(evidenceSource, sandbox, { filename:'science-topic-evidence-v1.js' });
vm.runInNewContext(practiceSource, sandbox, { filename:'science-practice-bank-v1.js' });
vm.runInNewContext(attachmentSource, sandbox, { filename:'science-evidence-files-v1.js' });
vm.runInNewContext(source, sandbox, { filename:'science-lesson-content-v1.js' });
const lessons = sandbox.window.PennyScienceLessons;
const evidence = sandbox.window.PennyScienceEvidence;
const practice = sandbox.window.PennySciencePractice;
const evidenceFiles = sandbox.window.PennyScienceEvidenceFiles;
const expectedTopics = [
  'functions','statistics','mechanics','energy','reactions','electrochem',
  'cell','ecosystem','algorithms','ml','climate','remote',
  'materials','systems','solar','stars',
  'calculus','circuits','kinetics','evolution','data-structures','hydrology','fuelcell','exoplanets'
];

test('eight disciplines contain twenty-four complete, locally readable courses', () => {
  const report = lessons.validate();
  assert.equal(report.valid, true, report.errors.join(', '));
  assert.equal(report.count, 24);
  assert.deepEqual(Array.from(lessons.lessons, lesson => lesson.topicId), expectedTopics);
  for (const topicId of expectedTopics) {
    const lesson = lessons.get(topicId);
    assert.ok(lesson, 'missing lesson for '+topicId);
    assert.ok(lesson.sections.length >= 3, topicId+' must contain at least three explanatory sections');
    assert.ok(lesson.objectives.length >= 3);
    assert.ok(lesson.sections.every(section => section.paragraphs.join('').length >= 110));
    assert.ok(lesson.example.steps.length >= 3);
    assert.ok(lesson.activity.steps.length >= 3);
    assert.ok(lesson.activity.deliverable.length >= 20);
    assert.ok(lesson.activity.caution.length >= 20);
    assert.equal(lesson.reviewStatus, 'review-needed');
  }
});

test('every lesson maps to a registered source and a formative check', () => {
  for (const topicId of expectedTopics) {
    assert.ok(evidence.get(topicId), 'source evidence missing for '+topicId);
    assert.ok(practice.get(topicId), 'formative check missing for '+topicId);
    assert.equal(practice.get(topicId).sourceTopicId, topicId);
  }
});

test('local evidence attachment storage recognizes all twenty-four course topics', async () => {
  for (const topicId of expectedTopics) {
    await assert.rejects(
      evidenceFiles.list(topicId),
      /当前浏览器不支持 IndexedDB/,
      topicId + ' must reach IndexedDB capability checks instead of being rejected as an unknown topic'
    );
  }
});

test('course content validation rejects short, missing or unreviewed lessons', () => {
  const incomplete = lessons.lessons.map(lesson => ({
    ...lesson,
    sections: lesson.sections.map(section => ({
      ...section,
      paragraphs: section.paragraphs.slice(0,1)
    }))
  }));
  assert.equal(lessons.validate(incomplete).valid, false);
  const promoted = lessons.lessons.map(lesson => ({...lesson}));
  promoted[0].reviewStatus = 'reviewed';
  assert.ok(lessons.validate(promoted).errors.some(error=>error.includes('review-status-must-remain-pending')));
});
