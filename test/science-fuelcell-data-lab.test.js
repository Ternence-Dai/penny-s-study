import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../assets/js/science-fuelcell-data-lab-v1.js', import.meta.url), 'utf8');

function load() {
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox, { filename: 'science-fuelcell-data-lab-v1.js' });
  return sandbox.window.PennyFuelCellDataLab;
}

test('fuel-cell bench CSV import normalizes English and Chinese headers and derives power density', () => {
  const api = load();
  assert.ok(api, 'the fuel-cell data lab must expose a browser-safe API');
  const parsed = api.parseCsv([
    'current_density_A_cm2,cell_voltage_V,temp_C',
    '0.2,0.91,60',
    '0.6,0.82,60',
    '1.0,0.72,60'
  ].join('\n'));
  assert.equal(parsed.valid, true);
  assert.equal(parsed.rows.length, 3);
  assert.equal(parsed.rows[1].currentDensity, 0.6);
  assert.equal(parsed.rows[1].voltage, 0.82);
  const analysis = api.analyze(parsed.rows);
  assert.equal(analysis.points.length, 3);
  assert.ok(Math.abs(analysis.points[2].powerDensity - 0.72) < 1e-9);
  assert.equal(analysis.maxPowerPoint.currentDensity, 1);
  assert.ok(Math.abs(analysis.maxPowerPoint.powerDensity - 0.72) < 1e-9);
});

test('fuel-cell CSV parser supports quoted fields, tabular delimiters, Chinese aliases and Kelvin input', () => {
  const api = load();
  const parsed = api.parseCsv([
    '备注\t电流密度 (A/cm²)\t单电池电压 (V)\t温度 (K)',
    '"工况 A"\t0.4\t0.88\t333.15',
    '"工况 B"\t0.8\t0.79\t333.15',
    '"工况 C"\t1.2\t0.68\t333.15'
  ].join('\n'));
  assert.equal(parsed.valid, true);
  assert.equal(parsed.rows.length, 3);
  assert.ok(Math.abs(parsed.rows[0].temperatureC - 60) < 1e-8);
  assert.deepEqual(Array.from(parsed.temperatures), ['60.0']);
});

test('fuel-cell data analysis filters a selected temperature without mutating source rows', () => {
  const api = load();
  const parsed = api.parseCsv([
    'j_A_cm2,V_cell_V,temperature_C',
    '0.2,0.92,60',
    '0.8,0.78,60',
    '0.2,0.94,80',
    '0.8,0.84,80'
  ].join('\n'));
  assert.equal(parsed.valid, true);
  const filtered = api.analyze(parsed.rows, '80.0');
  assert.equal(filtered.points.length, 2);
  assert.ok(filtered.points.every(point => point.temperatureC === 80));
  assert.equal(parsed.rows.length, 4);
});

test('fuel-cell import reports missing required columns and rejects out-of-range measurements', () => {
  const api = load();
  const missing = api.parseCsv('voltage,temp_C\n0.8,60\n0.7,60');
  assert.equal(missing.valid, false);
  assert.equal(missing.error, 'missing-required-columns');

  const invalid = api.parseCsv([
    'current_density_A_cm2,voltage_V,temp_C',
    '-0.2,0.9,60',
    '0.4,1.8,60',
    '0.8,0.8,60',
    '1.2,0.7,60',
    '1.6,0.6,60'
  ].join('\n'));
  assert.equal(invalid.valid, true);
  assert.equal(invalid.rows.length, 3);
  assert.equal(invalid.skippedRows, 2);
  assert.ok(invalid.errors.length >= 2);
});

test('fuel-cell lab stays empty until real CSV is selected and explains local-only processing', () => {
  const html = load().render();
  assert.match(html, /data-fuelcell-import/);
  assert.match(html, /data-fuelcell-export/);
  assert.match(html, /本地浏览器处理/);
  assert.match(html, /不会上传/);
  assert.match(html, /current_density_A_cm2/);
  assert.doesNotMatch(html, /0\.91|0\.82|0\.72/);
});

test('fuel-cell import converts explicit A/m², mA/cm² and mV units into canonical A/cm² and V', () => {
  const api = load();
  const si = api.parseCsv([
    'current_density_A_m2,cell_voltage_mV,temp_C',
    '200,910,60',
    '600,820,60',
    '1000,720,60'
  ].join('\n'));
  assert.equal(si.valid, true);
  assert.equal(si.rows[0].currentDensity, 0.02);
  assert.equal(si.rows[0].voltage, 0.91);
  assert.ok(Math.abs(api.analyze(si.rows).maxPowerPoint.powerDensity - 0.072) < 1e-9);

  const milli = api.parseCsv([
    'current_density_mA_cm2,cell_voltage_V',
    '200,0.91',
    '600,0.82',
    '1000,0.72'
  ].join('\n'));
  assert.equal(milli.valid, true);
  assert.equal(milli.rows[0].currentDensity, 0.2);
  assert.equal(milli.rows[2].currentDensity, 1);

  const kilo = api.parseCsv([
    'current_density_kA_m2,cell_voltage_V',
    '0.2,0.91',
    '0.6,0.82',
    '1.0,0.72'
  ].join('\n'));
  assert.equal(kilo.valid, true);
  assert.ok(Math.abs(kilo.rows[0].currentDensity - 0.02) < 1e-12);

  const milliPerSquareMetre = api.parseCsv([
    'current_density_mA_m2,cell_voltage_V',
    '2000000,0.91',
    '6000000,0.82',
    '10000000,0.72'
  ].join('\n'));
  assert.equal(milliPerSquareMetre.valid, true);
  assert.ok(Math.abs(milliPerSquareMetre.rows[0].currentDensity - 0.2) < 1e-12);
});

test('fuel-cell import rejects stack-voltage columns when the workspace promises per-cell voltage', () => {
  const api = load();
  const parsed = api.parseCsv([
    'current_density_A_cm2,stack_voltage_V,temp_C',
    '0.2,30,60',
    '0.6,27,60',
    '1.0,24,60'
  ].join('\n'));
  assert.equal(parsed.valid, false);
  assert.equal(parsed.error, 'missing-required-columns');
});
