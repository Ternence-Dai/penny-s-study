import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = path => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const source = read('../assets/js/science-calculus-tangent-lab-v1.js');
const css = read('../assets/css/science-calculus-tangent-lab-v1.css');
const html = read('../index.html');
const worker = read('../service-worker.js');
const course = read('../assets/js/science-knowledge-platform-v1.js');

function loadApi() {
  const window = {};
  vm.runInNewContext(source, { window }, { filename: 'science-calculus-tangent-lab-v1.js' });
  return window.PennyScienceCalculusLab;
}

test('calculus lab recovers analytic derivatives and exact forward secant slopes', () => {
  const api = loadApi();
  assert.equal(api.version, '1.0.0');
  assert.equal(api.evaluate(1, 2, 3, 4), 27);
  const result = api.compute({ a: 0.8, b: 0.4, c: 0, x0: 0.5, h: 1 });
  assert.ok(Math.abs(result.derivative - 1.2) < 1e-12);
  assert.ok(Math.abs(result.secant - 2) < 1e-12);
  assert.ok(Math.abs(result.signedError - 0.8) < 1e-12);
  assert.ok(Math.abs(result.exactError - 0.8) < 1e-12);
});

test('reducing h moves the secant toward the tangent with predictable quadratic error', () => {
  const api = loadApi();
  const large = api.compute({ a: 1.25, b: -0.5, c: 2, x0: 1, h: 1 });
  const small = api.compute({ a: 1.25, b: -0.5, c: 2, x0: 1, h: 0.1 });
  assert.ok(Math.abs(large.absoluteError - 1.25) < 1e-12);
  assert.ok(Math.abs(small.absoluteError - 0.125) < 1e-12);
  assert.ok(Math.abs(small.derivative - large.derivative) < 1e-12);
  const linear = api.compute({ a: 0, b: 3, c: -2, x0: -1.5, h: 1.75 });
  assert.ok(Math.abs(linear.secant - linear.derivative) < 1e-12);
});

test('calculus model rejects invalid and out-of-range parameters', () => {
  const api = loadApi();
  assert.throws(() => api.compute({ a: 2, b: 0, c: 0, x0: 0, h: 1 }), /a/);
  assert.throws(() => api.compute({ a: 1, b: 0, c: 0, x0: 0, h: 0 }), /h/);
  assert.throws(() => api.compute({ a: 1, b: 0, c: 0, x0: Infinity, h: 1 }), /x0/);
});

test('calculus lab renders accessible controls, a labeled SVG and a mathematical boundary note', () => {
  const markup = loadApi().render();
  for (const token of [
    'data-calculus-lab',
    'data-calculus-field="a"',
    'data-calculus-field="x0"',
    'data-calculus-field="h"',
    'data-calculus-chart',
    'pcl-curve',
    'pcl-secant',
    'pcl-tangent',
    'data-calculus-derivative',
    'aria-labelledby="pcl-chart-title'
  ]) assert.ok(markup.includes(token), 'missing calculus learning surface: ' + token);
  assert.match(markup, /h→0/);
  assert.match(markup, /不代表所有函数都处处可导/);
});

test('calculus lab is mounted only in the real calculus course and loads before the platform runtime', () => {
  assert.match(course, /const CALCULUS_LAB = window\.PennyScienceCalculusLab/);
  assert.match(course, /topicId === 'calculus' && CALCULUS_LAB/);
  assert.match(course, /id === 'calculus' && CALCULUS_LAB[\s\S]*?CALCULUS_LAB\.mount\(modal\)/);
  const script = 'science-calculus-tangent-lab-v1.js?v=20261218-calculus-tangent-lab-v1';
  const style = 'science-calculus-tangent-lab-v1.css?v=20261218-calculus-tangent-lab-v1';
  assert.ok(html.includes(script));
  assert.ok(html.includes(style));
  assert.ok(html.indexOf(script) < html.indexOf('science-knowledge-platform-v1.js'));
});

test('calculus lab is offline-preloaded and stays local, responsive and reduced-motion aware', () => {
  assert.match(worker, /penny-study-shell-v140/);
  assert.ok(worker.includes('science-calculus-tangent-lab-v1.js?v=20261218-calculus-tangent-lab-v1'));
  assert.ok(worker.includes('science-calculus-tangent-lab-v1.css?v=20261218-calculus-tangent-lab-v1'));
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /prefers-reduced-motion/);
  assert.doesNotMatch(source, /fetch\s*\(|XMLHttpRequest|localStorage|indexedDB|navigator\./);
});
