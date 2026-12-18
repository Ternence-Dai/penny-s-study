import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
const source=read('../assets/js/science-kinetics-lab-v1.js');
const css=read('../assets/css/science-kinetics-lab-v1.css');
const html=read('../index.html');
const worker=read('../service-worker.js');
const course=read('../assets/js/science-knowledge-platform-v1.js');
function api(){const window={};vm.runInNewContext(source,{window},{filename:'science-kinetics-lab-v1.js'});return window.PennyKineticsLab;}
test('kinetics module parses and calculates all three integrated rate laws',()=>{
 assert.doesNotThrow(()=>new vm.Script(source));
 const lab=api();
 assert.equal(lab.concentration(0,1,.2,2),.6);
 assert.ok(Math.abs(lab.concentration(1,1,.2,2)-Math.exp(-.4))<1e-12);
 assert.ok(Math.abs(lab.concentration(2,1,.2,2)-1/1.4)<1e-12);
 assert.equal(lab.concentration(0,1,.2,10),0);
 assert.equal(lab.halfLife(0,1,.2),2.5);
 assert.ok(Math.abs(lab.halfLife(1,1,.2)-Math.log(2)/.2)<1e-12);
 assert.equal(lab.halfLife(2,1,.2),5);
});
test('kinetics renderer exposes model controls, live chart, metrics and data samples',()=>{
 const markup=api().render();
 for(const token of ['data-penny-kinetics','data-pk-order','data-pk-a0','data-pk-k','data-pk-time','data-pk-curve','data-pk-final','data-pk-half','data-pk-used','data-pk-sample="4"','aria-live="polite"','不是实验测量']) assert.ok(markup.includes(token),'missing kinetics learning surface: '+token);
});
test('kinetics lab is mounted only in the reaction-rate curriculum and loaded before platform boot',()=>{
 assert.match(course,/const KINETICS_LAB = window\.PennyKineticsLab/);
 assert.match(course,/topicId === 'kinetics' && KINETICS_LAB/);
 assert.match(course,/id === 'kinetics' && KINETICS_LAB[\s\S]*?KINETICS_LAB\.mount\(modal\)/);
 assert.match(html,/science-kinetics-lab-v1\.js\?v=20261218-kinetics-lab-v1/);
 assert.match(html,/science-kinetics-lab-v1\.css\?v=20261218-kinetics-lab-v1/);
 assert.ok(html.indexOf('science-kinetics-lab-v1.js')<html.indexOf('science-knowledge-platform-v1.js'));
});
test('kinetics module is precached offline and introduces no network or learner-data storage',()=>{
 assert.match(worker,/penny-study-shell-v134/);
 assert.match(worker,/science-kinetics-lab-v1\.js\?v=20261218-kinetics-lab-v1/);
 assert.match(worker,/science-kinetics-lab-v1\.css\?v=20261218-kinetics-lab-v1/);
 assert.doesNotMatch(source,/localStorage|indexedDB|fetch\s*\(|XMLHttpRequest/);
 assert.match(css,/@media\(max-width:760px\)/);
 assert.match(css,/focus-visible/);
 assert.match(css,/prefers-reduced-motion/);
});
