import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), 'utf8');
const source = read('assets/js/science-inquiry-studio-v1.js');
const platform = read('assets/js/science-knowledge-platform-v1.js');
const html = read('index.html');
const worker = read('service-worker.js');
const validator = read('scripts/validate-pwa.cjs');
const browserSmoke = read('scripts/browser-pwa-smoke.cjs');

function load() {
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox, { filename: 'science-inquiry-studio-v1.js' });
  return sandbox.window.PennyScienceInquiryStudio;
}

test('inquiry studio exposes four linked, deterministic STEM investigations', () => {
  const api = load();
  assert.equal(api.version, '1.0.0');
  assert.deepEqual(Array.from(api.topicIds), ['energy','reactions','electrochem','fuelcell']);
  for (const topic of api.topicIds) {
    assert.equal(api.has(topic), true);
    const markup = api.render(topic);
    assert.match(markup, /data-inquiry-lab/);
    assert.match(markup, /先预测/);
    assert.match(markup, /现场计算/);
    assert.match(markup, /解释你的发现/);
    assert.match(markup, /MODEL BOUNDARY/);
    assert.match(markup, /data-inquiry-predict/);
    assert.match(markup, /data-inquiry-field/);
  }
  assert.equal(api.has('unregistered-topic'), false);
  assert.equal(api.render('unregistered-topic'), '');
});

test('first-law model preserves the stated system boundary and sign convention', () => {
  const result = load().compute('energy', {heat:600,work:350});
  assert.equal(result.metrics[2][1], '+250 kJ');
  assert.match(result.formula, /600 − 350 = 250 kJ/);
  assert.equal(result.outcome, '内能增加');
  assert.equal(load().compute('energy', {heat:200,work:200}).outcome, '内能不变');
  assert.equal(load().compute('energy', {heat:100,work:300}).outcome, '内能减少');
});

test('limiting-reagent model calculates extent, theoretical water and leftovers', () => {
  const result = load().compute('reactions', {hydrogen:4,oxygen:1.5});
  assert.equal(result.limitingReagent, 'oxygen');
  assert.equal(result.waterMol, 3);
  assert.equal(result.hydrogenLeftMol, 1);
  assert.equal(result.oxygenLeftMol, 0);
  assert.equal(load().compute('reactions', {hydrogen:4,oxygen:2}).limitingReagent, 'balanced');
  assert.equal(load().compute('reactions', {hydrogen:2,oxygen:4}).limitingReagent, 'hydrogen');
});

test('Faraday model derives silver deposition from charge, stoichiometry and efficiency', () => {
  const result = load().compute('electrochem', {current:0.5,time:1930,efficiency:100});
  assert.equal(result.chargeC, 965);
  assert.ok(Math.abs(result.electronMol - 965/96485.33212) < 1e-12);
  assert.ok(Math.abs(result.silverMassG - 1.0785) < 0.001);
  const halfEfficiency = load().compute('electrochem', {current:0.5,time:1930,efficiency:50});
  assert.ok(Math.abs(halfEfficiency.silverMassG*2-result.silverMassG)<1e-12);
});

test('PEM stack sizing uses learner-supplied operating voltage and exposes idealized assumptions', () => {
  const result = load().compute('fuelcell', {cellVoltage:0.65,targetVoltage:48,current:20});
  assert.equal(result.seriesCells, 74);
  assert.ok(Math.abs(result.idealStackVoltageV - 48.1) < 1e-10);
  assert.ok(Math.abs(result.idealPowerW - 962) < 1e-10);
  assert.match(load().render('fuelcell'), /学习者输入/);
  assert.match(load().render('fuelcell'), /不是电堆性能预测/);
});

test('all model inputs are clamped and outputs remain finite for malformed values', () => {
  const api = load();
  for (const topic of api.topicIds) {
    const result = api.compute(topic, {heat:Infinity,work:NaN,hydrogen:-100,oxygen:Infinity,current:Infinity,time:NaN,efficiency:500,cellVoltage:0,targetVoltage:Infinity});
    for (const metric of result.metrics) assert.ok(!/NaN|Infinity/.test(metric[1]), topic+' metric must stay finite');
    assert.ok(result.formula.length > 10);
  }
});

test('the inquiry workspace is embedded and available offline before the lesson renderer', () => {
  assert.ok(platform.includes('PennyScienceInquiryStudio.render(topicId)'));
  assert.ok(platform.includes('PennyScienceInquiryStudio.mount(modal)'));
  const script = './assets/js/science-inquiry-studio-v1.js?v=20261218-inquiry-studio-v1';
  const style = './assets/css/science-inquiry-studio-v1.css?v=20261218-inquiry-studio-v1';
  assert.ok(html.includes(script));
  assert.ok(html.includes(style));
  assert.ok(html.indexOf(script) < html.indexOf('./assets/js/science-knowledge-platform-v1.js'));
  assert.ok(worker.includes("'" + script + "'"));
  assert.ok(worker.includes("'" + style + "'"));
  assert.ok(validator.includes("'" + script + "'"));
  assert.ok(validator.includes("'" + style + "'"));
  assert.ok(browserSmoke.includes('data-inquiry-lab'));
});
