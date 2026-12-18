import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = path => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const source = read('../assets/js/science-function-lab-v1.js');
const css = read('../assets/css/science-function-lab-v1.css');
const html = read('../index.html');
const worker = read('../service-worker.js');
const course = read('../assets/js/science-knowledge-platform-v1.js');

function loadApi() {
  const window = {};
  vm.runInNewContext(source, { window }, { filename: 'science-function-lab-v1.js' });
  return window.PennyScienceFunctionLab;
}

test('function lab parses and exposes deterministic linear and quadratic models', () => {
  assert.doesNotThrow(() => new vm.Script(source));
  const api = loadApi();
  assert.equal(api.evaluate('linear', 2, 1, 3), 7);
  assert.equal(api.evaluate('quadratic', 2, 1, 3), 19);
  assert.equal(api.evaluate('quadratic', -1, 4, 2), 0);
});

test('function lab renders accessible controls, graph and input-output samples', () => {
  const markup = loadApi().render();
  for (const token of [
    'data-penny-function-lab',
    'data-function-model',
    'data-function-a',
    'data-function-b',
    'data-function-curve',
    'role="img"',
    'data-function-sample="2"',
    'aria-live="polite"'
  ]) assert.ok(markup.includes(token), 'missing interactive learning element: ' + token);
});

test('mathematics lesson mounts the lab only for the functions topic', () => {
  assert.match(course, /const FUNCTION_LAB = window\.PennyScienceFunctionLab/);
  assert.match(course, /topicId === 'functions' && FUNCTION_LAB/);
  assert.match(course, /id === 'functions' && FUNCTION_LAB[\s\S]*?FUNCTION_LAB\.mount\(modal\)/);
  assert.match(html, /science-function-lab-v1\.js\?v=20261218-function-lab-v1/);
  assert.match(html, /science-function-lab-v1\.css\?v=20261218-function-lab-v1/);
  assert.ok(html.indexOf('science-function-lab-v1.js') < html.indexOf('science-knowledge-platform-v1.js'));
});

test('function lab uses the light scientific palette and responsive layout', () => {
  assert.match(css, /#fbfeff/i);
  assert.match(css, /#173f56/i);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /@media\(max-width:420px\)/);
  assert.match(css, /focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
});

test('function lab is included in offline shell v127 without network or storage calls', () => {
  assert.match(worker, /penny-study-shell-v136/);
  assert.match(worker, /science-function-lab-v1\.js\?v=20261218-function-lab-v1/);
  assert.match(worker, /science-function-lab-v1\.css\?v=20261218-function-lab-v1/);
  assert.doesNotMatch(source, /localStorage|indexedDB|fetch\s*\(|XMLHttpRequest/);
});
