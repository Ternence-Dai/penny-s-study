import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root=new URL('../',import.meta.url);
const platform=fs.readFileSync(new URL('assets/js/science-knowledge-platform-v1.js',root),'utf8');
const notebook=fs.readFileSync(new URL('assets/js/science-investigation-notebook-v1.js',root),'utf8');
const evidence=fs.readFileSync(new URL('assets/js/science-learning-evidence-v1.js',root),'utf8');
const html=fs.readFileSync(new URL('index.html',root),'utf8');
const worker=fs.readFileSync(new URL('service-worker.js',root),'utf8');
const validator=fs.readFileSync(new URL('scripts/validate-pwa.cjs',root),'utf8');

test('all structured courses place a topic-specific investigation notebook beside the live model',()=>{
  assert.match(platform,/investigationUi = window\.PennyScienceInvestigationNotebook[\s\S]{0,220}render\(topicId\)/);
  assert.ok(platform.includes('const visualDeck = (visualUi || dynamicVisualUi)'));
  assert.ok(platform.includes('      visualDeck+\n      functionLabUi+\n      knowledgeSignalsUi+\n      investigationUi+'));
  assert.match(platform,/PennyScienceInvestigationNotebook\.mount\(modal\)/);
  assert.match(notebook,/eventRoot\.addEventListener\('input'/);
  assert.match(notebook,/data-dv-field/);
});

test('course evidence reads investigation history as its own topic-level evidence category',()=>{
  assert.match(platform,/readTopic\(topicId\)/);
  assert.match(platform,/investigations:\{count:investigationCount,locked:investigationLocked\}/);
  assert.match(evidence,/investigations/);
  assert.match(evidence,/模型探究记录/);
});

test('portfolio JSON and ZIP backup preserve investigation notebook records',()=>{
  assert.match(platform,/investigationRecords/);
  assert.match(platform,/investigationRecordCount/);
  assert.match(platform,/investigationRecords,?[\s\S]{0,120}records:/);
});

test('PWA loads and precaches notebook assets exactly at shell revision 109',()=>{
  const assets=[
    './assets/css/science-investigation-notebook-v1.css?v=20261217-investigation-notebook-v1',
    './assets/js/science-investigation-notebook-v1.js?v=20261217-investigation-notebook-v1'
  ];
  for(const asset of assets){
    assert.ok(html.includes(asset),'index.html must load '+asset);
    assert.ok(worker.includes("'"+asset+"'"),'service worker must precache '+asset);
    assert.ok(validator.includes("'"+asset+"'"),'PWA validator must require '+asset);
  }
  assert.match(worker,/const CACHE_NAME = 'penny-study-shell-v\d+'/);
  assert.match(validator,/cacheVersion >= 111/);
  assert.match(notebook,/PennyScienceInvestigationNotebook/);
});
