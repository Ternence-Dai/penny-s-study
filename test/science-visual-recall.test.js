import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../assets/js/science-visual-recall-v1.js',import.meta.url),'utf8');
function load({broken=false}={}){
  const store=new Map();
  const localStorage={getItem:key=>broken?(()=>{throw new Error('blocked')})():store.get(key)||null,
    setItem:(key,value)=>{if(broken)throw new Error('blocked');store.set(key,value);}};
  const sandbox={window:{localStorage},Date,JSON,Array,Object,String,Number,RegExp};
  vm.runInNewContext(source,sandbox,{filename:'science-visual-recall-v1.js'});
  return {api:sandbox.window.PennyScienceRecallPractice,store};
}
test('recall quality values map to the existing review scheduler ratings',()=>{
  const {api}=load();
  assert.deepEqual(Array.from(api.qualityValues),[0,3,4,5]);
  assert.equal(api.ratingForQuality('5'),5);
  assert.equal(api.ratingForQuality('2'),null);
});
test('records validate answer bounds and accept older local records for migration',()=>{
  const {api}=load();
  const legacy=api.normalizeRecord({topicId:'mechanics',response:'Position changes with time and creates velocity.',rating:'mastered',updatedAt:'2026-12-17T08:00:00Z'});
  assert.equal(legacy.quality,5);
  assert.equal(legacy.answer,'Position changes with time and creates velocity.');
  assert.equal(api.normalizeRecord({topicId:'bad id',answer:'valid enough explanation',quality:5,at:'2026-12-17T08:00:00Z'}),null);
  assert.equal(api.normalizeRecord({topicId:'mechanics',answer:'x'.repeat(5001),quality:4,at:'2026-12-17T08:00:00Z'}),null);
});
test('only the latest response per topic is kept and summary is derived from persisted answers',()=>{
  const {api}=load();
  const first={topicId:'mechanics',answer:'Motion links position and velocity.',quality:3,at:'2026-12-17T08:00:00Z'};
  assert.equal(api.save(first).ok,true);
  assert.equal(api.save({...first,answer:'I can explain the model and its assumptions.',quality:5,at:'2026-12-17T08:10:00Z'}).ok,true);
  assert.equal(api.read().length,1);
  assert.equal(api.read()[0].quality,5);
  assert.deepEqual(JSON.parse(JSON.stringify(api.summarize(api.read()))),{topics:1,forgot:0,hard:0,good:0,easy:1});
});
test('storage failure is reported and does not pretend that an answer was saved',()=>{
  const {api}=load({broken:true});
  assert.equal(api.save({topicId:'mechanics',answer:'An adequate explanation of motion.',quality:4,at:'2026-12-17T08:00:00Z'}).ok,false);
});

test('review quality summary counts the latest per-topic self-ratings for the visual distribution',()=>{
  const {api}=load();
  const result=api.summarizeRatings([
    {quality:0},{quality:3},{quality:4},{quality:5},{quality:5},{quality:9},{quality:'bad'}
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(result)),{
    total:5,counts:{0:1,3:1,4:1,5:2}
  });
});
