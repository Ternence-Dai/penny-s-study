import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root=new URL('../',import.meta.url);
const platform=fs.readFileSync(new URL('assets/js/science-knowledge-platform-v1.js',root),'utf8');
const html=fs.readFileSync(new URL('index.html',root),'utf8');
const worker=fs.readFileSync(new URL('service-worker.js',root),'utf8');
const validator=fs.readFileSync(new URL('scripts/validate-pwa.cjs',root),'utf8');

test('course evidence combines real chapter, latest-per-question, recall, artifact and subject experiment records',()=>{
  assert.match(platform,/LESSON_PROGRESS\.get\(topicId,totalSections,undefined,contentRevision\)/);
  assert.match(platform,/latestByQuestion\.set\(row\.questionId,row\)/);
  assert.match(platform,/PennyScienceRecallPractice\s*\n\s*\? window\.PennyScienceRecallPractice\.readStrict\(\)/);
  assert.match(platform,/getLearningArtifact\(topicId\)/);
  assert.match(platform,/item\.subjectId===topic\.subjectId/);
  assert.match(platform,/readTopicReviews\(topicId\)/);
});

test('course modal mounts the evidence trace alongside the actual lesson and practice',()=>{
  assert.match(platform,/PennyScienceLearningEvidence\.render\(buildTopicLearningEvidence\(id\)\)/);
  assert.match(platform,/lessonUi\+quizUi\+learningEvidenceUi\+evidenceUi/);
});

test('PWA page references and service worker precaches the evidence and investigation assets at shell v109',()=>{
  const assets=[
    './assets/css/science-learning-evidence-v1.css?v=20261217-learning-evidence-v1',
    './assets/js/science-learning-evidence-v1.js?v=20261217-learning-evidence-v1'
  ];
  for(const asset of assets){
    assert.ok(html.includes(asset),'index.html must load '+asset);
    assert.ok(worker.includes("'"+asset+"'"),'service worker must precache '+asset);
    assert.ok(validator.includes("'"+asset+"'"),'offline validator must require '+asset);
  }
  assert.match(worker,/const CACHE_NAME = 'penny-study-shell-v\d+'/);
  assert.match(validator,/cacheVersion >= 111/);
});
