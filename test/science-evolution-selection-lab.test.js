import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = path => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const source = read('../assets/js/science-evolution-selection-lab-v1.js');
const css = read('../assets/css/science-evolution-selection-lab-v1.css');
const html = read('../index.html');
const worker = read('../service-worker.js');
const platform = read('../assets/js/science-knowledge-platform-v1.js');

function loadApi() {
  const window = {};
  vm.runInNewContext(source, { window }, { filename: 'science-evolution-selection-lab-v1.js' });
  return window.PennyScienceEvolutionLab;
}

test('Hardy-Weinberg genotype frequencies sum to one for a valid allele frequency', () => {
  const genotype = loadApi().genotypeFrequencies(0.3);
  assert.ok(Math.abs(genotype.AA - 0.09) < 1e-12);
  assert.ok(Math.abs(genotype.Aa - 0.42) < 1e-12);
  assert.ok(Math.abs(genotype.aa - 0.49) < 1e-12);
  assert.ok(Math.abs(genotype.AA + genotype.Aa + genotype.aa - 1) < 1e-12);
});

test('without selection or mutation, allele frequency remains unchanged across generations', () => {
  const result = loadApi().simulate({
    initialA: 0.31, selection: 0, mutation: 0, shiftGeneration: 40, generations: 80
  });
  assert.ok(result.rows.every(row => Math.abs(row.pA - 0.31) < 1e-12));
  assert.equal(result.rows[39].favorsA, true);
  assert.equal(result.rows[40].favorsA, false);
});

test('selection changes allele frequency in the favored direction before and after environmental shift', () => {
  const result = loadApi().simulate({
    initialA: 0.35, selection: 0.2, mutation: 0.001, shiftGeneration: 35, generations: 80
  });
  assert.ok(result.rows[34].pA > 0.9, 'A should rise while it is favored');
  assert.ok(result.rows[80].pA < result.rows[34].pA, 'A should decline after a becomes favored');
  assert.equal(result.environmentChanged, true);
  assert.ok(result.final.heterozygosity > 0);
});

test('symmetric mutation moves allele frequency toward a polymorphic equilibrium without selection', () => {
  const result = loadApi().simulate({
    initialA: 0.2, selection: 0, mutation: 0.01, shiftGeneration: 40, generations: 80
  });
  assert.ok(result.final.pA > 0.4 && result.final.pA < 0.5);
  assert.ok(result.final.heterozygosity > 0.45);
});

test('changing environment after the simulation horizon is explicit and parameter bounds are enforced', () => {
  const api = loadApi();
  const result = api.simulate({
    initialA: 0.35, selection: 0.2, mutation: 0.001, shiftGeneration: 120, generations: 80
  });
  assert.equal(result.environmentChanged, false);
  assert.ok(result.final.pA > 0.9);
  assert.throws(() => api.simulate({initialA: 1.1, selection: 0.2, mutation: 0.001, shiftGeneration: 35, generations: 80}), /initialA/);
  assert.throws(() => api.simulate({initialA: 0.3, selection: 0.8, mutation: 0.001, shiftGeneration: 35, generations: 80}), /selection/);
});

test('evolution lab SVG, explanation and course integration are accessible and offline', () => {
  const api = loadApi();
  const simulation = api.simulate(api.defaults);
  const svg = api.chartMarkup(simulation);
  assert.match(svg, /pel-line/);
  assert.match(svg, /pel-shift/);
  assert.match(svg, /aria-labelledby="pel-chart-title pel-chart-desc"/);
  const markup = api.render();
  assert.match(markup, /data-evolution-lab/);
  assert.match(markup, /data-evolution-field="shiftGeneration"/);
  assert.match(markup, /模型假设与边界/);
  assert.match(platform, /EVOLUTION_LAB\.render\(\)/);
  assert.match(platform, /EVOLUTION_LAB\.mount\(modal\)/);
  assert.ok(html.includes('science-evolution-selection-lab-v1.js?v=20261218-evolution-selection-lab-v1'));
  assert.ok(html.includes('science-evolution-selection-lab-v1.css?v=20261218-evolution-selection-lab-v1'));
  assert.ok(worker.includes('science-evolution-selection-lab-v1.js?v=20261218-evolution-selection-lab-v1'));
  assert.ok(worker.includes('science-evolution-selection-lab-v1.css?v=20261218-evolution-selection-lab-v1'));
  assert.match(worker, /penny-study-shell-v143/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /prefers-reduced-motion/);
  assert.doesNotMatch(source, /fetch\s*\(|XMLHttpRequest|localStorage|indexedDB|navigator\./);
});
