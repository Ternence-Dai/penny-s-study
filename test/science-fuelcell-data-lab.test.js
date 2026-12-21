import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../assets/js/science-fuelcell-data-lab-v1.js', import.meta.url), 'utf8');
const stylesheet = fs.readFileSync(new URL('../assets/css/science-fuelcell-data-lab-v1.css', import.meta.url), 'utf8');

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

test('fuel-cell CSV header normalization remains BOM-safe and case-insensitive', () => {
  const api = load();
  const parsed = api.parseCsv([
    '\\uFEFFCURRENT_DENSITY_A_CM2,CELL_VOLTAGE_V,TEMP_C',
    '0.2,0.91,60',
    '0.6,0.82,60',
    '1.0,0.72,60'
  ].join('\\n'));
  assert.equal(parsed.valid, true);
  assert.equal(parsed.rows.length, 3);
  assert.equal(parsed.rows[0].currentDensity, 0.2);
  assert.equal(parsed.rows[0].voltage, 0.91);
});

test('fuel-cell diagnostics separate temperature groups and flag repeated operating points, voltage recovery and sparse intervals', () => {
  const api = load();
  assert.equal(api.version, '1.2.0');
  const rows = [
    { currentDensity:0.1, voltage:0.9, temperatureC:70, sourceRow:2 },
    { currentDensity:0.2, voltage:0.8, temperatureC:70, sourceRow:3 },
    { currentDensity:0.2, voltage:0.81, temperatureC:70, sourceRow:4 },
    { currentDensity:0.3, voltage:0.84, temperatureC:70, sourceRow:5 },
    { currentDensity:0.4, voltage:0.72, temperatureC:70, sourceRow:6 },
    { currentDensity:0.9, voltage:0.65, temperatureC:70, sourceRow:7 },
    { currentDensity:0.2, voltage:0.76, temperatureC:80, sourceRow:8 }
  ];
  const result = api.diagnose(rows);
  assert.equal(result.pointCount, 7);
  assert.equal(result.groupCount, 2);
  assert.equal(result.repeatedPointGroups.length, 1);
  assert.equal(result.repeatedPointCount, 1);
  assert.deepEqual(Array.from(result.repeatedPointGroups[0].sourceRows), [3, 4]);
  assert.equal(result.voltageRiseSegments.length, 1);
  assert.equal(result.voltageRiseSegments[0].group, '70.0 °C');
  assert.ok(result.voltageRiseSegments[0].voltageRiseMv > 5);
  assert.equal(result.largeSamplingGaps.length, 1);
  assert.equal(result.largeSamplingGaps[0].group, '70.0 °C');
  assert.ok(result.largeSamplingGaps[0].ratio > 3);
});

test('fuel-cell diagnostic controls bound thresholds and temperature filtering isolates a single condition', () => {
  const api = load();
  const rows = [
    { currentDensity:0.1, voltage:0.9, temperatureC:70, sourceRow:2 },
    { currentDensity:0.2, voltage:0.8, temperatureC:70, sourceRow:3 },
    { currentDensity:0.3, voltage:0.84, temperatureC:70, sourceRow:4 },
    { currentDensity:0.4, voltage:0.72, temperatureC:70, sourceRow:5 },
    { currentDensity:0.9, voltage:0.65, temperatureC:70, sourceRow:6 },
    { currentDensity:0.2, voltage:0.76, temperatureC:80, sourceRow:7 }
  ];
  const strict = api.diagnose(rows, {
    selectedTemperature:'80.0',
    currentTolerance:-1,
    voltageRiseThresholdMv:500,
    gapMultiplier:0
  });
  assert.equal(strict.selectedTemperature, '80.0');
  assert.equal(strict.pointCount, 1);
  assert.equal(strict.groupCount, 1);
  assert.equal(strict.groups[0].label, '80.0 °C');
  assert.equal(strict.currentTolerance, 0);
  assert.equal(strict.voltageRiseThresholdMv, 200);
  assert.equal(strict.gapMultiplier, 1.5);
  assert.equal(strict.voltageRiseSegments.length, 0);
  assert.equal(strict.largeSamplingGaps.length, 0);
});

test('fuel-cell diagnostic Markdown report preserves source traceability and explicit interpretation boundaries', () => {
  const api = load();
  const rows = [
    { currentDensity:0.1, voltage:0.9, temperatureC:70, sourceRow:2 },
    { currentDensity:0.2, voltage:0.8, temperatureC:70, sourceRow:3 },
    { currentDensity:0.2, voltage:0.81, temperatureC:70, sourceRow:4 },
    { currentDensity:0.3, voltage:0.84, temperatureC:70, sourceRow:5 },
    { currentDensity:0.4, voltage:0.72, temperatureC:70, sourceRow:6 },
    { currentDensity:0.9, voltage:0.65, temperatureC:70, sourceRow:7 }
  ];
  const diagnostics = api.diagnose(rows);
  const report = api.buildDiagnosticReport({
    fileName:'bench-2026-12-21.csv',
    generatedAt:'2026-12-21T03:00:00.000Z',
    diagnostics,
    audit:{
      totalRows:8,
      skippedRows:2,
      errors:['第 8 行：温度不是有效数字'],
      columns:{
        currentDensity:'j_mA_cm2',
        voltage:'cell_voltage_mV',
        temperature:'temp_K'
      }
    }
  });
  assert.ok(report.includes('bench-2026-12-21.csv'));
  assert.match(report, /^## 诊断参数$/m);
  assert.match(report, /^## 解释边界$/m);
  assert.match(report, /原始数据行数：8/);
  assert.match(report, /跳过行数：2/);
  assert.ok(report.includes('j_mA_cm2 → A/cm²'));
  assert.match(report, /源文件行 3, 4/);
  assert.match(report, /不自动等于错误/);
  assert.ok(report.includes('不进行活化/欧姆/传质损失的唯一分解'));
  assert.match(report, /不会被修改、上传或写入持久存储/);
});

test('fuel-cell diagnostic interface renders configurable thresholds and a report action without synthetic measurements', () => {
  const html = load().render();
  assert.match(html, /data-fuelcell-diagnostic-tolerance/);
  assert.match(html, /data-fuelcell-diagnostic-rise/);
  assert.match(html, /data-fuelcell-diagnostic-gap/);
  assert.match(html, /data-fuelcell-diagnostic-export/);
  assert.match(html, /采样完整性与异常变化诊断/);
  assert.equal(['0.91', '0.82', '0.72'].some(value => html.includes(value)), false);
});

test('fuel-cell diagnostics remain touch-friendly and readable on narrow screens', () => {
  for (const token of [
    '.fcdl-diagnostics__heading',
    '.fcdl-diagnostic-controls',
    '.fcdl-diagnostic-metrics',
    '.fcdl-diagnostic-findings',
    '@media(max-width:560px)',
    '.fcdl-diagnostic-controls input{min-height:44px',
    'white-space:pre-line'
  ]) {
    assert.ok(stylesheet.includes(token), 'diagnostic styles must include ' + token);
  }
});
