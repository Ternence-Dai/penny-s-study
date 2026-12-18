import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const sandbox = { window: {} };
const sourcePath = path.resolve(here, '../assets/js/science-exploration-quests-v1.js');
const source = fs.existsSync(sourcePath) ? fs.readFileSync(sourcePath, 'utf8') : '';
if (source) vm.runInNewContext(source, sandbox, { filename: 'science-exploration-quests-v1.js' });
const quests = sandbox.window.PennyScienceExplorationQuests;

function createStorage(initial) {
  const values = new Map(initial || []);
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    raw(key) { return values.get(key); }
  };
}

const fixtures = [
  ['cell', { mutation: { kind: '错义突变', originalCodon: 'GAA', mutatedCodon: 'GUA' } }, { mutationEnabled: true, mutationIndex: 4, replacementCode: 3 }],
  ['ecosystem', { producerKj: 1000, efficiencies: [20, 20, 20], levels: [{energyKj:1000},{energyKj:200},{energyKj:40},{energyKj:8}] }, {}],
  ['algorithms', { mode: 1, target: 17, found: true, current: { found: true }, currentStep: 5 }, {}],
  ['climate', { albedo: 0.4, absorbedShortwave: 204.15 }, {}],
  ['remote', { ndvi: 0.0588, redReflectance: 40, nirReflectance: 45 }, {}],
  ['materials', { grainSize: 10, porosity: 5, relativeStrengthIndex: 1.276 }, {}],
  ['stars', { massSolar: 1.5, mainSequenceLifetimeGyr: 3.63 }, {}],
  ['statistics', { n: 100, sigma: 5, standardError: 0.5 }, { n: 100, sigma: 5 }],
  ['energy', { q: 600, w: 200, deltaU: 400 }, { q: 600, w: 200 }],
  ['ml', { trainPct: 70, total: 1000, train: 700, validation: 150, test: 150, validationPct: 15, testPct: 15, leakage: false }, { trainPct: 70, leakage: false }],
  ['systems', { tau: 5, time: 15, percent: 95.0212931632136 }, { tau: 5, time: 15 }],
  ['functions', { slope: 3, intercept: 2, x: 4, y: 14 }, { slope: 3, intercept: 2, x: 4 }],
  ['mechanics', { speed: 20, angleDeg: 45, gravity: 9.8, range: 400 / 9.8 }, { speed: 20, angleDeg: 45, gravity: 9.8 }],
  ['electrochem', { zincConcentration: 0.1, copperConcentration: 10, cellPotential: 1.159 }, { zincConcentration: 0.1, copperConcentration: 10 }],
  ['solar', { semiMajorAxis: 2, eccentricity: 0.5, phaseDeg: 0, radiusAU: 1, perihelionAU: 1, aphelionAU: 3 }, { semiMajorAxis: 2, eccentricity: 0.5, phaseDeg: 0 }],
  ['reactions', { limitingReagent: 'A', theoreticalProductMass: 35.744047619 }, {}]
];

test('all sixteen science lessons expose one concrete, measurable exploration mission', () => {
  assert.ok(quests, 'the exploration quest module must be loaded');
  assert.equal(quests.missions.length, 16);
  for (const [topicId, result, values] of fixtures) {
    const mission = quests.missions.find(item => item.topicId === topicId);
    assert.ok(mission, topicId + ' must have an exploration mission');
    assert.ok(mission.goal.length >= 12, topicId + ' mission must give the learner a concrete goal');
    assert.equal(quests.evaluate(topicId, result, values), true, topicId + ' valid result must pass');
  }
});

test('algorithm exploration mission rejects non-binary modes and steps beyond the five-comparison limit', () => {
  assert.equal(quests.evaluate('algorithms',{mode:0,target:17,found:true,current:{found:true},currentStep:5},{}),false);
  assert.equal(quests.evaluate('algorithms',{mode:1,target:17,found:true,current:{found:true},currentStep:6},{}),false);
  assert.equal(quests.evaluate('algorithms',{mode:1,target:17,found:true,current:{found:false},currentStep:4},{}),false);
});

