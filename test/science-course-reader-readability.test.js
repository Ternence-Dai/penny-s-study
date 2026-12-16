import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../assets/css/science-knowledge-platform-v1.css', import.meta.url), 'utf8');
const reader = css.slice(css.lastIndexOf('/* Penny Science Reader Readability Upgrade v1 */'));

test('course reader typography is readable on desktop', () => {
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

test('reader upgrade is scoped to course dialog and preserves pending review labels', () => {
  assert.match(reader, /\.skp-modal \.skp-lesson-section p/);
  assert.match(reader, /\.skp-modal \.skp-topic-evidence/);
  assert.match(css, /待人工审核/);
});
