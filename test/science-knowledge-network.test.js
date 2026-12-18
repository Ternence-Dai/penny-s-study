import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../assets/js/science-knowledge-network-v1.js',import.meta.url),'utf8');
const sandbox={window:{}};
vm.runInNewContext(source,sandbox,{filename:'science-knowledge-network-v1.js'});
const api=sandbox.window.PennyScienceKnowledgeNetwork;
const nodeIds=[
  'functions','statistics','calculus','mechanics','energy','circuits','reactions','electrochem',
  'kinetics','cell','ecosystem','evolution','algorithms','ml','data-structures','climate',
  'remote','hydrology','materials','systems','fuelcell','solar','stars','exoplanets'
];
const subjects=['math','math','math','physics','physics','physics','chemistry','chemistry','chemistry',
  'biology','biology','biology','computer','computer','computer','earth','earth','earth',
  'engineering','engineering','engineering','space','space','space'];
const nodes=nodeIds.map((id,index)=>({
  id,name:id,subjectId:subjects[index],subjectName:subjects[index],
  question:'How does '+id+' work?',level:'基础 → 进阶'
}));
const edges=[
  {from:'functions',to:'mechanics',type:'prerequisite',label:'functions supports mechanics'},
  {from:'statistics',to:'ml',type:'prerequisite',label:'statistics supports model evaluation'},
  {from:'algorithms',to:'ml',type:'prerequisite',label:'algorithms supports implementation'},
  {from:'electrochem',to:'fuelcell',type:'application',label:'electrochem to fuel cell'},
  {from:'climate',to:'hydrology',type:'connection',label:'climate affects water'}
];

test('network module declares the same 24 curriculum topics',()=>{
  assert.equal(api.version,'1.0.1');
  assert.equal(api.topicIds.length,24);
  assert.deepEqual(Array.from(api.topicIds),nodeIds);
});

test('desktop layout places eight subject clusters and all 24 nodes without overlap',()=>{
  const layout=api.createLayout(nodes,false);
  assert.equal(layout.width,1110);
  assert.equal(layout.groups.length,8);
  assert.equal(layout.positions.size,24);
  const occupied=new Set();
  for(const node of nodes){
    const p=layout.positions.get(node.id);
    assert.ok(p,node.id+' must have a position');
    assert.ok(p.x>=0&&p.y>=0&&p.x+p.width<=layout.width,node.id+' must fit desktop canvas');
    const key=[p.x,p.y,p.width,p.height].join(':');
    assert.equal(occupied.has(key),false,'node positions must not overlap exactly');
    occupied.add(key);
  }
  assert.ok(layout.height>=580&&layout.height<700);
});

test('mobile layout has a narrow canvas with a readable two-column vertical subject map',()=>{
  const layout=api.createLayout(nodes,true);
  assert.equal(layout.width,360);
  assert.equal(layout.groups.length,8);
  assert.equal(layout.positions.size,24);
  for(const node of nodes){
    const p=layout.positions.get(node.id);
    assert.ok(p.x>=0&&p.x+p.width<=360,node.id+' must fit phone canvas');
  }
  assert.ok(layout.height>900&&layout.height<1100);
});

test('SVG renders all nodes and typed directed edges with keyboard focus support',()=>{
  const state={filter:'all',query:'',selected:'mechanics',pathIds:new Set(['functions','mechanics'])};
  const svg=api.svgMarkup(nodes,edges,state,false);
  assert.equal((svg.match(/data-skn-node=/g)||[]).length,24);
  assert.equal((svg.match(/data-skn-edge=/g)||[]).length,5);
  assert.match(svg,/role="button"/);
  assert.match(svg,/marker-end="url\(#skn-arrow-prerequisite\)"/);
  assert.match(svg,/marker-end="url\(#skn-arrow-connection\)"/);
  assert.match(svg,/marker-end="url\(#skn-arrow-application\)"/);
  assert.match(svg,/class="skn-node[^"]*is-selected/);
  assert.match(svg,/class="skn-edge-line[^"]*is-path/);
});

test('relationship filters and search visually de-emphasize unrelated nodes and edges',()=>{
  const filtered=api.svgMarkup(nodes,edges,{filter:'application',query:'',selected:'fuelcell',pathIds:new Set()},false);
  assert.equal((filtered.match(/data-skn-edge=/g)||[]).length,5);
  assert.match(filtered,/data-skn-edge-type="prerequisite"[^>]*opacity="\.035"/);
  const searched=api.svgMarkup(nodes,edges,{filter:'all',query:'fuelcell',selected:'fuelcell',pathIds:new Set()},true);
  assert.match(searched,/data-skn-node="fuelcell"/);
  assert.match(searched,/data-skn-node="functions"[^>]*tabindex="-1"/);
  assert.match(searched,/viewBox="0 0 360 /);
});

test('mounted network reflows from measured stage width and observes embedded viewport changes',()=>{
  assert.match(source,/function currentStageWidth\(\)/);
  assert.match(source,/layoutViewport\.clientWidth/);
  assert.match(source,/new root\.ResizeObserver\(resize\)/);
  assert.match(source,/requestFrame\(\(\)=>/);
  assert.match(source,/mobileMode\(currentStageWidth\(\)\)/);
});

test('all SVG labels escape markup and node identities remain data-bound',()=>{
  const unsafe=nodes.map(node=>({...node,name:node.id==='fuelcell'?'<script>alert(1)</script>':node.name}));
  const svg=api.svgMarkup(unsafe,edges,{filter:'all',query:'',selected:'fuelcell',pathIds:new Set()},false);
  assert.doesNotMatch(svg,/<script>alert\(1\)<\/script>/);
  assert.match(svg,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('the visual network keeps the existing prerequisite domain as its only path source',()=>{
  const html=fs.readFileSync(new URL('../assets/js/science-knowledge-platform-v1.js',import.meta.url),'utf8');
  assert.match(html,/DOMAIN\.buildPath\(select\.value,allTopics\(\)\)/);
  assert.match(html,/skn-path-ready/);
  assert.match(source,/PennyScienceDomain\?\.buildPath/);
  assert.match(source,/PennyScienceLessonProgress\?\.get/);
});
