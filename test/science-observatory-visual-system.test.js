import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), 'utf8');
const html = read('index.html');
const worker = read('service-worker.js');
const workbench = read('assets/js/science-data-workbench-v1.js');
const timeSeries = read('assets/js/science-time-series-analysis-v1.js');
const visual = read('assets/css/science-observatory-visual-system-v1.css');

test('data workbench opens with a dedicated science observatory command identity', () => {
  assert.match(workbench, /pdw-observatory-header/);
  assert.match(workbench, /科学观测舱/);
  assert.match(workbench, /pdw-observatory-emblem/);
  assert.match(workbench, /LOCAL COMPUTE/);
  assert.match(workbench, /TRACEABLE DATA/);
  assert.match(workbench, /id="pdw-file"/, 'existing local file import remains available');
  assert.match(workbench, /id="pdw-content"/, 'existing data workbench mount remains stable');
});

test('time-series chart is the visual focal point and identifies raw observations distinctly', () => {
  assert.match(timeSeries, /pdw-ts-chart-meta/);
  assert.match(timeSeries, /pdw-ts-signal-gradient/);
  assert.match(timeSeries, /pdw-ts-area-gradient/);
  assert.match(timeSeries, /pdw-ts-anomaly-marker/);
  assert.match(timeSeries, /svgNode\(svg, 'desc'/);
  assert.match(timeSeries, /role', 'img'/);
  assert.match(timeSeries, /source_row_number/);
});

test('lag correlation adds a signed coefficient profile while retaining its accessible data table', () => {
  assert.match(timeSeries, /function renderLagProfile/);
  assert.match(timeSeries, /pdw-ts-lag-svg/);
  assert.match(timeSeries, /正相关/);
  assert.match(timeSeries, /负相关/);
  assert.match(timeSeries, /pdw-ts-lag-table/);
  assert.match(timeSeries, /X\(t\).*Y\(t\+k\)/);
});

test('observatory visual system is responsive, keyboard-visible and respects reduced motion', () => {
  assert.match(visual, /@media\(max-width:760px\)/);
  assert.match(visual, /@media\(max-width:520px\)/);
  assert.match(visual, /:focus-visible/);
  assert.match(visual, /prefers-reduced-motion:reduce/);
  assert.match(visual, /pdw-ts-chart/);
  assert.match(visual, /pdw-observatory-emblem/);
});

test('time-series renderer loads before the workbench restores a saved dataset', () => {
  const renderer = html.indexOf('./assets/js/science-time-series-analysis-v1.js?v=20261217-time-series-lab-v1');
  const workbenchScript = html.indexOf('./assets/js/science-data-workbench-v1.js?v=20261215-data-workbench-v6');
  assert.ok(renderer >= 0 && workbenchScript > renderer);
});

test('new visual assets are linked by the page and available in the offline shell', () => {
  const asset = './assets/css/science-observatory-visual-system-v1.css?v=20261217-observatory-visual-v1';
  assert.ok(html.includes(asset));
  assert.ok(worker.includes("'" + asset + "'"));
  assert.match(worker, /const CACHE_NAME = 'penny-study-shell-v\d+'/);
});
