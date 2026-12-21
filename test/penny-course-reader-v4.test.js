import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const html = read('../index.html');
const worker = read('../service-worker.js');
const reader = read('../assets/css/penny-course-reader-v4.css');

test('course reader layer loads after the global luminous theme', () => {
  const luminousAt = html.indexOf('penny-luminous-tech-v3.css');
  const readerAt = html.indexOf('penny-course-reader-v4.css');
  const readabilityAt = html.indexOf('readability-accessibility-v10.css');
  assert.ok(luminousAt >= 0 && readerAt > luminousAt && readabilityAt > readerAt);
  assert.match(html, /penny-course-reader-v4\.css\?v=20261218-course-reader-v4/);
});

test('course reader layer is included in PWA v127 precache', () => {
  assert.match(worker, /penny-study-shell-v142/);
  assert.match(worker, /penny-course-reader-v4\.css\?v=20261218-course-reader-v4/);
});

test('course reader prioritizes diagrams, experiments and structured learning signals', () => {
  for (const selector of [
    '.skp-lesson-section',
    '.skp-visual-lesson',
    '.science-lab-panel',
    '.skp-lesson-signals__grid',
    '.skp-lesson-objective'
  ]) assert.ok(reader.includes(selector), 'missing course learning surface: ' + selector);
  assert.match(reader, /radial-gradient/);
  assert.match(reader, /linear-gradient/);
  assert.match(reader, /--pcr-ink:#163b52/);
  assert.match(reader, /prefers-reduced-motion/);
  assert.match(reader, /@media\(max-width:760px\)/);
});

test('course reading and controls retain accessible readable contrast', () => {
  assert.match(reader, /color:#496b80!important/);
  assert.match(reader, /background:#fff!important/);
  assert.match(reader, /min-height:40px/);
  assert.match(reader, /cursor:pointer/);
});
