import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/science-project-studio-v1.js', import.meta.url), 'utf8');
const evidenceSource = fs.readFileSync(new URL('../assets/js/science-topic-evidence-v1.js', import.meta.url), 'utf8');

function memoryStorage(initial) {
  const values = new Map();
  if (initial !== undefined) values.set('penny-science-project-progress-v1',initial);
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key,value) { values.set(key,String(value)); },
    removeItem(key) { values.delete(key); }
  };
}

function load(storage = memoryStorage()) {
  const sandbox = {window:{localStorage:storage,URL,Blob},URL};
  vm.runInNewContext(evidenceSource,sandbox,{filename:'science-topic-evidence-v1.js'});
  vm.runInNewContext(source,sandbox,{filename:'science-project-studio-v1.js'});
  return {api:sandbox.window.PennyScienceProjects,storage};
}

test('project catalog contains four cross-disciplinary briefs with testable stage contracts',()=>{
  const {api}=load();
  const validation=api.validate();
  assert.equal(api.version,'1.0.0');
  assert.equal(validation.valid,true,validation.errors.join(', '));
  assert.equal(validation.count,4);
  for(const project of api.projects){
    assert.ok(project.phases.length>=4,project.id+' must have a multi-stage workflow');
    assert.ok(project.relatedTopics.includes(project.topicId));
    assert.ok(project.boundaries.length>=2);
    for(const phase of project.phases){
      assert.ok(phase.deliverable.length>10);
      assert.ok(phase.check.length>10);
    }
  }
});

test('project cards and course-specific panels expose their real workflows and registered sources',()=>{
  const {api}=load();
  const cards=api.renderCards();
  for(const project of api.projects){
    assert.ok(cards.includes(project.title),project.id+' must appear in project discovery');
    const panel=api.renderForTopic(project.topicId);
    assert.ok(panel.includes(project.title),project.id+' must be embedded in its parent course');
    assert.ok(panel.includes('data-skp-project-stage'),project.id+' must expose stage self-check');
    assert.ok(panel.includes('data-skp-topic'),project.id+' must link to connected prerequisite courses');
    assert.ok(panel.includes('实践成果'),project.id+' must explain how to transfer project work into the existing portfolio');
    assert.ok(panel.includes('data-skp-project-artifact'),project.id+' must provide a direct handoff to the course artifact form');
    assert.ok(panel.includes('sourceCheckedAt')===false,'rendered output must not leak implementation field names');
  }
  const fuelCell=api.renderForTopic('fuelcell');
  assert.match(fuelCell,/OpenStax|来源入口/);
  assert.match(fuelCell,/只分析已获授权/);
});

test('stage checklist is saved locally and can be reversed without claiming project completion',()=>{
  const {api,storage}=load();
  const project=api.get('pem-fuel-cell-diagnostics');
  const stage=project.phases[0];
  let progress=api.saveStage(project.id,stage.id,true);
  assert.equal(progress.ok,true);
  assert.deepEqual(Array.from(progress.records[project.id].completedStages),[stage.id]);
  progress=api.readProgress(storage);
  assert.equal(progress.records[project.id].completedStages.length,1);
  progress=api.saveStage(project.id,stage.id,false);
  assert.deepEqual(Array.from(progress.records[project.id].completedStages),[]);
  assert.match(api.toMarkdown(project.id),/未勾选/);
});

test('corrupt progress is fail-closed and original bytes are retained',()=>{
  const raw='{not valid json';
  const storage=memoryStorage(raw);
  const {api}=load(storage);
  const progress=api.readProgress();
  assert.equal(progress.ok,false);
  assert.equal(progress.locked,true);
  assert.equal(progress.raw,raw);
  assert.equal(api.getRecoveryRaw(storage),raw,'recovery API must preserve the exact corrupt bytes');
  assert.throws(()=>api.saveStage('pem-fuel-cell-diagnostics','scope',true),/格式异常/);
  assert.equal(storage.getItem(api.storageKey),raw);
  assert.match(api.renderForTopic('fuelcell'),/disabled/);
  assert.match(api.renderForTopic('fuelcell'),/项目进度格式异常/);
});

test('unknown projects and unknown stage ids are rejected without writes',()=>{
  const {api,storage}=load();
  assert.throws(()=>api.saveStage('unknown-project','scope',true),/未知项目/);
  assert.throws(()=>api.saveStage('pem-fuel-cell-diagnostics','not-a-stage',true),/未知项目阶段/);
  assert.equal(storage.getItem(api.storageKey),null);
});

test('tampered progress containing a foreign stage is locked instead of normalized away',()=>{
  const payload={version:1,projects:{'pem-fuel-cell-diagnostics':{
    completedStages:['scope','fake-stage'],updatedAt:'2026-12-21T10:00:00.000Z'
  }}};
  const raw=JSON.stringify(payload);
  const {api,storage}=load(memoryStorage(raw));
  const progress=api.readProgress();
  assert.equal(progress.ok,false);
  assert.equal(progress.raw,raw);
  assert.throws(()=>api.saveStage('pem-fuel-cell-diagnostics','scope',true),/project-progress-stage-invalid/);
  assert.equal(storage.getItem(api.storageKey),raw);
});

test('interleaved tab writes fail closed rather than overwrite newer progress',()=>{
  const original=JSON.stringify({version:1,projects:{}});
  const peer=JSON.stringify({version:1,projects:{'climate-evidence-investigation':{
    completedStages:['question'],updatedAt:'2026-12-21T10:00:00.000Z'
  }}});
  let reads=0, writes=0, current=original;
  const storage={
    getItem(){
      reads+=1;
      if(reads===3)current=peer;
      return current;
    },
    setItem(){writes+=1;}
  };
  const {api}=load(storage);
  assert.throws(()=>api.saveStage('pem-fuel-cell-diagnostics','scope',true),/并发变化/);
  assert.equal(writes,0);
  assert.equal(current,peer);
});

test('exported Markdown brief includes methodology boundaries, evidence and honest checklist state',()=>{
  const {api}=load();
  const project=api.get('ml-threshold-cost-study');
  const markdown=api.toMarkdown(project.id);
  assert.match(markdown,/合成教学数据/);
  assert.match(markdown,/来源入口/);
  assert.match(markdown,/误报与漏报/);
  assert.match(markdown,/\[ \] 原始数据与来源登记/);
  assert.match(markdown,/OpenStax/);
});

test('project catalog contains no fabricated measured values or automatic completion claims',()=>{
  const {api}=load();
  const text=JSON.stringify(api.projects);
  assert.doesNotMatch(text,/实测结果为|测试结果证明|已达到目标|自动判定完成/);
  assert.match(text,/当前数据无法区分/);
  assert.match(text,/合成教学样例/);
});
