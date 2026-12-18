import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const html = read('../index.html');
const worker = read('../service-worker.js');
const theme = read('../assets/css/penny-luminous-tech-v3.css');

test('luminous theme loads after legacy styles while readability remains the final stylesheet', () => {
  const legacyAt = html.indexOf('assets/css/legacy-app.css');
  const readabilityAt = html.indexOf('readability-accessibility-v10.css');
  const themeAt = html.indexOf('penny-luminous-tech-v3.css');
  assert.ok(legacyAt >= 0 && themeAt > legacyAt && readabilityAt > themeAt);
  assert.match(html, /penny-luminous-tech-v3\.css\?v=20261218-luminous-v4/);
});

test('luminous theme is precached by the new offline shell', () => {
  assert.match(worker, /const CACHE_NAME = 'penny-study-shell-v\d+'/);
  assert.match(worker, /penny-luminous-tech-v3\.css\?v=20261218-luminous-v4/);
});

test('luminous theme defines a light, high-contrast scientific palette', () => {
  assert.match(theme, /color-scheme:\s*light/);
  assert.match(theme, /#edf4f8/i);
  assert.match(theme, /#17394f/i);
  assert.match(theme, /prefers-reduced-motion/);
  assert.match(theme, /\.skn-network-stage/);
  assert.match(theme, /\.skn-network-svg>rect:first-of-type/);
  assert.match(theme, /\.skn-inspector h4/);
  assert.match(theme, /\.skn-node-card\{fill:#fff!important\}/);
});

test('desktop workbench shell keeps the canvas and navigation light against higher-specificity rules', () => {
  for (const token of [
    'body.science-workbench-active[data-workspace="study"] #view',
    'linear-gradient(145deg,#fbfdff 0%,#edf5fa 55%,#e9f2f7 100%)!important',
    'body.science-workbench-active[data-workspace="study"] #tabbar.unified-primary-navigation',
    'width:248px!important;min-width:248px!important',
    'width:220px!important;min-width:220px!important'
  ]) assert.ok(theme.includes(token), 'desktop shell must preserve the luminous canvas: ' + token);
});