test('live mission instruments map all sixteen lab models to current readings and target lines', () => {
  for (const [topicId, result] of fixtures) {
    const reading = quests.instrumentReading(topicId, result);
    assert.ok(reading.label, topicId + ' must expose a metric label');
    assert.ok(reading.value !== undefined && reading.value !== '', topicId + ' must expose a live value');
    assert.ok(reading.target, topicId + ' must expose the mission target');
    if (reading.scale) {
      assert.ok(reading.scale.max > reading.scale.min, topicId + ' scale must have a positive range');
      assert.ok(reading.scale.target >= reading.scale.min && reading.scale.target <= reading.scale.max,
        topicId + ' target marker must sit inside its declared scale');
    }
  }
});

test('a learner cannot claim a challenge before the experiment reaches its target', () => {
  const storage = createStorage();
  const failed = quests.verify('stars', { massSolar: 1, mainSequenceLifetimeGyr: 10 }, {}, storage, '2026-12-17T09:00:00.000Z');
  assert.equal(failed.passed, false);
  assert.equal(failed.completed, false);
  assert.equal(storage.raw(quests.storeKey), undefined);
  assert.equal(quests.getProgress(storage).completedCount, 0);
});

test('a successful challenge is persisted once and awards exactly one set of points', () => {
  const storage = createStorage();
  const first = quests.verify('remote', fixtures[4][1], fixtures[4][2], storage, '2026-12-17T09:00:00.000Z');
  assert.equal(first.passed, true);
  assert.equal(first.completed, true);
  assert.equal(first.pointsAwarded, 50);
  const second = quests.verify('remote', fixtures[4][1], fixtures[4][2], storage, '2026-12-17T09:05:00.000Z');
  assert.equal(second.completed, true);
  assert.equal(second.alreadyCompleted, true);
  assert.equal(second.pointsAwarded, 0);
  const progress = quests.getProgress(storage);
  assert.equal(progress.completedCount, 1);
  assert.equal(progress.points, 50);
  assert.deepEqual(Array.from(progress.completedTopics), ['remote']);
  assert.equal(progress.level, '科学探索者');
});

test('completed missions survive a fresh module instance and remain local to the learner device', () => {
  const storage = createStorage();
  quests.verify('materials', fixtures[5][1], fixtures[5][2], storage, '2026-12-17T09:00:00.000Z');
  const freshSandbox = { window: {} };
  vm.runInNewContext(source, freshSandbox, { filename: 'science-exploration-quests-v1.js' });
  const restored = freshSandbox.window.PennyScienceExplorationQuests.getProgress(storage);
  assert.equal(restored.completedCount, 1);
  assert.equal(restored.points, 50);
  assert.deepEqual(Array.from(restored.completedTopics), ['materials']);
});

test('damaged local quest history is preserved and locked instead of overwritten', () => {
  const raw = '{not valid json';
  const storage = createStorage([[ 'penny-science-exploration-quests-v1', raw ]]);
  const result = quests.verify('stars', fixtures[6][1], fixtures[6][2], storage, '2026-12-17T09:00:00.000Z');
  assert.equal(result.locked, true);
  assert.equal(result.completed, false);
  assert.equal(storage.raw(quests.storeKey), raw);
  assert.equal(quests.getProgress(storage).locked, true);
});

test('quest panel provides an accessible verification action and progress feedback', () => {
  const storage = createStorage();
  const html = quests.render('remote', quests.getProgress(storage));
  assert.match(html, /data-quest-panel/);
  assert.match(html, /data-quest-verify/);
  assert.match(html, /data-quest-instrument/);
  assert.match(html, /data-quest-instrument-value/);
  assert.match(html, /data-quest-instrument-target/);
  assert.match(html, /data-quest-instrument-scale/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /0 \/ 16/);
  assert.match(html, /任务提示/);
});
