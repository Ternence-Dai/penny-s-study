import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
const source=read('../assets/js/science-pem-polarization-lab-v1.js');
const css=read('../assets/css/science-pem-polarization-lab-v1.css');
const html=read('../index.html');
const worker=read('../service-worker.js');
const platform=read('../assets/js/science-knowledge-platform-v1.js');
const curriculum=read('../assets/js/science-lesson-content-v1.js');

function api(){
  const window={};
  vm.runInNewContext(source,{window},{filename:'science-pem-polarization-lab-v1.js'});
  return window.PennyPemPolarizationLab;
}

test('PEM reversible voltage and three polarization losses compose the cell voltage',()=>{
  const lab=api();
  const result=lab.calculate();
  assert.ok(Math.abs(result.reversibleVoltage-1.176546)<1e-5);
  assert.ok(Math.abs(result.activationLoss-0.167147)<1e-5);
  assert.ok(Math.abs(result.ohmicLoss-0.096)<1e-10);
  assert.ok(Math.abs(result.concentrationLoss-0.017634)<1e-5);
  assert.ok(Math.abs(
    result.cellVoltage-
    (result.reversibleVoltage-result.activationLoss-result.ohmicLoss-result.concentrationLoss)
  )<1e-12);
  assert.ok(result.cellVoltage>0.85&&result.cellVoltage<0.95);
});

test('open-circuit limit, pressure dependence, ohmic slope and concentration knee behave coherently',()=>{
  const lab=api();
  const open=lab.calculate({currentDensity:0});
  assert.equal(open.activationLoss,0);
  assert.equal(open.ohmicLoss,0);
  assert.equal(open.concentrationLoss,0);
  assert.equal(open.powerDensity,0);
  assert.ok(open.cellVoltage>1.1);

  const lowPressure=lab.calculate({pH2:0.8,pO2:0.15});
  const highPressure=lab.calculate({pH2:2.5,pO2:0.8});
  assert.ok(highPressure.reversibleVoltage>lowPressure.reversibleVoltage);

  const baseline=lab.calculate({asr:0.12,currentDensity:0.8});
  const higherAsr=lab.calculate({asr:0.15,currentDensity:0.8});
  assert.ok(Math.abs((baseline.cellVoltage-higherAsr.cellVoltage)-0.024)<1e-10);

  const midLoad=lab.calculate({currentDensity:0.8});
  const highLoad=lab.calculate({currentDensity:1.5});
  assert.ok(highLoad.concentrationLoss>midLoad.concentrationLoss);
  assert.ok(highLoad.ohmicLoss>midLoad.ohmicLoss);
  assert.ok(highLoad.cellVoltage<midLoad.cellVoltage);
  assert.throws(()=>lab.calculate({currentDensity:2.5}),/current density must remain below limiting current density/);
});

test('power density and stack estimate scale from current, active area and series cell count',()=>{
  const lab=api();
  const result=lab.calculate({currentDensity:0.8,area:150,cells:100});
  assert.ok(Math.abs(result.powerDensity-result.cellVoltage*0.8)<1e-12);
  assert.ok(Math.abs(result.stackVoltage-result.cellVoltage*100)<1e-10);
  assert.equal(result.stackCurrent,120);
  assert.ok(Math.abs(result.grossStackPowerKW-result.powerDensity*150*100/1000)<1e-10);
  const doubleArea=lab.calculate({area:300});
  assert.ok(Math.abs(doubleArea.grossStackPowerKW-result.grossStackPowerKW*2)<1e-9);
  const doubleCells=lab.calculate({cells:200});
  assert.ok(Math.abs(doubleCells.grossStackPowerKW-result.grossStackPowerKW*2)<1e-9);
});

test('polarization curve contains open-circuit point and monotonically loses cell voltage',()=>{
  const lab=api();
  const points=lab.curve();
  assert.equal(points.length,91);
  assert.equal(points[0].currentDensity,0);
  assert.ok(points[0].cellVoltage>points[points.length-1].cellVoltage);
  assert.ok(points.every((point,i)=>i===0||point.currentDensity>points[i-1].currentDensity));
  assert.ok(points.every(point=>Number.isFinite(point.cellVoltage)&&Number.isFinite(point.powerDensity)));
  assert.ok(points.some((point,i)=>i>0&&point.powerDensity>points[i-1].powerDensity));
});

test('render exposes operating controls, loss breakdown, both curves and model provenance',()=>{
  const markup=api().render();
  for(const token of [
    'data-penny-pem-lab','data-pemp-field="temperature"','data-pemp-field="pH2"',
    'data-pemp-field="pO2"','data-pemp-field="currentDensity"',
    'data-pemp-field="exchangeCurrent"','data-pemp-field="asr"',
    'data-pemp-field="limitingCurrent"','data-pemp-field="cells"',
    'data-pemp-field="area"','data-pemp-voltage-curve','data-pemp-power-curve',
    'data-pemp-loss="activation"','data-pemp-loss="ohmic"',
    'data-pemp-loss="concentration"','data-pemp-metric="stackPower"',
    'MODEL / NOT MEASURED','未扣辅助功耗'
  ])assert.ok(markup.includes(token),'missing PEM analysis component: '+token);
});

test('PEM lab mounts in the fuel-cell lesson ahead of the existing source-data panel',()=>{
  assert.match(platform,/window\.PennyPemPolarizationLab/);
  assert.match(platform,/topicId === 'fuelcell' && window\.PennyPemPolarizationLab/);
  assert.match(platform,/fuelCellPolarizationLabUi\+/);
  assert.match(platform,/id === 'fuelcell' && window\.PennyPemPolarizationLab\) window\.PennyPemPolarizationLab\.mount\(modal\)/);
  assert.match(curriculum,/topicId:'fuelcell'/);
  assert.match(curriculum,/调节温度、氢气\/氧气分压、交换电流密度和 ASR/);
  assert.match(html,/science-pem-polarization-lab-v1\.css\?v=20261218-pem-polarization-lab-v1/);
  assert.match(html,/science-pem-polarization-lab-v1\.js\?v=20261218-pem-polarization-lab-v1/);
  assert.ok(html.indexOf('science-pem-polarization-lab-v1.js')<html.indexOf('science-knowledge-platform-v1.js'));
});

test('PEM lab is precached offline, responsive and isolated from hardware/network APIs',()=>{
  assert.match(worker,/penny-study-shell-v131/);
  assert.match(worker,/science-pem-polarization-lab-v1\.js\?v=20261218-pem-polarization-lab-v1/);
  assert.match(worker,/science-pem-polarization-lab-v1\.css\?v=20261218-pem-polarization-lab-v1/);
  assert.doesNotMatch(source,/localStorage|indexedDB|fetch\s*\(|XMLHttpRequest|WebSocket|navigator\./);
  assert.match(css,/@media\(max-width:980px\)/);
  assert.match(css,/@media\(max-width:640px\)/);
  assert.match(css,/focus-visible/);
  assert.match(css,/prefers-reduced-motion/);
});
