import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const js = fs.readFileSync('assets/js/penny-identity-v1.js', 'utf8');
const css = fs.readFileSync('assets/css/penny-identity-v1.css', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
const sw = fs.readFileSync('service-worker.js', 'utf8');
test('identity: today desk, cabin nav, strict child preserved', () => {
  assert.match(js, /今日复习台/);
  for (const label of ['今日', '题库', '星赛通', '记录']) assert.ok(js.includes(label), label);
  assert.match(js, /science.*hidden = childMode|hidden = childMode\(\)/);
  assert.match(js, /isChildSafeQuestion/);
  assert.match(js, /FSRS 仅影子对照/);
  assert.match(js, /近似/);
  assert.doesNotMatch(js, /nextReviewAt\s*=/); // 不改调度
  assert.match(css, /penny-cabin-nav/);
  assert.match(html, /penny-identity-v1\.css\?v=20261221-identity-v1/);
  assert.match(html, /penny-identity-v1\.js\?v=20261221-identity-v1/);
  assert.match(sw, /penny-study-shell-v140/);
  assert.match(sw, /penny-identity-v1\.css\?v=20261221-identity-v1/);
  assert.match(sw, /penny-identity-v1\.js\?v=20261221-identity-v1/);
});
