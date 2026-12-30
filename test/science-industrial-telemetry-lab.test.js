import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(
  new URL('../assets/js/science-industrial-telemetry-lab-v1.js', import.meta.url),
  'utf8'
);
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { filename: 'science-industrial-telemetry-lab-v1.js' });
const lab = sandbox.window.PennyScienceIndustrialTelemetryLab;

const asOfUtc = '2026-12-29T12:05:00.000Z';
const at = (milliseconds) => new Date(Date.parse('2026-12-29T12:00:00.000Z') + milliseconds).toISOString();
const record = (id, sourceMilliseconds, receiveMilliseconds, overrides = {}) => ({
  id,
  assetId: 'TRAINER-01',
  sensorId: 'TEMP-OUT',
  sourceTimestamp: at(sourceMilliseconds),
  receivedAt: at(receiveMilliseconds),
  value: 50,
  unit: 'degC',
  qualityCode: 'GOOD',
  ...overrides
});

test('telemetry lab publishes the deterministic offline teaching contract', () => {
  assert.equal(lab.version, '1.1.0');
  assert.equal(Array.isArray(lab.syntheticRecords), true);
  assert.equal(lab.syntheticRecords.length, 12);
  assert.match(lab.render(), /LOCAL ONLY · SYNTHETIC/);
  assert.match(lab.render(), /最大数据年龄/);
});

test('sample quality gate isolates bad rows and preserves arrival-order diagnostics', () => {
  const result = lab.analyseTelemetry(lab.syntheticRecords, { asOfUtc });
  assert.equal(result.counts.received, 12);
  assert.equal(result.counts.accepted, 6);
  assert.equal(result.counts.rejected, 6);
  assert.equal(result.counts.outOfOrder, 1);
  assert.equal(result.counts.clockSkew, 0);

  for (const reason of [
    'duplicate-event', 'stale-event', 'bad-quality',
    'invalid-value', 'unsupported-unit', 'future-event'
  ]) {
    assert.equal(result.counts[reason], 1, 'one fixture must exercise ' + reason);
  }

  assert.deepEqual(Array.from(result.eventTimeOrdered, row => row.id), [
    'T-001', 'T-002', 'T-003', 'T-004', 'T-005', 'T-006'
  ]);
  const late = result.accepted.find(row => row.id === 'T-003');
  assert.equal(late.outOfOrder, true);
  assert.equal(late.latencyMs, 63_000);
  assert.equal(late.receiveEpochMs - late.sourceEpochMs, 63_000);
});

test('receive-latency percentiles use nearest-rank and exclude negative clock-skew samples', () => {
  const result = lab.analyseTelemetry(lab.syntheticRecords, { asOfUtc });
  assert.equal(result.latency.count, 6);
  assert.equal(result.latency.clockSkewCount, 0);
  assert.equal(result.latency.p50Ms, 1_000);
  assert.equal(result.latency.p95Ms, 63_000);
  assert.equal(result.latency.maxMs, 63_000);
  assert.equal(result.latency.percentileMethod, 'nearest-rank');

  const clockSkew = lab.analyseTelemetry([
    record('SKEW-01', 305_000, 300_000)
  ], { asOfUtc, maxFutureSkewSeconds: 5 });
  assert.equal(clockSkew.counts.accepted, 1);
  assert.equal(clockSkew.accepted[0].latencyMs, -5_000);
  assert.equal(clockSkew.latency.count, 0);
  assert.equal(clockSkew.latency.clockSkewCount, 1);
  assert.equal(clockSkew.latency.p50Ms, null);
  assert.equal(clockSkew.counts.clockSkew, 1);
});

