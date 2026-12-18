'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const source=fs.readFileSync('assets/js/science-ml-decision-lab-v1.js','utf8');
const sandbox={window:{}};
vm.runInNewContext(source,sandbox,{filename:'science-ml-decision-lab-v1.js'});
const lab=sandbox.window.PennyScienceMlDecisionLab;

test('machine-learning decision lab exposes a deterministic teaching dataset',()=>{
  assert.ok(lab);
  assert.equal(lab.totalSamples,100);
  assert.equal(lab.positiveSamples,30);
  const a=lab.calculate({threshold:0.5,fpCost:1,fnCost:5});
  const b=lab.calculate({threshold:0.5,fpCost:1,fnCost:5});
  assert.deepEqual(
    {total:a.total,positive:a.positive,negative:a.negative,current:a.current},
    {total:b.total,positive:b.positive,negative:b.negative,current:b.current}
  );
  assert.equal(a.negative,70);
  assert.deepEqual(
    {tp:a.current.tp,fn:a.current.fn,fp:a.current.fp,tn:a.current.tn},
    {tp:25,fn:5,fp:15,tn:55}
  );
});

test('raising the threshold trades recall for fewer false positives',()=>{
  const low=lab.calculate({threshold:0.5,fpCost:1,fnCost:5}).current;
  const high=lab.calculate({threshold:0.8,fpCost:1,fnCost:5}).current;
  assert.equal(low.tp,25);
  assert.equal(low.fn,5);
  assert.equal(low.fp,15);
  assert.equal(high.tp,10);
  assert.equal(high.fn,20);
  assert.equal(high.fp,6);
  assert.ok(high.recall<low.recall);
  assert.ok(high.fp<low.fp);
});

test('the weighted-cost threshold changes when the error-cost ratio changes',()=>{
  const fnSensitive=lab.calculate({threshold:0.5,fpCost:1,fnCost:8});
  const fpSensitive=lab.calculate({threshold:0.5,fpCost:8,fnCost:1});
  assert.ok(fnSensitive.best.threshold<fpSensitive.best.threshold);
  assert.ok(fnSensitive.best.weightedCost<=lab.calculate({threshold:0.5,fpCost:1,fnCost:8}).current.weightedCost);
});

test('invalid values are clamped and render clearly labels synthetic data',()=>{
  const result=lab.calculate({threshold:99,fpCost:-2,fnCost:NaN});
  assert.equal(result.current.threshold,0.95);
  assert.equal(result.fpCost,1);
  assert.equal(result.fnCost,5);
  const html=lab.render();
  assert.match(html,/data-ml-decision-lab/);
  assert.match(html,/data-ml-score-chart/);
  assert.match(html,/合成教学数据/);
  assert.match(html,/误报成本/);
  assert.match(source,/function mount\(container\)/);
  assert.doesNotMatch(source,/localStorage|indexedDB|fetch\s*\(|XMLHttpRequest/);
});
