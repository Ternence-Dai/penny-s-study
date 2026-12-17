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

test('course recall panel mounts once, replaces duplicate legacy buttons and saves before bubbling the scheduler rating',()=>{
  class Element {
    constructor(tag){this.tagName=tag;this.className='';this.dataset={};this.children=[];this.listeners={};this.attributes={};this.parentNode=null;this.value='';this.textContent='';this.type='';}
    append(...nodes){nodes.forEach(node=>{node.parentNode=this;this.children.push(node);});}
    setAttribute(name,value){this.attributes[name]=String(value);}
    addEventListener(name,handler){this.listeners[name]=handler;}
    contains(node){return this.children.includes(node);}
    remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(child=>child!==this);this.parentNode=null;}}
    get nextSibling(){return null;}
    insertBefore(node,reference){node.parentNode=this;const index=reference?this.children.indexOf(reference):-1;if(index<0)this.children.push(node);else this.children.splice(index,0,node);}
    closest(selector){if(selector==='[data-skp-review]'&&this.dataset.skpReview!==undefined)return this;return null;}
    matches(selector){if(selector==='[data-recall-panel]')return this.dataset.recallPanel==='true';if(selector.startsWith('.'))return this.className.split(/\\s+/).includes(selector.slice(1));return false;}
    querySelector(selector){for(const child of this.children){if(child.matches(selector))return child;const nested=child.querySelector(selector);if(nested)return nested;}return null;}
    focus(){this.focused=true;}
  }
  const storage=new Map();
  const window={localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)}};
  const document={createElement:tag=>new Element(tag)};
  const sandbox={window,document,Date,JSON,Array,Object,String,Number,RegExp};
  vm.runInNewContext(source,sandbox,{filename:'science-visual-recall-v1.js'});
  const api=window.PennyScienceRecallPractice;
  const root=new Element('div');
  const anchor=new Element('div');anchor.className='dv-dynamic-lab';root.append(anchor);
  const oldButtons=new Element('div');oldButtons.className='skp-review-buttons';root.append(oldButtons);
  const panel=api.mount(root,{topicId:'mechanics',prompt:'How does motion work?',reference:'Position changes with time.'});
  assert.ok(panel);
  assert.equal(oldButtons.parentNode,null);
  assert.equal(api.mount(root,{topicId:'mechanics',prompt:'ignored',reference:'ignored'}),null);
  const answer=panel.querySelector('.pvr-answer');
  const actions=panel.querySelector('.pvr-actions');
  const good=actions.children.find(button=>button.dataset.skpReview==='4');
  answer.value='Motion connects position, velocity and acceleration over time.';
  let stopped=false;
  actions.listeners.click({target:good,preventDefault(){},stopPropagation(){stopped=true;}});
  assert.equal(stopped,false,'valid answers should bubble into the existing scheduled-review handler');
  assert.equal(api.read()[0].topicId,'mechanics');
  assert.equal(api.read()[0].quality,4);
});

test('corrupt local data is not silently overwritten by a later answer',()=>{
  const {api,store}=load();
  const raw='{"broken":true}';
  store.set(api.key,raw);
  assert.throws(()=>api.readStrict(),/主动回忆记录结构不是数组/);
  assert.equal(api.save({topicId:'mechanics',answer:'A valid explanation that should not overwrite old data.',quality:4,at:'2026-12-17T08:00:00Z'}).ok,false);
  assert.equal(store.get(api.key),raw);
});
