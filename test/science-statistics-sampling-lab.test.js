import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/science-statistics-sampling-lab-v1.js', import.meta.url), 'utf8');
const platform = fs.readFileSync(new URL('../assets/js/science-knowledge-platform-v1.js', import.meta.url), 'utf8');
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const worker = fs.readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../assets/css/science-statistics-sampling-lab-v1.css', import.meta.url), 'utf8');

function load() {
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox, { filename: 'science-statistics-sampling-lab-v1.js' });
  return sandbox.window.PennyScienceSamplingLab;
}

test('finite synthetic population has transparent and exact group and overall means', () => {
  const lab = load();
  assert.equal(lab.version, '1.0.0');
  assert.equal(lab.population.all.length, 1000);
  assert.equal(lab.population.groupA.length, 600);
  assert.equal(lab.population.groupB.length, 400);
  assert.equal(lab.mean(lab.population.groupA), 40);
  assert.equal(lab.mean(lab.population.groupB), 65);
  assert.equal(lab.mean(lab.population.all), 50);
});

test('simple random sampling is centered on the full population and repeatable by seed', () => {
  const lab = load();
  const options = { strategy: 'srs', sampleSize: 30, repetitions: 1000, seed: 20261218 };
  const first = lab.simulate(options);
  const second = lab.simulate(options);
  assert.equal(first.meanOfMeans, second.meanOfMeans);
  assert.deepEqual(Array.from(first.sampleMeans), Array.from(second.sampleMeans));
  assert.ok(Math.abs(first.bias) < 0.3, 'simple random sample means should center near 50');
  assert.ok(first.coverage > 0.85 && first.coverage < 0.99,
    'normal-approximation intervals should cover the known target in most repetitions');
  assert.equal(first.frameSize, 1000);
});

test('convenience sampling creates a stable selection bias that more repetitions cannot remove', () => {
  const lab = load();
  const result = lab.simulate({ strategy: 'convenience', sampleSize: 30, repetitions: 1000, seed: 20261218 });
  assert.ok(result.bias > 14.5 && result.bias < 15.5);
  assert.ok(result.coverage < 0.02);
  assert.equal(result.frameSize, 400);
  assert.match(lab.render(), /只从 B 组招募样本/);
});

test('sample size changes precision but does not repair the convenience sampling frame', () => {
  const lab = load();
  const small = lab.simulate({ strategy: 'convenience', sampleSize: 20, repetitions: 600, seed: 77 });
  const large = lab.simulate({ strategy: 'convenience', sampleSize: 100, repetitions: 600, seed: 77 });
  assert.ok(Math.abs(small.bias - 15) < 0.3);
  assert.ok(Math.abs(large.bias - 15) < 0.2);
  assert.ok(large.spread < small.spread);
});

test('simulation validates ranges and chart identifies the target and simulated mean', () => {
  const lab = load();
  assert.throws(() => lab.simulate({ strategy: 'srs', sampleSize: 5, repetitions: 500, seed: 1 }), /10 到 120/);
  assert.throws(() => lab.simulate({ strategy: 'srs', sampleSize: 30, repetitions: 50, seed: 1 }), /100 到 1000/);
  const result = lab.simulate({ strategy: 'srs', sampleSize: 30, repetitions: 200, seed: 3 });
  const svg = lab.chartMarkup(result);
  assert.match(svg, /样本均值抽样分布/);
  assert.match(svg, /总体均值 50\.0/);
  assert.match(svg, /psl-target/);
  assert.match(svg, /psl-average/);
  assert.equal(lab.histogram([1, 2, 3], 2, 10).counts.reduce((sum, count) => sum + count, 0), 3);
});

test('statistics course, responsive styles and offline shell are wired without network or storage', () => {
  assert.ok(platform.includes('STATISTICS_LAB.render()'));
  assert.ok(platform.includes('STATISTICS_LAB.mount(modal)'));
  assert.ok(html.includes('science-statistics-sampling-lab-v1.js?v=20261218-statistics-sampling-lab-v1'));
  assert.ok(html.includes('science-statistics-sampling-lab-v1.css?v=20261218-statistics-sampling-lab-v1'));
  assert.ok(worker.includes('science-statistics-sampling-lab-v1.js?v=20261218-statistics-sampling-lab-v1'));
  assert.ok(worker.includes('science-statistics-sampling-lab-v1.css?v=20261218-statistics-sampling-lab-v1'));
  assert.match(worker, /penny-study-shell-v135/);
  assert.ok(css.includes('@media(max-width:720px)'));
  assert.ok(css.includes('prefers-reduced-motion'));
  assert.doesNotMatch(source, /fetch\s*\(|XMLHttpRequest|localStorage|indexedDB|navigator\./);
});
