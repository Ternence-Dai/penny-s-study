import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read=(path)=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
const source=read('../assets/js/science-pid-control-lab-v1.js');
const css=read('../assets/css/science-pid-control-lab-v1.css');
const html=read('../index.html');
const worker=read('../service-worker.js');
const platform=read('../assets/js/science-knowledge-platform-v1.js');
const curriculum=read('../assets/js/science-lesson-content-v1.js');

function api(){
  const window={};
  vm.runInNewContext(source,{window},{filename:'science-pid-control-lab-v1.js'});
  return window.PennyPIDControlLab;
}

test('first-order thermal process tracks the setpoint and recovers from a cooling-load disturbance',()=>{
  const lab=api();
  const result=lab.simulate();
  const {parameters:p,samples,metrics:m}=result;
  assert.equal(samples.length,601);
  assert.equal(samples[0].temperature,25);
  assert.equal(samples[240].load,5);
  assert.equal(samples[239].load,0);
  assert.ok(m.riseTime!==null&&m.riseTime>0);
  assert.ok(m.recoveryTime!==null&&m.recoveryTime>0&&m.recoveryTime<300);
  assert.ok(Math.abs(m.finalError)<0.5);
  assert.ok(m.finalOutput>60&&m.finalOutput<80);
  assert.ok(samples.every(row=>row.output>=0&&row.output<=100));
  assert.equal(p.dt,1);
  assert.equal(p.disturbanceAt,240);
});

test('P-only control exposes steady-state error while PI removes sustained-load offset',()=>{
  const lab=api();
  const pOnly=lab.simulate({kp:3,ki:0,kd:0,disturbance:5});
  const pi=lab.simulate({kp:3,ki:0.03,kd:0,disturbance:5});
  assert.ok(Math.abs(pOnly.metrics.finalError)>8);
  assert.ok(Math.abs(pi.metrics.finalError)<0.5);
  assert.ok(pi.metrics.recoveryTime!==null);
  assert.ok(pi.metrics.recoveryTime<pOnly.metrics.recoveryTime||pOnly.metrics.recoveryTime===null);
});

test('actuator saturation is bounded and conditional integration avoids runaway accumulation',()=>{
  const lab=api();
  const result=lab.simulate({setpoint:70,kp:8,ki:0.15,kd:0,disturbance:10});
  assert.ok(result.metrics.saturationPercent>0);
  assert.ok(result.metrics.saturationPercent<=100);
  assert.ok(result.samples.every(row=>row.output>=0&&row.output<=100));
  assert.ok(result.samples.every(row=>Math.abs(row.integral)<=150));
  assert.throws(()=>lab.simulate({setpoint:Number.NaN}),/setpoint must be finite/);
});

test('rendered control room exposes tuning presets, process charts, metrics and model caveats',()=>{
  const markup=api().render();
  for(const token of [
    'data-penny-pid-lab','data-cpid-field="setpoint"','data-cpid-field="tau"',
    'data-cpid-field="gain"','data-cpid-field="kp"','data-cpid-field="ki"',
    'data-cpid-field="kd"','data-cpid-field="disturbance"',
    'data-cpid-preset="p"','data-cpid-preset="pi"','data-cpid-preset="pid"',
    'data-cpid-temperature-line','data-cpid-setpoint-line','data-cpid-output-line',
    'data-cpid-metric="rise"','data-cpid-metric="recovery"',
    'data-cpid-metric="overshoot"','data-cpid-metric="iae"',
    '条件积分抗饱和','非真实设备性能'
  ])assert.ok(markup.includes(token),'missing PID control surface: '+token);
});

test('PID lab is mounted only in system modelling lesson and loaded before platform bootstrap',()=>{
  assert.match(platform,/const PID_CONTROL_LAB = window\.PennyPIDControlLab/);
  assert.match(platform,/topicId === 'systems' && PID_CONTROL_LAB/);
  assert.match(platform,/pidControlLabUi\+/);
  assert.match(platform,/id === 'systems' && PID_CONTROL_LAB\) PID_CONTROL_LAB\.mount\(modal\)/);
  assert.match(curriculum,/topicId:'systems'/);
  assert.match(curriculum,/PID 控制实验台/);
  assert.match(html,/science-pid-control-lab-v1\.css\?v=20261218-pid-control-lab-v1/);
  assert.match(html,/science-pid-control-lab-v1\.js\?v=20261218-pid-control-lab-v1/);
  assert.ok(html.indexOf('science-pid-control-lab-v1.js')<html.indexOf('science-knowledge-platform-v1.js'));
});

test('PID lab is offline-preloaded, responsive, reduced-motion aware and isolated from device/network APIs',()=>{
  assert.match(worker,/penny-study-shell-v129/);
  assert.match(worker,/science-pid-control-lab-v1\.js\?v=20261218-pid-control-lab-v1/);
  assert.match(worker,/science-pid-control-lab-v1\.css\?v=20261218-pid-control-lab-v1/);
  assert.doesNotMatch(source,/localStorage|indexedDB|fetch\s*\(|XMLHttpRequest|navigator\.|WebSocket/);
  assert.match(css,/@media\(max-width:980px\)/);
  assert.match(css,/@media\(max-width:640px\)/);
  assert.match(css,/focus-visible/);
  assert.match(css,/prefers-reduced-motion/);
});
