import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../assets/css/science-knowledge-platform-v1.css', import.meta.url), 'utf8');
const ui = fs.readFileSync(new URL('../assets/js/science-knowledge-platform-v1.js', import.meta.url), 'utf8');
const marker = '/* Penny Science Reader Readability Upgrade v1.';
const markerIndex = css.lastIndexOf(marker);
const reader = markerIndex >= 0 ? css.slice(markerIndex) : '';

test('course reader typography is readable on desktop', () => {
  assert.ok(reader.length > 1000, 'readability upgrade block must be present');
  assert.match(reader, /\.skp-modal\s*\{[^}]*width:min\(1180px,calc\(100vw - 32px\)\)/s);
  assert.match(reader, /\.skp-modal \.skp-lesson-section p\s*\{[^}]*font-size:16px/s);
  assert.match(reader, /\.skp-modal \.skp-lesson-objectives ul,[\s\S]*?font-size:15px/);
  assert.match(reader, /\.skp-modal \.skp-lesson-example ol,[\s\S]*?font-size:15px/);
  assert.match(reader, /\.skp-modal \.skp-quiz-option\s*\{[^}]*font-size:15px/s);
});

test('mobile course reader keeps body copy at or above 15px', () => {
  const mobile = reader.slice(reader.lastIndexOf('@media(max-width:720px)'));
  assert.match(mobile, /\.skp-modal \.skp-lesson-section p\s*\{[^}]*font-size:15px/s);
  assert.match(mobile, /\.skp-modal\s*\{[^}]*width:calc\(100vw - 12px\)/s);
});

test('lesson workspace provides working chapter navigation and progress states', () => {
  assert.match(ui, /data-skp-lesson-jump/);
  assert.match(ui, /targetSection\.scrollIntoView\(\{behavior:'smooth',block:'start'\}\)/);
  assert.match(ui, /navigationStateNode\.classList\.toggle\('is-complete',toggle\.checked\)
  assert.match(ui, /navigationItem\\.closest\\('li'\\)\\|\\|navigationItem/)/);
  assert.match(reader, /\.skp-lesson-layout\s*\{[^}]*grid-template-columns:minmax\(190px,230px\)/s);
  assert.match(reader, /@media\(max-width:900px\)/);
});

test('reader upgrade stays scoped and does not change the pending-review state', () => {
  assert.match(reader, /\.skp-modal \.skp-lesson-section p/);
  assert.match(reader, /\.skp-modal \.skp-topic-evidence/);
  assert.match(ui, /待人工审核/);
});
