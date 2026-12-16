import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/science-stoichiometry-lab-v1.js', import.meta.url), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { filename: 'science-stoichiometry-lab-v1.js' });
const lab = sandbox.window.PennyStoichiometryLab;

test('balanced reaction stoichiometry identifies the limiting reagent and theoretical product', () => {
  const result = lab.analyze(lab.sampleInput());
  assert.equal(result.limitingReagent, 'A');
  assert.ok(Math.abs(result.molesA - 4 / 2.016) < 1e-12);
  assert.ok(Math.abs(result.molesB - 32 / 31.998) < 1e-12);
  assert.ok(Math.abs(result.productMoles - result.molesA) < 1e-12);
  assert.ok(Math.abs(result.theoreticalProductMass - result.molesA * 18.015) < 1e-10);
  assert.ok(result.remainingB > 0);
  assert.equal(result.remainingA, 0);
});

test('stoichiometric quantities consume both reactants within tolerance', () => {
  const result = lab.analyze({
    coefficientA:2,coefficientB:1,coefficientProduct:2,
    massA:4.032,molarMassA:2.016,
    massB:31.998,molarMassB:31.998,
    molarMassProduct:18.015
  });
  assert.equal(result.limitingReagent,'stoichiometric');
  assert.ok(result.remainingA < 1e-12);
  assert.ok(result.remainingB < 1e-12);
});

test('the other reactant can be limiting and excess material is retained', () => {
  const result = lab.analyze({
    coefficientA:2,coefficientB:1,coefficientProduct:2,
    massA:8.064,molarMassA:2.016,
    massB:31.998,molarMassB:31.998,
    molarMassProduct:18.015
  });
  assert.equal(result.limitingReagent,'B');
  assert.ok(Math.abs(result.remainingA - 2) < 1e-12);
  assert.ok(Math.abs(result.remainingMassA - 4.032) < 1e-12);
  assert.equal(result.remainingB,0);
});

test('measured yield is optional, retains values over 100 percent and does not fabricate measurement', () => {
  const base = lab.analyze(lab.sampleInput());
  assert.equal(base.actualYieldPercent,null);
  const withYield = lab.analyze({...lab.sampleInput(),actualProductMass:base.theoreticalProductMass*1.05});
  assert.ok(Math.abs(withYield.actualYieldPercent-105)<1e-9);
  assert.equal(withYield.inputs.actualProductMass,base.theoreticalProductMass*1.05);
  const zero = lab.analyze({...lab.sampleInput(),actualProductMass:0});
  assert.equal(zero.actualYieldPercent,0);
});

test('invalid coefficients, masses and molar masses are rejected', () => {
  assert.throws(() => lab.analyze({...lab.sampleInput(),coefficientA:0}), /必须在/);
  assert.throws(() => lab.analyze({...lab.sampleInput(),coefficientA:1.5}), /必须是整数/);
  assert.throws(() => lab.analyze({...lab.sampleInput(),massA:0}), /必须在/);
  assert.throws(() => lab.analyze({...lab.sampleInput(),molarMassProduct:0}), /必须在/);
  assert.throws(() => lab.analyze({...lab.sampleInput(),actualProductMass:-1}), /必须在/);
});

test('lesson view is explicit about balanced-equation and model boundaries', () => {
  assert.ok(lab.render().includes('请先独立完成并核对反应方程式配平'));
  assert.ok(lab.render().includes('副反应'));
  assert.ok(lab.render().includes('data-stoich-lab'));
});
