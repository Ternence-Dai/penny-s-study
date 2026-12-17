import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root=new URL('../',import.meta.url);
const moduleJs=fs.readFileSync(new URL('assets/js/science-visual-recall-v1.js',root),'utf8');
const platformJs=fs.readFileSync(new URL('assets/js/science-knowledge-platform-v1.js',root),'utf8');
const styles=fs.readFileSync(new URL('assets/css/science-visual-recall-v1.css',root),'utf8');

test('active recall rating controls use the same quality values as the review scheduler',()=>{
  assert.match(moduleJs,/Object\.freeze\(\[0,3,4,5\]\)/);
  assert.match(moduleJs,/button\.dataset\.skpReview=String\(quality\)/);
  assert.match(platformJs,/recordTopicReview\(id,quality\)/);
});

test('active recall mounts independently of the optional live visual engine',()=>{
  const dynamicMount=platformJs.indexOf('window.PennyScienceDynamicVisuals.mount(modal);');
  const recallMount=platformJs.indexOf('window.PennyScienceRecallPractice.mount(modal');
  const nextLab=platformJs.indexOf("if (id === 'mechanics'",dynamicMount);
  assert.ok(dynamicMount>=0&&recallMount>dynamicMount&&recallMount<nextLab);
});

test('review dashboard visualizes one latest self-rating per reviewed topic',()=>{
  assert.match(platformJs,/const latestRatings = \[\]/);
  assert.match(platformJs,/latestRatings\.push\(last\)/);
  assert.match(platformJs,/summarizeRatings\(latestRatings\)/);
  assert.match(platformJs,/skp-recall-stack/);
  assert.match(platformJs,/各主题最近一次自评/);
});

test('recall and rating visuals remain responsive on narrow screens',()=>{
  assert.match(styles,/@media\(max-width:560px\)/);
  assert.match(styles,/@media\(max-width:620px\)/);
  assert.match(styles,/\.skp-recall-rating-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test('portfolio and full ZIP exports preserve learner-written active recall responses',()=>{
  const portfolioStart=platformJs.indexOf('async function exportLearningPortfolio');
  const portfolioEnd=platformJs.indexOf('function downloadBlobFile',portfolioStart);
  const portfolio=platformJs.slice(portfolioStart,portfolioEnd);
  const backupStart=platformJs.indexOf('async function exportLearningBackup');
  const backupEnd=platformJs.indexOf('function renderTopicLesson',backupStart);
  const backup=platformJs.slice(backupStart,backupEnd);
  assert.match(portfolio,/const recallResponses = window\.PennyScienceRecallPractice/);
  assert.match(portfolio,/if \(!records\.length && !recallResponses\.length && !investigationRecords\.length\) return false/);
  assert.match(portfolio,/recallResponseCount:recallResponses\.length/);
  assert.match(backup,/const recallResponses=window\.PennyScienceRecallPractice/);
  assert.match(backup,/recallResponseCount:recallResponses\.length/);
  assert.match(backup,/recallResponses,/);
});

test('exports use strict recall reads so corrupted or unavailable answers are not omitted silently',()=>{
  const portfolioStart=platformJs.indexOf('async function exportLearningPortfolio');
  const portfolioEnd=platformJs.indexOf('function downloadBlobFile',portfolioStart);
  const portfolio=platformJs.slice(portfolioStart,portfolioEnd);
  const backupStart=platformJs.indexOf('async function exportLearningBackup');
  const backupEnd=platformJs.indexOf('function renderTopicLesson',backupStart);
  const backup=platformJs.slice(backupStart,backupEnd);
  assert.match(portfolio,/PennyScienceRecallPractice\.readStrict\(\)/);
  assert.match(backup,/PennyScienceRecallPractice\.readStrict\(\)/);
});

test('backup completion reports the number of saved recall answers',()=>{
  assert.match(platformJs,/return \{recordCount:records\.length,recallResponseCount:recallResponses\.length/);
  assert.match(platformJs,/result\.recallResponseCount\+' 条主动回忆答案/);
});
