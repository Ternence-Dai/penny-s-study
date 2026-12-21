import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/science-dynamic-visual-engine-v1.js', import.meta.url), 'utf8');
function load() {
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox, { filename: 'science-dynamic-visual-engine-v1.js' });
  return sandbox.window.PennyScienceDynamicVisuals;
}

test('the dynamic visual engine covers all twenty-four structured science topics', () => {
  const api = load();
  assert.equal(api.version, '1.0.0');
  assert.equal(api.topicIds.length, 24);
  for (const topic of api.topicIds) {
    assert.equal(api.has(topic), true, topic + ' must have a topic-specific live model');
    const markup = api.render(topic);
    assert.match(markup, /data-dynamic-lab/);
    assert.match(markup, new RegExp('data-dynamic-topic="' + topic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"'));
    const result = api.compute(topic, {});
    assert.ok(result && typeof result.svg === 'string' && result.svg.includes('<svg'), topic + ' must render an SVG scene');
    assert.ok(Array.isArray(result.metrics) && result.metrics.length >= 2, topic + ' must expose live numerical readouts');
    assert.ok(typeof result.insight === 'string' && result.insight.length > 8, topic + ' must explain the observed cause/effect');
  }
});

test('projectile simulation recomputes range and flight time from speed and angle', () => {
  const result = load().compute('mechanics', { speed: 24, angle: 45 });
  const range = Number(result.metrics[0][1].replace(' m', ''));
  const time = Number(result.metrics[2][1].replace(' s', ''));
  assert.ok(Math.abs(range - (24 * 24 / 9.81)) < 0.1);
  assert.ok(Math.abs(time - (2 * 24 * Math.sin(Math.PI / 4) / 9.81)) < 0.1);
});

test('series circuit calculations obey Ohm law and voltage division', () => {
  const result = load().compute('circuits', { voltage: 12, r1: 30, r2: 60 });
  assert.ok(Math.abs(Number(result.metrics[0][1].replace(' A', '')) - 12 / 90) < 0.001);
  assert.equal(Number(result.metrics[1][1].replace(' V', '')).toFixed(2), '4.00');
  assert.equal(Number(result.metrics[2][1].replace(' W', '')).toFixed(2), '1.60');
});

test('hydrology and remote sensing models update from their physical definitions', () => {
  const water = load().compute('hydrology', { precipitation: 120, evaporation: 60, runoff: 40 });
  assert.equal(water.metrics[2][1], '+20 mm');
  const ndvi = load().compute('remote', { red: 0.15, nir: 0.65 });
  assert.equal(Number(ndvi.metrics[0][1]).toFixed(3), '0.625');
});

test('fuel-cell, transit and evolution scenes retain explicit model boundaries', () => {
  const api = load();
  const fuel = api.compute('fuelcell', { current: 1, temperature: 70 });
  assert.match(fuel.insight, /简化模型/);
  const transit = api.compute('exoplanets', { planet: 3, star: 1 });
  assert.match(transit.svg, /凌日/);
  assert.ok(Number(transit.metrics[0][1].replace(' ppm', '')) > 0);
  const selection = api.compute('evolution', { frequency: 0.3, selection: 0.15 });
  assert.ok(Number(selection.metrics[2][1]) > 0.3);
});

test('the live engine is local-first and has no runtime CDN or API dependency', () => {
  assert.doesNotMatch(source, /https?:\/\//);
  assert.match(source, /prefers-reduced-motion|data-playing/);
  assert.match(source, /data-dv-field/);
  assert.match(source, /PennyScienceDynamicVisuals/);
});

test('statistics confidence intervals use the selected 90%-99% two-sided normal quantiles', () => {
  const api = load();
  const zScores = [
    1.6448536269514722,1.6953977102721358,1.7506860712521692,
    1.8119106729525973,1.8807936081512509,1.959963984540054,
    2.053748910631823,2.17009037758456,2.3263478740408408,
    2.5758293035489004
  ];
  for (let confidence = 90; confidence <= 99; confidence += 1) {
    const result = api.compute('statistics', { n: 100, confidence });
    const expectedHalfWidth = (zScores[confidence - 90] * 1.5).toFixed(2);
    assert.equal(result.metrics[2][1], expectedHalfWidth,
      confidence + '% interval must use its standard normal quantile');
    assert.ok(result.svg.includes('(' + confidence + '% 置信区间)'),
      confidence + '% must be displayed on the confidence-band graphic');
    assert.ok(!result.svg.includes('95%?'), 'the placeholder confidence label must be removed');
    assert.match(result.insight, /总体标准差 σ = 15 已知/);
  }
});

test('statistics confidence level is clamped to the supported integer range', () => {
  const api = load();
  const low = api.compute('statistics', { n: 100, confidence: 89.4 });
  const high = api.compute('statistics', { n: 100, confidence: 100 });
  assert.ok(low.svg.includes('(90% 置信区间)'));
  assert.ok(high.svg.includes('(99% 置信区间)'));
});
