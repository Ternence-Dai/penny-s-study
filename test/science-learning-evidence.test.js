import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../assets/js/science-learning-evidence-v1.js',import.meta.url),'utf8');
function load(){const window={};vm.runInNewContext(source,{window,Object,Array,Number,Date,String,Math});return window.PennyScienceLearningEvidence;}
test('evidence snapshots clamp counts and preserve explicit unavailable states',()=>{
 const api=load(),item=api.normalize({topicId:'fuelcell',topicName:'PEM 燃料电池',sections:{completed:9,total:6},quiz:{answered:8,total:5,correct:7},recall:{quality:5},artifact:{status:'submitted'},experiments:{count:2},review:{count:3}});
 assert.equal(item.sections.completed,6);assert.equal(item.quiz.answered,5);assert.equal(item.quiz.correct,5);assert.equal(item.artifact.status,'submitted');assert.equal(item.experiments.count,2);
});
test('next action follows genuine evidence gaps, not a fake mastery score',()=>{
 const api=load();
 assert.match(api.nextStep(api.normalize({sections:{completed:1,total:3}})),/继续完成第 2 \/ 3 节/);
 assert.match(api.nextStep(api.normalize({sections:{completed:3,total:3},quiz:{answered:2,total:5}})),/补完 3 道/);
 assert.match(api.nextStep(api.normalize({sections:{completed:3,total:3},quiz:{answered:5,total:5},recall:{quality:5}})),/实践任务/);
});
test('render output labels subjective recall and experiment scope correctly',()=>{
 const api=load(),html=api.render({topicId:'fuelcell',topicName:'PEM 燃料电池',subjectName:'工程与材料',sections:{completed:2,total:3},quiz:{answered:3,total:5,correct:2,attempts:4},recall:{quality:4,at:'2026-12-17T08:00:00Z'},artifact:{status:'draft'},experiments:{count:1},review:{count:2},source:{registered:true,pending:true,checkedAt:'2026-12-16'}});
 assert.match(html,/本课学习证据/);assert.match(html,/主观自评/);assert.match(html,/本学科已保存 1 条实验记录/);assert.match(html,/待人工审校/);assert.match(html,/data-learning-evidence="fuelcell"/);
});
test('unknown recall quality and invalid timestamps never create false-positive labels',()=>{
 const api=load(),item=api.normalize({topicId:'mechanics',recall:{quality:2,at:'invalid'},review:{dueAt:'not-a-date'},artifact:{status:'forged'}});
 assert.equal(item.recall.quality,null);assert.equal(item.recall.at,null);assert.equal(item.review.dueAt,null);assert.equal(item.artifact.status,'missing');
});

test('unreadable review history is surfaced and never described as an empty schedule',()=>{
 const api=load();
 const item=api.normalize({sections:{completed:3,total:3},quiz:{answered:5,total:5},recall:{quality:5},review:{count:0,dueAt:null,locked:true}});
 assert.match(api.nextStep(item),/复习历史不可读取/);
 assert.match(api.render(item),/复习历史不可读取/);
});
