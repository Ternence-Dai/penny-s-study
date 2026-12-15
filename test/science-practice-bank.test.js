import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const evidenceSource=fs.readFileSync(new URL('../assets/js/science-topic-evidence-v1.js',import.meta.url),'utf8');
const practiceSource=fs.readFileSync(new URL('../assets/js/science-practice-bank-v1.js',import.meta.url),'utf8');
const sandbox={window:{},URL};
vm.runInNewContext(evidenceSource,sandbox,{filename:'science-topic-evidence-v1.js'});
vm.runInNewContext(practiceSource,sandbox,{filename:'science-practice-bank-v1.js'});
const bank=sandbox.window.PennySciencePractice;
const evidence=sandbox.window.PennyScienceEvidence;

test('each introductory science topic has one evidence-linked formative check',()=>{
 const result=bank.validate();
 assert.equal(result.valid,true,result.errors.join(', '));
 assert.equal(result.count,16);
 assert.equal(bank.items.length,evidence.entries.length);
 for(const entry of evidence.entries){
  const item=bank.get(entry.topicId);
  assert.ok(item,'missing formative check for '+entry.topicId);
  assert.equal(item.sourceTopicId,entry.topicId);
  assert.equal(item.reviewStatus,'review-needed');
  assert.equal(item.options.length,4);
  assert.ok(item.options.some(option=>option.id===item.answerId));
 }
});

test('questions have unique ids and four distinct non-empty options',()=>{
 const questionIds=new Set();
 for(const item of bank.items){
  assert.equal(questionIds.has(item.questionId),false);
  questionIds.add(item.questionId);
  assert.equal(new Set(item.options.map(option=>option.id)).size,4);
  assert.ok(item.options.every(option=>option.label.trim()));
  assert.ok(item.prompt.trim());
  assert.ok(item.explanation.trim());
 }
});

test('review status cannot be silently promoted or detached from source topic',()=>{
 const promoted=bank.items.map(item=>({...item}));
 promoted[0].reviewStatus='reviewed';
 assert.ok(bank.validate(promoted).errors.some(error=>error.includes('review-status-must-remain-pending')));
 const mismatched=bank.items.map(item=>({...item}));
 mismatched[0].sourceTopicId='statistics';
 assert.ok(bank.validate(mismatched).errors.some(error=>error.includes('source-topic-mismatch')));
});

test('malformed answer keys and option sets fail closed',()=>{
 const missingAnswer=bank.items.map(item=>({...item,options:item.options.map(option=>({...option}))}));
 missingAnswer[0].answerId='z';
 assert.equal(bank.validate(missingAnswer).valid,false);
 const tooFewOptions=bank.items.map(item=>({...item,options:item.options.slice(0,3)}));
 assert.ok(bank.validate(tooFewOptions).errors.some(error=>error.includes('exactly-four-options-required')));
});
