import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/science-motion-lab-v1.js', import.meta.url), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { filename: 'science-motion-lab-v1.js' });
const lab = sandbox.window.PennyMotionLab;

test('quadratic least-squares fit recovers a known constant-acceleration motion', () => {
  const rows = [0, 1, 2, 3, 4].map(time => ({
    time,
    position: 1 + 2 * time + 0.5 * 3 * time * time
  }));
  const result = lab.analyze(rows);
  assert.ok(Math.abs(result.acceleration - 3) < 1e-10);
  assert.ok(Math.abs(result.velocityAtCenter - 8) < 1e-10);
  assert.ok(Math.abs(result.centerPosition - 11) < 1e-10);
  assert.ok(Math.abs(result.rSquared - 1) < 1e-10);
  assert.ok(result.rmse < 1e-10);
  assert.equal(result.velocities.length, 4);
  assert.equal(result.intervalAccelerations.length, 3);
});

test('analysis rejects missing measurements, duplicate time and unsafe ranges', () => {
  assert.throws(() => lab.analyze([{time:0,position:0},{time:1,position:1}]), /至少需要 3 个/);
  assert.throws(() => lab.analyze([{time:0,position:0},{time:1,position:1},{time:1,position:2}]), /严格递增/);
  assert.throws(() => lab.analyze([{time:-1,position:0},{time:1,position:1},{time:2,position:2}]), /超出允许范围/);
  assert.throws(() => lab.analyze([{time:'',position:0},{time:1,position:1},{time:2,position:2}]), /不能为空/);
  assert.throws(() => lab.analyze(Array.from({length:31}, (_,time)=>({time,position:time}))), /最多允许/);
});

test('CSV import accepts headers and quoted numeric cells but enforces two numeric columns', () => {
  const rows = lab.parseCsv('time_s,position_m\r\n0,0\r\n1,1.5\r\n2,6\r\n');
  assert.deepEqual(Array.from(rows, row => [row.time, row.position]), [[0,0],[1,1.5],[2,6]]);
  assert.deepEqual(Array.from(lab.parseCsv('"time","position"\n"0","0"\n"1","2"\n"2","8"'), row => row.time), [0,1,2]);
  assert.throws(() => lab.parseCsv('time,position,velocity\n0,0,0\n1,1,1\n2,2,1'), /恰好包含两列/);
  assert.throws(() => lab.parseCsv('0,0\n1,1\n2'), /恰好包含两列/);
});

test('CSV export includes measured, fitted and residual columns without network dependencies', () => {
  const result = lab.analyze([{time:0,position:0},{time:1,position:1},{time:2,position:4}]);
  const csv = lab.toCsv(result);
  assert.match(csv, /time_s,measured_position_m,fitted_position_m,residual_m/);
  assert.equal((csv.match(/\r\n/g) || []).length, 4);
  assert.ok(lab.sampleIsSynthetic);
  assert.ok(lab.render().includes('载入合成示例'));
  assert.ok(lab.render().includes('当前浏览器'));
});
