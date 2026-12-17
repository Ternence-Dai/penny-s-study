import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/js/science-time-series-analysis-v1.js';

const ts = globalThis.PennyScienceTimeSeriesAnalysis;
const iso = index => new Date(Date.UTC(2026, 0, 1 + index)).toISOString().slice(0, 10);

test('timestamp parser accepts unambiguous ISO dates and offset timestamps only', () => {
  assert.equal(ts.parseTimestamp('2026-01-02'), Date.UTC(2026, 0, 2));
  assert.equal(ts.parseTimestamp('2026-01-02T08:00:00Z'), Date.UTC(2026, 0, 2, 8));
  assert.equal(ts.parseTimestamp('2026-01-02T10:00:00+02:00'), Date.UTC(2026, 0, 2, 8));
  assert.equal(ts.parseTimestamp('2026-02-30'), null);
  assert.equal(ts.parseTimestamp('01/02/2026'), null);
  assert.equal(ts.parseTimestamp('2026-01-02T08:00:00'), null, 'timezone-free datetimes must not depend on browser locale');
});

test('time series sorts by timestamp, estimates a daily trend, and preserves source rows', () => {
  const headers = ['sample_time', 'temperature'];
  const rows = [[iso(5), '20'], [iso(0), '10'], [iso(4), '18'], [iso(1), '12'], [iso(3), '16'], [iso(2), '14']];
  const original = structuredClone(rows);
  const report = ts.analyzeTimeSeries(headers, rows, 'sample_time', 'temperature', { windowSize: 3 });
  assert.equal(report.n, 6);
  assert.equal(report.regularSampling, true);
  assert.equal(report.slopePerDay, 2);
  assert.equal(report.rSquared, 1);
  assert.deepEqual(report.points.map(point => point.value), [10, 12, 14, 16, 18, 20]);
  assert.equal(report.points[2].rollingMean, 12);
  assert.deepEqual(rows, original, 'analysis must never mutate imported rows');
});

test('causal Theil-Sen trend residual MAD flags a spike without rewriting the source', () => {
  const headers = ['date', 'voltage'];
  const rows = Array.from({ length: 8 }, (_, index) => [iso(index), index === 5 ? '50' : '10']);
  const report = ts.analyzeTimeSeries(headers, rows, 'date', 'voltage', { windowSize: 3 });
  const spike = report.points.find(point => point.value === 50);
  assert.equal(spike.anomaly, true);
  assert.equal(spike.priorMedian, 10);
  assert.equal(spike.robustScore, null, 'zero-dispersion baseline is identified without dividing by zero');
  assert.equal(spike.anomalyReason, '历史趋势残差无离散度');
  assert.equal(spike.baselinePrediction, 10);
  assert.equal(rows[5][1], '50');
});

test('local trend forecasting avoids flagging a steady linear rise as anomalous', () => {
  const headers = ['date', 'temperature'];
  const rows = Array.from({ length: 12 }, (_, index) => [iso(index), String(10 + index * 2)]);
  const report = ts.analyzeTimeSeries(headers, rows, 'date', 'temperature', { windowSize: 5 });
  assert.equal(report.anomalyCount, 0);
  assert.equal(report.points.at(-1).baselinePrediction, 32);
});

test('invalid timestamps and missing measurements are counted separately', () => {
  const headers = ['date', 'reading'];
  const rows = [
    ...Array.from({ length: 7 }, (_, index) => [iso(index), index === 2 ? '' : String(index + 1)]),
    ['not-a-date', '8']
  ];
  const report = ts.analyzeTimeSeries(headers, rows, 'date', 'reading');
  assert.equal(report.timestampCount, 7);
  assert.equal(report.invalidTimeRows, 1);
  assert.equal(report.invalidNumericRows, 1);
  assert.equal(report.n, 6);
});

test('duplicate timestamps and malformed table shapes fail closed', () => {
  assert.throws(() => ts.analyzeTimeSeries(['date', 'y'], [[iso(0), '1'], [iso(0), '2'], [iso(1), '3'], [iso(2), '4'], [iso(3), '5'], [iso(4), '6']], 'date', 'y'), /重复时间戳/);
  assert.throws(() => ts.analyzeTimeSeries(['date', 'y'], [[iso(0), '1', 'x']], 'date', 'y'), /字段数量/);
  assert.throws(() => ts.analyzeTimeSeries(['date', 'y'], [[iso(0), '1'], [iso(1), '2']], 'date', 'y'), /至少需要 6 组/);
});

test('uneven time intervals remain visible for trend but disable lag correlation', () => {
  const headers = ['date', 'current', 'voltage'];
  const offsets = [0, 1, 2, 4, 5, 6, 7, 8];
  const rows = offsets.map((offset, index) => [iso(offset), String(index + 1), String((index + 1) * 2)]);
  const report = ts.analyzeTimeSeries(headers, rows, 'date', 'current');
  assert.equal(report.regularSampling, false);
  const lag = ts.calculateLagCorrelation(headers, rows, 'date', 'current', 'voltage');
  assert.equal(lag.regularSampling, false);
  assert.match(lag.reason, /不规则/);
  assert.deepEqual(lag.lags, []);
});

test('lag correlation recovers a shifted signal using the documented positive-lag convention', () => {
  const headers = ['date', 'signal_x', 'signal_y'];
  const x = [3, 10, 2, 8, 1, 13, 7, 6, 4, 12, 5, 9, 0, 11, 14, 15];
  const y = new Array(x.length);
  for (let index = 0; index < x.length; index += 1) y[(index + 2) % x.length] = x[index];
  const rows = x.map((value, index) => [iso(index), String(value), String(y[index])]);
  const report = ts.calculateLagCorrelation(headers, rows, 'date', 'signal_x', 'signal_y', { maxLag: 4, minimumLagPairs: 6 });
  assert.equal(report.regularSampling, true);
  assert.equal(report.bestLag.lag, 2);
  assert.equal(report.bestLag.coefficient, 1);
  assert.match(report.convention, /X\(t\).*Y\(t\+k\)/);
});

test('lag correlation rejects zero-variance pairs and excludes nonnumeric values pairwise', () => {
  const headers = ['date', 'constant', 'reading'];
  const rows = Array.from({ length: 8 }, (_, index) => [iso(index), '5', String(index === 3 ? '' : index)]);
  const report = ts.calculateLagCorrelation(headers, rows, 'date', 'constant', 'reading', { maxLag: 1, minimumLagPairs: 6 });
  assert.ok(report.lags.every(item => item.coefficient === null));
});

test('analysis CSV is traceable to imported row numbers and does not contain replacement data', () => {
  const headers = ['date', 'reading'];
  const rows = Array.from({ length: 6 }, (_, index) => [iso(index), String(index * 2)]);
  const report = ts.analyzeTimeSeries(headers, rows, 'date', 'reading');
  const csv = ts.exportAnalysisCsv(report);
  assert.match(csv, /source_row_number/);
  assert.match(csv, /2026-01-01T00:00:00.000Z/);
  assert.match(csv, /"2"/);
  assert.equal(rows.length, 6);
});
