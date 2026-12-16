import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = fs.readFileSync(path.resolve(here, '../assets/js/science-concept-labs-v1.js'), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { filename: 'science-concept-labs-v1.js' });
const labs = sandbox.window.PennyScienceConceptLabs;

test('four topic labs expose individual lessons and correct initial calculations', () => {
  assert.deepEqual(Array.from(labs.topicIds), ['statistics','energy','ml','systems']);
  assert.equal(labs.calculate('statistics', {n:30,sigma:10}).standardError, 10 / Math.sqrt(30));
  assert.equal(labs.calculate('energy', {q:250,w:100}).deltaU, 150);
  const split = labs.calculate('ml', {trainPct:70,leakage:false});
  assert.equal(split.train + split.validation + split.test, 1000);
  assert.equal(split.train, 700);
  assert.equal(split.leakage, false);
  const response = labs.calculate('systems', {tau:8,time:8});
  assert.ok(Math.abs(response.percent - 63.21205588) < 1e-6);
});

test('parameter limits are clamped and invalid topic IDs are rejected', () => {
  assert.equal(labs.calculate('statistics', {n:999,sigma:-5}).n, 200);
  assert.equal(labs.calculate('statistics', {n:999,sigma:-5}).sigma, 1);
  assert.equal(labs.calculate('energy', {q:5000,w:-5000}).deltaU, 2000);
  assert.equal(labs.calculate('ml', {trainPct:100,leakage:true}).trainPct, 80);
  assert.equal(labs.calculate('systems', {tau:0,time:90}).time, 60);
  assert.throws(() => labs.calculate('not-a-topic', {}), /未知/);
});

test('every lab includes controls, a live output region, and clear instructional boundaries', () => {
  for (const topicId of labs.topicIds) {
    const html = labs.render(topicId);
    assert.match(html, /data-concept-lab/);
    assert.match(html, /data-concept-topic="/);
    assert.match(html, /data-concept-output aria-live="polite"/);
    assert.match(html, /本地交互模型/);
    assert.match(html, /教学|模型|假定|演示/);
  }
  assert.match(labs.render('statistics'), /标准误/);
  assert.match(labs.render('energy'), /ΔU = Q − W/);
  assert.match(labs.render('ml'), /数据泄漏/);
  assert.match(labs.render('systems'), /时间常数/);
  assert.equal(labs.render('mechanics'), '');
});

test('rendered output diagrams retain accessible titles and avoid external data dependencies', () => {
  assert.match(labs.renderOutput('statistics', labs.calculate('statistics', {})), /role="img" aria-labelledby="skp-stats-chart-title/);
  assert.match(labs.renderOutput('energy', labs.calculate('energy', {})), /role="img" aria-labelledby="skp-energy-title/);
  assert.match(labs.renderOutput('ml', labs.calculate('ml', {})), /role="img" aria-labelledby="skp-ml-title/);
  assert.match(labs.renderOutput('ml', labs.calculate('ml', {leakage:true})), /错误路径：先用全部数据 fit 预处理器/);
  assert.match(labs.renderOutput('ml', labs.calculate('ml', {leakage:false})), /正确路径：先切分/);
  assert.match(labs.renderOutput('systems', labs.calculate('systems', {})), /role="img" aria-labelledby="skp-system-title/);
  for (const topicId of labs.topicIds) {
    assert.doesNotMatch(labs.renderOutput(topicId, labs.calculate(topicId, {})), /https?:\/\//);
  }
});
