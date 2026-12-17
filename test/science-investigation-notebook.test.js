import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../assets/js/science-investigation-notebook-v1.js',import.meta.url),'utf8');
function load(seed=null){
  const data=new Map();
  if(seed!==null)data.set('penny-science-investigation-notebook-v1',seed);
  const localStorage={getItem:key=>data.has(key)?data.get(key):null,setItem:(key,value)=>data.set(key,value)};
  const window={localStorage};
  vm.runInNewContext(source,{window,globalThis:window,Date,Math,JSON,Number,Array,Object,Map,Set,String,RegExp,Error,TypeError,RangeError});
  return {api:window.PennyScienceInvestigationNotebook,data};
}
function sample(overrides={}){return {topicId:'mechanics',hypothesis:'发射角接近 45 度时射程较大，因为水平与竖直速度分量更均衡。',expectation:'nonlinear',judgement:'supported',interpretation:'改变角度后，射程先增大再减小；该结论依赖无空气阻力假设。',parameters:{speed:24,angle:45},metrics:[['射程','58.72 m'],['最高点','14.68 m']],insight:'抛体轨迹由初速度与发射角共同决定。',...overrides};}

test('notebook prompts and renders all twenty-four topic-specific live models',()=>{
  const {api}=load();
  assert.equal(api.topicIds.length,24);
  for(const topicId of api.topicIds){
    const markup=api.render(topicId);
    assert.ok(markup.includes('data-investigation-notebook'),topicId);
    assert.ok(markup.includes('本课探究问题'),topicId);
    assert.ok(api.topics[topicId].question.length>15,topicId);
  }
  assert.equal(api.render('unknown'),'');
});

test('records are stored with exact model parameters, read back by topic, and bounded',()=>{
  const {api}=load();
  const first=api.save(sample());
  assert.equal(first.topicId,'mechanics');
  assert.equal(api.readTopic('mechanics').length,1);
  assert.equal(api.readTopic('circuits').length,0);
  assert.equal(api.readStrict()[0].parameters.angle,45);
  assert.equal(api.readStrict()[0].metrics[0][1],'58.72 m');
  for(let i=0;i<27;i++)api.save(sample({hypothesis:'第 '+i+' 次假设：角度变化影响模型射程。',interpretation:'这次运行记录 '+i+'，并按相同模型检查变量关系。',createdAt:new Date(Date.now()+i+1000).toISOString()}));
  assert.equal(api.readTopic('mechanics').length,24);
});

test('invalid topics, unsupported judgements, and malformed parameter snapshots are rejected',()=>{
  const {api}=load();
  assert.throws(()=>api.save(sample({topicId:'missing'})),/主题无效/);
  assert.throws(()=>api.save(sample({judgement:'mastered'})),/结论判断无效/);
  assert.throws(()=>api.save(sample({parameters:{speed:Infinity}})),/参数快照/);
  assert.equal(api.readStrict().length,0);
});

test('corrupt storage is protected and never silently overwritten',()=>{
  const {api,data}=load('{broken-json');
  assert.throws(()=>api.readStrict(),/JSON 已损坏/);
  assert.throws(()=>api.save(sample()),/JSON 已损坏/);
  assert.equal(data.get('penny-science-investigation-notebook-v1'),'{broken-json');
});

test('export surface labels records as local model investigations rather than measured experiments',()=>{
  const {api}=load();
  assert.match(api.render('fuelcell'),/不是实测实验数据/);
  assert.match(api.render('climate'),/模型/);
});
