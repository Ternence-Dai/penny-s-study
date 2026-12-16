import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const sandbox = { window: {} };
for (const filename of [
  'science-concept-labs-v1.js',
  'science-expanded-concept-labs-v1.js',
  'science-expanded-concept-labs-v2.js'
]) {
  const source = fs.readFileSync(path.resolve(here, '../assets/js/' + filename), 'utf8');
  vm.runInNewContext(source, sandbox, { filename });
}
const labs = sandbox.window.PennyScienceConceptLabs;

test('four more lesson topics are registered with independent interactive interfaces', () => {
  for (const topicId of ['cell', 'ecosystem', 'algorithms', 'climate']) {
    assert.ok(labs.topicIds.includes(topicId), topicId + ' must be registered');
    const html = labs.render(topicId);
    assert.match(html, /data-concept-lab/);
    assert.match(html, new RegExp('data-concept-topic="' + topicId + '"'));
    assert.match(html, /data-concept-output aria-live="polite"/);
    assert.match(html, /type="range"/);
  }
});

test('cell expression converts a coding DNA strand to mRNA and translates codons', () => {
  const result = labs.calculate('cell', { mutationEnabled: false });
  assert.equal(result.original.dna, 'ATGGAATTTTAA');
  assert.equal(result.original.mrna, 'AUGGAAUUUUAA');
  assert.deepEqual(Array.from(result.original.codons), ['AUG', 'GAA', 'UUU', 'UAA']);
  assert.equal(result.original.protein, 'MEF');
  assert.equal(result.original.stopCodon, 'UAA');
  assert.equal(result.mutation.kind, '未启用变异');
  assert.match(labs.renderOutput('cell', result), /DNA → mRNA → 蛋白质/);
  assert.match(labs.renderOutput('cell', result), /role="img" aria-labelledby="skp-cell-title/);
});

test('single-base mutation demonstrates a missense change without inventing expression certainty', () => {
  const result = labs.calculate('cell', {
    mutationEnabled: true, mutationIndex: 4, replacementCode: 3
  });
  assert.equal(result.mutated.dna, 'ATGGTATTTTAA');
  assert.equal(result.mutated.mrna, 'AUGGUAUUUUAA');
  assert.equal(result.original.protein, 'MEF');
  assert.equal(result.mutated.protein, 'MVF');
  assert.equal(result.mutation.kind, '错义突变');
  assert.equal(result.mutation.codonIndex, 1);
  assert.match(labs.renderOutput('cell', result), /不等于真实蛋白质功能或疾病预测/);
});

test('ecosystem pyramid applies independent trophic transfer efficiencies at each step', () => {
  const result = labs.calculate('ecosystem', {
    producerKj: 1000, efficiency1: 10, efficiency2: 20, efficiency3: 5
  });
  assert.deepEqual(Array.from(result.levels, level => level.energyKj), [1000, 100, 20, 1]);
  assert.equal(result.totalTransferredPercent, 0.1);
  assert.equal(result.efficiency2, 20);
  assert.equal(result.totalLossKj, 999);
  assert.match(labs.renderOutput('ecosystem', result), /不是固定的 10% 定律/);
  assert.match(labs.renderOutput('ecosystem', result), /role="img" aria-labelledby="skp-ecosystem-title/);
});

test('binary search exposes correct step-by-step bounds and handles an absent target', () => {
  const found = labs.calculate('algorithms', { target: 17, step: 3 });
  assert.equal(found.found, true);
  assert.equal(found.foundIndex, 5);
  assert.equal(found.currentStep, 3);
  assert.equal(found.step, 3);
  assert.equal(found.steps.length, 3);
  assert.deepEqual(Array.from(found.steps, item => item.value), [25, 10, 17]);
  const absent = labs.calculate('algorithms', { target: 16, step: 99 });
  assert.equal(absent.found, false);
  assert.equal(absent.foundIndex, -1);
  assert.equal(absent.currentStep, absent.steps.length);
  assert.ok(absent.steps.length <= 5);
  assert.match(labs.renderOutput('algorithms', found), /前提：数组已按升序排列/);
  assert.match(labs.renderOutput('algorithms', found), /role="img" aria-labelledby="skp-algorithms-title/);
});

test('climate energy budget separates absorbed sunlight, reflected sunlight and outgoing infrared', () => {
  const equilibrium = labs.calculate('climate', {
    solarConstant: 1361, albedo: 0.3, radiativeForcing: 0,
    effectiveTemperatureK: 254.5781401166
  });
  assert.ok(Math.abs(equilibrium.netImbalance) < 0.0001);
  assert.ok(Math.abs(equilibrium.incomingSolar / 4 - 340.25) < 1e-9);
  assert.ok(Math.abs(equilibrium.reflectedShortwave - 102.075) < 1e-9);
  assert.ok(Math.abs(equilibrium.absorbedShortwave - 238.175) < 1e-9);
  const forced = labs.calculate('climate', {
    solarConstant: 1361, albedo: 0.3, radiativeForcing: 4,
    effectiveTemperatureK: 254.5781401166
  });
  assert.ok(forced.netImbalance > equilibrium.netImbalance);
  assert.ok(forced.equilibriumEffectiveTemperatureK > equilibrium.equilibriumEffectiveTemperatureK);
  assert.match(labs.renderOutput('climate', forced), /有效辐射温度/);
  assert.match(labs.renderOutput('climate', forced), /role="img" aria-labelledby="skp-climate-title/);
  assert.match(labs.renderOutput('climate', forced), /不是地表温度预测/);
});

test('all new lab parameters are bounded, invalid topics are rejected, and old labs still delegate', () => {
  assert.equal(labs.calculate('cell', { mutationEnabled:true, mutationIndex:99, replacementCode:9 }).mutation.position, 12);
  assert.equal(labs.calculate('ecosystem', { producerKj:999999, efficiency1:0, efficiency2:99, efficiency3:-1 }).levels[0].energyKj, 10000);
  assert.equal(labs.calculate('ecosystem', { producerKj:1000, efficiency1:0, efficiency2:99, efficiency3:-1 }).efficiencies[0], 5);
  assert.equal(labs.calculate('algorithms', { target:999, step:-4 }).currentStep, 0);
  assert.equal(labs.calculate('climate', { solarConstant:9999, albedo:2, radiativeForcing:99, effectiveTemperatureK:999 }).solarConstant, 1420);
  assert.equal(labs.calculate('climate', { solarConstant:9999, albedo:2, radiativeForcing:99, effectiveTemperatureK:999 }).albedo, 0.6);
  assert.throws(() => labs.calculate('not-a-topic', {}), /未知/);
  assert.ok(labs.render('statistics').includes('样本量'));
  assert.ok(labs.render('mechanics').includes('抛体运动'));
});
