import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const html = read('../index.html');
const worker = read('../service-worker.js');
const theme = read('../assets/css/penny-luminous-tech-v2.css');

test('luminous theme loads after legacy and readability styles', () => {
  const legacyAt = html.indexOf('assets/css/legacy-app.css');
  const readabilityAt = html.indexOf('readability-accessibility-v10.css');
  const themeAt = html.indexOf('penny-luminous-tech-v2.css');
  assert.ok(legacyAt >= 0 && readabilityAt > legacyAt && themeAt > readabilityAt);
  assert.match(html, /penny-luminous-tech-v2\.css\?v=20261218-luminous-v2/);
});

test('luminous theme is precached by the new offline shell', () => {
  assert.match(worker, /penny-study-shell-v114/);
  assert.match(worker, /penny-luminous-tech-v2\.css\?v=20261218-luminous-v2/);
});

test('luminous theme defines a light, high-contrast scientific palette', () => {
  assert.match(theme, /color-scheme:\s*light/);
  assert.match(theme, /#edf4f8/i);
  assert.match(theme, /#183b52/i);
  assert.match(theme, /prefers-reduced-motion/);
});