test('duplicate event identities retain the first row while conflicting values quarantine the full group', () => {
  const first = record('DUP-1', 240_000, 241_000, { value: 51 });
  const duplicate = record('DUP-2', 240_000, 242_000, { value: 51 });
  const duplicateResult = lab.analyseTelemetry([first, duplicate], { asOfUtc });
  assert.equal(duplicateResult.counts.accepted, 1);
  assert.equal(duplicateResult.counts['duplicate-event'], 1);
  assert.equal(duplicateResult.accepted[0].id, 'DUP-1');

  const conflicting = lab.analyseTelemetry([
    first,
    record('CONFLICT-2', 240_000, 242_000, { value: 52 })
  ], { asOfUtc });
  assert.equal(conflicting.counts.accepted, 0);
  assert.equal(conflicting.counts['timestamp-conflict'], 2);
  assert.equal(conflicting.rejected.every(row => row.reason === 'timestamp-conflict'), true);
});

test('UTC, calendar, freshness and future-skew boundaries fail closed', () => {
  const invalid = lab.analyseTelemetry([
    record('OFFSET', 240_000, 241_000, { sourceTimestamp: '2026-12-29T12:04:00+00:00' }),
    record('CALENDAR', 240_000, 241_000, { sourceTimestamp: '2026-02-30T12:04:00.000Z' }),
    record('STALE-601', -301_000, -300_000),
    record('FUTURE-6', 306_000, 307_000)
  ], { asOfUtc });
  assert.equal(invalid.counts.accepted, 0);
  assert.equal(invalid.counts['invalid-source-time'], 2);
  assert.equal(invalid.counts['stale-event'], 1);
  assert.equal(invalid.counts['future-event'], 1);

  const boundaries = lab.analyseTelemetry([
    record('STALE-600', -300_000, -299_000),
    record('FUTURE-5', 305_000, 305_000)
  ], { asOfUtc, maxAgeSeconds: 600, maxFutureSkewSeconds: 5 });
  assert.equal(boundaries.counts.accepted, 2);
});

test('latency percentile uses an explicit sample set and nearest-rank definition', () => {
  const rows = [10, 20, 30, 40, 50].map((delay, index) =>
    record('LAT-' + index, 100_000 + index * 1_000, 100_000 + index * 1_000 + delay)
  );
  const result = lab.analyseTelemetry(rows, { asOfUtc });
  assert.equal(result.latency.count, 5);
  assert.equal(result.latency.p50Ms, 30);
  assert.equal(result.latency.p95Ms, 50);
  assert.equal(result.latency.maxMs, 50);
});

test('thermal residual metrics remain reproducible and reject invalid model inputs', () => {
  const quality = lab.analyseTelemetry(lab.syntheticRecords, { asOfUtc });
  const options = {
    initialTemperatureC: 20,
    steadyTemperatureC: 80,
    timeConstantSeconds: 60
  };
  const metrics = lab.buildThermalMetrics(quality.eventTimeOrdered, options);
  assert.equal(metrics.count, 6);

  const expected = metrics.samples.map(sample => {
    const predicted = 80 + (20 - 80) * Math.exp(-sample.timeSeconds / 60);
    return sample.measuredC - predicted;
  });
  const mean = expected.reduce((sum, value) => sum + value, 0) / expected.length;
  const mae = expected.reduce((sum, value) => sum + Math.abs(value), 0) / expected.length;
  const rmse = Math.sqrt(expected.reduce((sum, value) => sum + value * value, 0) / expected.length);
  const max = Math.max(...expected.map(Math.abs));
  assert.ok(Math.abs(metrics.biasC - mean) < 1e-10);
  assert.ok(Math.abs(metrics.maeC - mae) < 1e-10);
  assert.ok(Math.abs(metrics.rmseC - rmse) < 1e-10);
  assert.ok(Math.abs(metrics.maxAbsoluteErrorC - max) < 1e-10);

  assert.throws(() => lab.buildThermalMetrics({}, options), /必须是数组/);
  assert.throws(() => lab.buildThermalMetrics([], { ...options, timeConstantSeconds: 0 }), /时间常数必须大于零/);
  const empty = lab.buildThermalMetrics([], options);
  assert.equal(empty.count, 0);
  assert.equal(empty.biasC, null);
  assert.equal(empty.maeC, null);
  assert.equal(empty.rmseC, null);
});
