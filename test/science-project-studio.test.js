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
  assert.equal(api.version,'2.0.0');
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
    assert.ok(panel.includes('data-skp-project-evidence-summary'),project.id+' must capture phase evidence before self-check completion');
    assert.ok(panel.includes('data-skp-project-save-evidence'),project.id+' must provide a deliberate evidence save action');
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
  assert.throws(()=>api.saveStage(project.id,stage.id,true),/阶段证据/,'a stage cannot be self-checked complete before evidence is recorded');
  let progress=api.saveEvidence(project.id,stage.id,{summary:'原始 CSV 字段映射已完成，记录中识别出三列单位不一致，需要先统一单位后再比较。',method:'保留原始文件副本，逐列核对表头、单位、缺失值与批次标识。',limitations:'尚未完成第二批数据复核。',evidenceUrl:'https://example.org/project-evidence/data-audit'});
  assert.equal(progress.ok,true);
  assert.equal(progress.records[project.id].evidenceByStage[stage.id].summary.startsWith('原始 CSV'),true);
  progress=api.saveStage(project.id,stage.id,true);
  assert.equal(progress.ok,true);
  assert.deepEqual(Array.from(progress.records[project.id].completedStages),[stage.id]);
  progress=api.readProgress(storage);
  assert.equal(progress.records[project.id].completedStages.length,1);
  progress=api.saveStage(project.id,stage.id,false);
  assert.deepEqual(Array.from(progress.records[project.id].completedStages),[]);
  assert.match(api.toMarkdown(project.id),/未勾选/);
  assert.match(api.toMarkdown(project.id),/原始 CSV 字段映射已完成/);
  assert.match(api.toMarkdown(project.id),/阶段证据记录/);
});

test('updating a saved phase evidence record invalidates its previous self-check', () => {
  const {api}=load();
  const project=api.get('pem-fuel-cell-diagnostics');
  const stage=project.phases[0];
  const initial={
    summary:'原始 CSV 字段映射已完成，确认了当前批次中的有效测量列和单位。',
    method:'保留原始文件副本，逐列核对表头、单位、缺失值与批次标识。',
    limitations:'尚未完成第二批数据交叉复核。',
    evidenceUrl:''
  };
  api.saveEvidence(project.id,stage.id,initial);
  api.saveStage(project.id,stage.id,true);
  let progress=api.readProgress();
  assert.deepEqual(Array.from(progress.records[project.id].completedStages),[stage.id]);

  progress=api.saveEvidence(project.id,stage.id,{
    ...initial,
    summary:'复查后修正了字段映射，新增核对了温度列和重复电流密度点。',
    limitations:'仍需确认测试设备校准状态。'
  });
  assert.deepEqual(Array.from(progress.records[project.id].completedStages),[],
    'a new evidence revision must not inherit an old self-check');
  assert.match(api.toMarkdown(project.id),/当前本机记录：未勾选/);
  assert.match(api.toMarkdown(project.id),/复查后修正了字段映射/);

  progress=api.saveStage(project.id,stage.id,true);
  assert.deepEqual(Array.from(progress.records[project.id].completedStages),[stage.id],
    'the learner can re-check the phase after reviewing the updated evidence');
});

