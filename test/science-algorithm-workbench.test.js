'use strict';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('assets/js/science-algorithm-workbench-v1.js','utf8');
const sandbox={window:{}};
vm.runInNewContext(source,sandbox,{filename:'science-algorithm-workbench-v1.js'});
const lab=sandbox.window.PennyScienceAlgorithmWorkbench;

test('algorithm workbench exposes three deterministic algorithms and four comparison scales',()=>{
  assert.ok(lab);
  assert.deepEqual(Array.from(lab.modes,mode=>mode.id),['linear','binary','bubble']);
  assert.deepEqual([8,16,32,48].map(size=>lab.worstCaseCounts(size).bubble),[28,120,496,1128]);
  assert.equal(lab.worstCaseCounts(24).linear,24);
  assert.equal(lab.worstCaseCounts(24).binary,5);
  assert.equal(lab.worstCaseCounts(24).bubble,276);
});

test('linear search records every visited index and handles hits and misses',()=>{
  const found=lab.calculate({mode:0,size:24,target:17,step:17});
  assert.equal(found.found,true);
  assert.equal(found.foundIndex,16);
  assert.equal(found.comparisons,17);
  assert.equal(found.current.index,16);
  const missed=lab.calculate({mode:0,size:24,target:0,step:24});
  assert.equal(missed.found,false);
  assert.equal(missed.comparisons,24);
  assert.equal(missed.maxSteps,24);
});

test('binary search reduces the candidate interval and records a trace',()=>{
  const first=lab.calculate({mode:1,size:24,target:17,step:1});
  assert.equal(first.current.index,11);
  assert.equal(first.current.value,12);
  assert.equal(first.current.nextLow,12);
  assert.equal(first.current.nextHigh,23);
  const complete=lab.calculate({mode:1,size:24,target:17,step:99});
  assert.equal(complete.found,true);
  assert.equal(complete.foundIndex,16);
  assert.equal(complete.comparisons,5);
  assert.equal(complete.step,5);
});

test('algorithm workbench supports the exploration-quest adapter signature',()=>{
  const result=lab.calculate('algorithms',{mode:1,size:24,target:17,step:5});
  assert.equal(result.target,17);
  assert.equal(result.mode,1);
  assert.equal(result.currentStep,5);
  assert.equal(result.found,true);
  assert.equal(result.current.found,true);
  assert.equal(result.comparisons,5);
});

test('bubble sort is deterministic, stepwise, counted and produces an ordered result',()=>{
  const initialA=lab.calculate({mode:2,size:8,step:0});
  const initialB=lab.calculate({mode:2,size:8,step:0});
  assert.deepEqual(Array.from(initialA.values),Array.from(initialB.values));
  assert.notDeepEqual(Array.from(initialA.values),[1,2,3,4,5,6,7,8]);
  assert.equal(initialA.maxSteps,28);
  const first=lab.calculate({mode:2,size:8,step:1});
  assert.equal(first.comparisons,1);
  assert.equal(first.current.index2,1);
  const complete=lab.calculate({mode:2,size:8,step:999});
  assert.deepEqual(Array.from(complete.values),[1,2,3,4,5,6,7,8]);
  assert.equal(complete.comparisons,28);
  assert.equal(complete.writes,complete.swaps*2);
});

test('bounds clamp safely and renderer exposes responsive controls and scale evidence',()=>{
  const result=lab.calculate({mode:99,size:999,target:-20,step:9999});
  assert.equal(result.mode,2);
  assert.equal(result.size,48);
  assert.equal(result.target,0);
  assert.equal(result.step,result.maxSteps);
  const html=lab.render();
  assert.match(html,/data-algorithm-workbench/);
  assert.match(html,/data-algo-array-visual/);
  assert.match(html,/data-algo-growth-chart/);
  assert.match(html,/data-algo-complexity-table/);
  assert.match(html,/data-algo-step/);
  assert.doesNotMatch(source,/localStorage|indexedDB|fetch\s*\(|XMLHttpRequest/);
});
