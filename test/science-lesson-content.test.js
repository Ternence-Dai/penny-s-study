import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/science-lesson-content-v1.js', import.meta.url), 'utf8');
const platformSource = fs.readFileSync(new URL('../assets/js/science-knowledge-platform-v1.js', import.meta.url), 'utf8');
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


test('engineering systems course provides a verifiable industrial digital-twin workflow', () => {
  const lesson = lessons.get('systems');
  assert.ok(lesson, 'systems course must remain available');
  assert.match(lesson.title, /工业数字孪生/);
  const body = [
    lesson.objectives.join(' '),
    lesson.sections.map(section => section.paragraphs.join(' ')).join(' '),
    lesson.example.question,
    lesson.example.result,
    lesson.activity.steps.join(' '),
    lesson.activity.deliverable,
    lesson.activity.caution
  ].join(' ');
  for (const required of ['物理对象', '时间戳', '数据质量', '数据血缘', '残差', 'Bias', 'MAE', 'RMSE', '合成教学数据']) {
    assert.ok(body.includes(required), 'digital-twin course must explain ' + required);
  }
  assert.match(lesson.activity.caution, /不连接真实|不发送写指令/);
  assert.match(platformSource, /name:'系统建模与数字孪生'/);
  assert.match(platformSource, /可追溯的数字孪生/);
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

test('each lesson receives a deterministic content revision that changes with its teaching material', () => {
  const lesson = lessons.get('mechanics');
  const first = lessons.revisionFor(lesson);
  assert.match(first, /^lesson-content-[a-f0-9]{16}$/);
  assert.equal(lessons.revisionFor(lesson), first);

  const revised = {
    ...lesson,
    sections: lesson.sections.map((section, index) => index === 0
      ? { ...section, paragraphs: [section.paragraphs[0] + ' 新增一段已核验讲解。', ...section.paragraphs.slice(1)] }
      : section)
  };
  assert.notEqual(lessons.revisionFor(revised), first);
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