test('evidence update UI resets checked state and refreshes the project progress indicator', () => {
  const {api}=load();
  const rendered=api.renderForTopic('fuelcell');
  assert.ok(rendered.includes('data-skp-project-save-evidence'));
  assert.ok(rendered.includes('证据更新后已重置自检'));
  assert.ok(rendered.includes('checkbox.checked = false'));
  assert.ok(rendered.includes('data-skp-project-count'));
  assert.ok(rendered.includes('data-skp-project-bar'));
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
  const original=JSON.stringify({version:2,projects:{'pem-fuel-cell-diagnostics':{
    completedStages:[],
    evidenceByStage:{scope:{
      summary:'测试阶段证据用于验证跨标签页并发写入保护，不代表真实燃料电池测试结果。',
      method:'固定测试夹具构造记录，随后模拟另一个标签页修改存储。',
      limitations:'该记录只用于自动化测试。',
      evidenceUrl:'',
      updatedAt:'2026-12-21T10:00:00.000Z'
    }},
    updatedAt:'2026-12-21T10:00:00.000Z'
  }}});
  const peer=JSON.stringify({version:2,projects:{'climate-evidence-investigation':{
    completedStages:[],evidenceByStage:{},updatedAt:'2026-12-21T10:00:00.000Z'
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


test('legacy v1 project progress migrates to v2 without losing earlier self-checks',()=>{
  const raw=JSON.stringify({version:1,projects:{'pem-fuel-cell-diagnostics':{
    completedStages:['scope'],updatedAt:'2026-12-21T10:00:00.000Z'
  }}});
  const storage=memoryStorage(raw);
  const {api}=load(storage);
  const before=api.readProgress();
  assert.equal(before.ok,true);
  assert.deepEqual(Array.from(before.records['pem-fuel-cell-diagnostics'].completedStages),['scope']);
  const project=api.get('pem-fuel-cell-diagnostics');
  api.saveEvidence(project.id,project.phases[1].id,{
    summary:'字段映射表已建立，保留原始列名并为电压、电流密度补充统一单位。',
    method:'逐列检查 CSV 表头、单位、重复点与批次编号。',
    limitations:'目前只有一个测试批次，暂不能比较批次间差异。',
    evidenceUrl:'https://example.org/fuel-cell/data-dictionary'
  });
  const saved=JSON.parse(storage.getItem(api.storageKey));
  assert.equal(saved.version,2);
  assert.deepEqual(saved.projects[project.id].completedStages,['scope']);
  assert.equal(saved.projects[project.id].evidenceByStage[project.phases[1].id].summary.includes('字段映射表'),true);
});

test('phase evidence requires a substantive summary and method and permits only HTTPS evidence links',()=>{
  const {api,storage}=load();
  const project=api.get('ml-threshold-cost-study');
  const phase=project.phases[0];
  assert.throws(()=>api.saveEvidence(project.id,phase.id,{summary:'太短',method:'方法内容足够长'},storage),/摘要/);
  assert.throws(()=>api.saveEvidence(project.id,phase.id,{summary:'已经记录了阈值任务的真实分析结果和适用范围。',method:'固定样例并对比三个阈值',evidenceUrl:'javascript:alert(1)'},storage),/HTTPS/);
  assert.equal(storage.getItem(api.storageKey),null,'invalid evidence must not write to local storage');
  const result=api.saveEvidence(project.id,phase.id,{
    summary:'记录了三种阈值下的混淆矩阵变化，并注明该数据仅为固定合成教学样例。',
    method:'固定教学样本，逐个调整阈值并导出 TP、FP、FN、TN 与加权成本。',
    limitations:'未覆盖类别比例漂移、概率校准或真实业务成本。',
    evidenceUrl:'https://example.org/ml/threshold-run'
  });
  assert.equal(result.ok,true);
  assert.equal(result.records[project.id].evidenceByStage[phase.id].evidenceUrl,'https://example.org/ml/threshold-run');
});

test('stage completion is evidence-gated but remains a learner self-check, not external approval',()=>{
  const {api,storage}=load();
  const project=api.get('climate-evidence-investigation');
  const stage=project.phases[0];
  assert.throws(()=>api.saveStage(project.id,stage.id,true),/阶段证据/);
  assert.equal(storage.getItem(api.storageKey),null);
  api.saveEvidence(project.id,stage.id,{
    summary:'已限定研究指标为全球温度异常，并记录时间范围、单位及基线期。',
    method:'对照数据集元数据，明确空间范围、时间跨度与异常值定义。',
    limitations:'仍需核对所选数据产品的历史版本与修订说明。'
  });
  const progress=api.saveStage(project.id,stage.id,true);
  assert.deepEqual(Array.from(progress.records[project.id].completedStages),[stage.id]);
  assert.match(api.toMarkdown(project.id),/学习者自检/);
  assert.doesNotMatch(api.toMarkdown(project.id),/专家审核通过|获得认证/);
});

test('v2 evidence records reject unknown phases, malformed shapes and cross-tab overwrite attempts',()=>{
  const projectId='gbif-biodiversity-sampling';
  const {api,storage}=load();
  assert.throws(()=>api.saveEvidence(projectId,'unknown-stage',{
    summary:'已完成一条真实记录。',method:'按查询条件筛选并保留原始记录编号。'
  }),/未知项目阶段/);
  const tampered=JSON.stringify({version:2,projects:{[projectId]:{
    completedStages:[],
    evidenceByStage:{fake:{summary:'伪造阶段记录',method:'未知方法',limitations:'',evidenceUrl:''}},
    updatedAt:'2026-12-21T10:00:00.000Z'
  }}});
  const locked=load(memoryStorage(tampered)).api.readProgress();
  assert.equal(locked.ok,false);
  assert.equal(locked.raw,tampered);
  assert.match(locked.error,/证据记录/);
  let reads=0,writes=0,current=JSON.stringify({version:1,projects:{}});
  const peer=JSON.stringify({version:1,projects:{'climate-evidence-investigation':{
    completedStages:['question'],updatedAt:'2026-12-21T10:00:00.000Z'
  }}});
  const racingStorage={
    getItem(){reads+=1;if(reads===3)current=peer;return current;},
    setItem(){writes+=1;}
  };
  const racing=load(racingStorage).api;
  assert.throws(()=>racing.saveEvidence('pem-fuel-cell-diagnostics','scope',{
    summary:'原始数据的实际字段映射已经逐项记录，待第二次复核。',
    method:'保留原始文件并按列检查单位和缺失值。'
  }),/并发变化/);
  assert.equal(writes,0);
  assert.equal(current,peer);
});

test('Markdown project report exports each phase evidence record and labels missing evidence honestly',()=>{
  const {api}=load();
  const project=api.get('gbif-biodiversity-sampling');
  const first=project.phases[0],second=project.phases[1];
  api.saveEvidence(project.id,first.id,{
    summary:'限定研究对象为一种物种的出现记录，并定义研究区域和时间范围。',
    method:'使用接受的学名，明确行政区边界与起止年份。',
    limitations:'出现记录不能直接代表个体数量或总体丰度。'
  });
  const markdown=api.toMarkdown(project.id);
  assert.match(markdown,/阶段证据记录/);
  assert.match(markdown,/限定研究对象为一种物种/);
  assert.match(markdown,/尚未记录阶段证据/);
  assert.match(markdown,/出现记录不能直接代表个体数量/);
  assert.match(markdown,new RegExp(second.title));
});
