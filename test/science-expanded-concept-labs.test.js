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
const expandedSource = fs.readFileSync(path.resolve(here, '../assets/js/science-expanded-concept-labs-v1.js'), 'utf8');
vm.runInNewContext(expandedSource, sandbox, { filename: 'science-expanded-concept-labs-v1.js' });
const expandedV2Source = fs.readFileSync(path.resolve(here, '../assets/js/science-expanded-concept-labs-v2.js'), 'utf8');
vm.runInNewContext(expandedV2Source, sandbox, { filename: 'science-expanded-concept-labs-v2.js' });
const labs = sandbox.window.PennyScienceConceptLabs;

test('the next four science topics are registered as interactive labs', () => {
  for (const topicId of ['functions', 'mechanics', 'electrochem', 'solar']) {
    assert.ok(labs.topicIds.includes(topicId), topicId + ' must be registered');
    const html = labs.render(topicId);
    assert.match(html, /data-concept-lab/);
    assert.match(html, new RegExp('data-concept-topic="' + topicId + '"'));
    assert.match(html, /data-concept-output aria-live="polite"/);
    assert.match(html, /type="range"/);
  }
});

test('linear function lab responds to slope, intercept, and evaluation-point changes', () => {
  const result = labs.calculate('functions', { slope: 2, intercept: 1, x: 3 });
  assert.equal(result.slope, 2);
  assert.equal(result.intercept, 1);
  assert.equal(result.x, 3);
  assert.equal(result.y, 7);
  assert.equal(result.derivative, 2);
  assert.match(labs.renderOutput('functions', result), /y = 2x \+ 1/);
  assert.match(labs.renderOutput('functions', result), /role="img" aria-labelledby="skp-functions-title/);
});

test('projectile lab calculates range, flight time, apex and a point on the trajectory', () => {
  const result = labs.calculate('mechanics', {
    speed: 20, angleDeg: 45, gravity: 9.8, progressPct: 50
  });
  assert.ok(Math.abs(result.flightTime - 2.886) < 0.002);
  assert.ok(Math.abs(result.range - 40.8163) < 0.002);
  assert.ok(Math.abs(result.maxHeight - 10.2041) < 0.002);
  assert.ok(Math.abs(result.x - result.range / 2) < 0.002);
  assert.ok(Math.abs(result.y - result.maxHeight) < 0.002);
  assert.match(labs.renderOutput('mechanics', result), /抛体轨迹/);
  assert.match(labs.renderOutput('mechanics', result), /role="img" aria-labelledby="skp-mechanics-title/);
});

test('Daniell cell lab uses the Nernst equation and explicit concentration assumptions', () => {
  const standard = labs.calculate('electrochem', {
    zincConcentration: 1, copperConcentration: 1
  });
  assert.ok(Math.abs(standard.cellPotential - 1.10) < 1e-9);
  const nonstandard = labs.calculate('electrochem', {
    zincConcentration: 10, copperConcentration: 0.1
  });
  assert.ok(Math.abs(nonstandard.cellPotential - 1.04084) < 0.0001);
  assert.equal(nonstandard.reactionQuotient, 100);
  assert.match(labs.renderOutput('electrochem', standard), /能斯特方程/);
  assert.match(labs.renderOutput('electrochem', standard), /role="img" aria-labelledby="skp-electrochem-title/);
});

test('Kepler orbit lab derives distance, perihelion, aphelion and period with solar-mass assumption', () => {
  const result = labs.calculate('solar', {
    semiMajorAxis: 1, eccentricity: 0.2, phaseDeg: 0
  });
  assert.ok(Math.abs(result.perihelionAU - 0.8) < 1e-9);
  assert.ok(Math.abs(result.aphelionAU - 1.2) < 1e-9);
  assert.ok(Math.abs(result.orbitalPeriodYears - 1) < 1e-9);
  assert.ok(Math.abs(result.radiusAU - 0.8) < 1e-9);
  const quarter = labs.calculate('solar', {
    semiMajorAxis: 1, eccentricity: 0.2, phaseDeg: 90
  });
  assert.ok(Math.abs(quarter.radiusAU - 0.96) < 1e-9);
  assert.match(labs.renderOutput('solar', result), /开普勒第三定律/);
  assert.match(labs.renderOutput('solar', result), /role="img" aria-labelledby="skp-solar-title/);
});

test('new labs clamp parameter boundaries and reject unsupported topic IDs', () => {
  assert.equal(labs.calculate('functions', { slope: 99, intercept: -99, x: 99 }).slope, 5);
  assert.equal(labs.calculate('functions', { slope: 99, intercept: -99, x: 99 }).intercept, -10);
  assert.equal(labs.calculate('mechanics', { speed: 999, angleDeg: 0, gravity: 0, progressPct: 200 }).speed, 50);
  assert.equal(labs.calculate('mechanics', { speed: 999, angleDeg: 0, gravity: 0, progressPct: 200 }).angleDeg, 5);
  assert.equal(labs.calculate('electrochem', { zincConcentration: 99, copperConcentration: 0 }).zincConcentration, 10);
  assert.equal(labs.calculate('solar', { semiMajorAxis: 99, eccentricity: 1, phaseDeg: 720 }).semiMajorAxis, 5);
  assert.equal(labs.calculate('solar', { semiMajorAxis: 99, eccentricity: 1, phaseDeg: 720 }).eccentricity, 0.8);
  assert.throws(() => labs.calculate('not-a-topic', {}), /未知/);
});


test('remote sensing lab computes a bounded NDVI index and explains the teaching threshold', () => {
  const result = labs.calculate('remote', { redReflectance: 8, nirReflectance: 55 });
  assert.ok(Math.abs(result.ndvi - (47 / 63)) < 1e-12);
  assert.equal(result.interpretation, '较高植被指数（教学阈值）');
  assert.equal(labs.calculate('remote', { redReflectance: 0, nirReflectance: 0 }).ndvi, 0);
  assert.equal(labs.calculate('remote', { redReflectance: 100, nirReflectance: -10 }).redReflectance, 60);
  assert.match(labs.render('remote'), /data-concept-topic="remote"/);
  assert.match(labs.renderOutput('remote', result), /NDVI/);
  assert.match(labs.renderOutput('remote', result), /role="img"/);
});

test('materials lab exposes normalized illustrative strength trends, not measured MPa', () => {
  const reference = labs.calculate('materials', { grainSize: 20, porosity: 0 });
  const finer = labs.calculate('materials', { grainSize: 10, porosity: 0 });
  const porous = labs.calculate('materials', { grainSize: 20, porosity: 20 });
  assert.equal(reference.relativeStrengthIndex, 1);
  assert.ok(finer.relativeStrengthIndex > reference.relativeStrengthIndex);
  assert.ok(finer.grainColumns > reference.grainColumns,
    'finer grain size must render more visible grain cells');
  assert.ok(porous.relativeStrengthIndex < reference.relativeStrengthIndex);
  assert.ok(reference.relativeStrengthIndex >= 0 && reference.relativeStrengthIndex <= 3);
  assert.match(labs.render('materials'), /data-concept-topic="materials"/);
  assert.match(labs.renderOutput('materials', reference), /微观组织/);
  assert.match(labs.renderOutput('materials', reference), /示意趋势/);
});

test('stellar evolution lab links mass to luminosity, temperature, and approximate main-sequence lifetime', () => {
  const solar = labs.calculate('stars', { massSolar: 1 });
  const heavier = labs.calculate('stars', { massSolar: 2 });
  assert.ok(Math.abs(solar.luminositySolar - 1) < 1e-12);
  assert.ok(Math.abs(solar.temperatureK - 5772) < 1e-9);
  assert.ok(Math.abs(solar.mainSequenceLifetimeGyr - 10) < 1e-12);
  assert.ok(heavier.luminositySolar > solar.luminositySolar);
  assert.ok(heavier.temperatureK > solar.temperatureK);
  assert.ok(heavier.mainSequenceLifetimeGyr < solar.mainSequenceLifetimeGyr);
  assert.match(labs.render('stars'), /data-concept-topic="stars"/);
  assert.match(labs.renderOutput('stars', solar), /赫罗图/);
  assert.match(labs.renderOutput('stars', solar), /近似标度关系/);
});
