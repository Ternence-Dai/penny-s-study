import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const source = read('../assets/js/science-cell-membrane-lab-v1.js');
const css = read('../assets/css/science-cell-membrane-lab-v1.css');
const html = read('../index.html');
const worker = read('../service-worker.js');
const platform = read('../assets/js/science-knowledge-platform-v1.js');
const curriculum = read('../assets/js/science-lesson-content-v1.js');

function api() {
  const window = {};
  vm.runInNewContext(source, { window }, { filename: 'science-cell-membrane-lab-v1.js' });
  return window.PennyCellMembraneLab;
}

test('diffusion model conserves solute and converges to the volume-weighted equilibrium', () => {
  const lab = api();
  const initial = lab.diffusion({
    inside: 500, outside: 100, insideVolume: 1, outsideVolume: 1.5,
    permeability: 1, time: 0
  });
  assert.equal(initial.insideNow, 500);
  assert.equal(initial.outsideNow, 100);
  assert.equal(initial.equilibrium, 260);
  assert.equal(initial.totalMoles, 650);

  const later = lab.diffusion({
    inside: 500, outside: 100, insideVolume: 1, outsideVolume: 1.5,
    permeability: 1, time: 20
  });
  assert.ok(later.insideNow < initial.insideNow);
  assert.ok(later.outsideNow > initial.outsideNow);
  assert.ok(Math.abs(later.massError) < 1e-10);
  assert.ok(Math.abs(later.insideNow * 1 + later.outsideNow * 1.5 - 650) < 1e-10);
  assert.equal(later.fluxDirection, 'inside-to-outside');

  const blocked = lab.diffusion({
    inside: 500, outside: 100, insideVolume: 1, outsideVolume: 1.5,
    permeability: 0, time: 20
  });
  assert.equal(blocked.insideNow, 500);
  assert.equal(blocked.outsideNow, 100);

  const balanced = lab.diffusion({
    inside: 300, outside: 300, insideVolume: 1, outsideVolume: 1.5,
    permeability: 2, time: 40
  });
  assert.equal(balanced.fluxDirection, 'balanced');
  assert.equal(balanced.insideNow, 300);
  assert.equal(balanced.outsideNow, 300);
  assert.throws(() => lab.diffusion({ insideVolume: 0 }), /volumes must be positive/);
});

test('osmosis model predicts hypotonic swelling, hypertonic shrinkage and isotonic balance', () => {
  const lab = api();
  const hypotonic = lab.osmosis({
    insideOsm: 300, outsideOsm: 150, permeability: 1, time: 15
  });
  assert.equal(hypotonic.tonicity, 'hypotonic');
  assert.equal(hypotonic.waterDirection, 'into-cell');
  assert.ok(hypotonic.volumeRatio > 1);
  assert.equal(hypotonic.equilibriumVolumeRatio, 2);
  assert.ok(hypotonic.insideNow < 300);

  const hypertonic = lab.osmosis({
    insideOsm: 300, outsideOsm: 450, permeability: 1, time: 15
  });
  assert.equal(hypertonic.tonicity, 'hypertonic');
  assert.equal(hypertonic.waterDirection, 'out-of-cell');
  assert.ok(hypertonic.volumeRatio < 1);
  assert.ok(hypertonic.volumeRatio > hypertonic.equilibriumVolumeRatio);

  const isotonic = lab.osmosis({
    insideOsm: 300, outsideOsm: 300, permeability: 1, time: 20
  });
  assert.equal(isotonic.tonicity, 'isotonic');
  assert.equal(isotonic.waterDirection, 'balanced');
  assert.equal(isotonic.volumeRatio, 1);
  assert.equal(isotonic.osmoticPressureDifferenceKPa, 0);

  const impermeable = lab.osmosis({
    insideOsm: 300, outsideOsm: 150, permeability: 0, time: 20
  });
  assert.equal(impermeable.volumeRatio, 1);
  assert.throws(() => lab.osmosis({ outsideOsm: 0 }), /osmolarity and temperature must be positive/);
});

test('cell transport interface exposes two mechanisms, live SVG, controls and honest model limits', () => {
  const markup = api().render();
  for (const token of [
    'data-penny-cell-lab', 'data-pcl-mode', 'value="diffusion"', 'value="osmosis"',
    'data-pcl-di', 'data-pcl-do', 'data-pcl-oi', 'data-pcl-oo',
    'data-pcl-vi', 'data-pcl-vo', 'data-pcl-p', 'data-pcl-time',
    'data-pcl-solute-arrow', 'data-pcl-water-arrow', 'data-pcl-curve-in',
    'data-pcl-curve-out', 'data-pcl-curve-volume', 'data-pcl-mass-error',
    'data-pcl-volume-eq', 'data-pcl-pressure', '25°C 理想范特霍夫关系', 'aria-live="polite"',
    'SIMULATED', '可重复的教学模拟'
  ]) assert.ok(markup.includes(token), 'missing cell transport surface: ' + token);
});

test('cell lab mounts only in the cell and genetics curriculum and loads before platform boot', () => {
  assert.match(platform, /const CELL_MEMBRANE_LAB = window\.PennyCellMembraneLab/);
  assert.match(platform, /topicId === 'cell' && CELL_MEMBRANE_LAB/);
  assert.match(platform, /cellMembraneLabUi\+/);
  assert.match(platform, /id === 'cell' && CELL_MEMBRANE_LAB\) CELL_MEMBRANE_LAB\.mount\(modal\)/);
  assert.match(curriculum, /topicId:'cell'/);
  assert.match(curriculum, /细胞膜运输实验台/);
  assert.match(html, /science-cell-membrane-lab-v1\.js\?v=20261218-cell-membrane-lab-v1/);
  assert.match(html, /science-cell-membrane-lab-v1\.css\?v=20261218-cell-membrane-lab-v1/);
  assert.ok(html.indexOf('science-cell-membrane-lab-v1.js') < html.indexOf('science-knowledge-platform-v1.js'));
});

test('cell lab is precached offline, responsive, keyboard-visible and isolated from network/storage', () => {
  assert.match(worker, /penny-study-shell-v140/);
  assert.match(worker, /science-cell-membrane-lab-v1\.js\?v=20261218-cell-membrane-lab-v1/);
  assert.match(worker, /science-cell-membrane-lab-v1\.css\?v=20261218-cell-membrane-lab-v1/);
  assert.doesNotMatch(source, /localStorage|indexedDB|fetch\s*\(|XMLHttpRequest/);
  assert.doesNotMatch(source, /\.setAttribute\([^;]+\)\.setAttribute\(/);
  assert.match(css, /@media\(max-width:880px\)/);
  assert.match(css, /@media\(max-width:600px\)/);
  assert.match(css, /focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
});
