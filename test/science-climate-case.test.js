import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/science-climate-case-v1.js', import.meta.url), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox);
const climate = sandbox.window.PennyClimateCase;
const header = 'Year,Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec,J-D,D-N,DJF,MAM,JJA,SON';
function row(year, annual, monthValue = annual) {
  return [year, ...Array(12).fill(monthValue), annual, annual, annual, annual, annual, annual].join(',');
}
function fixture(years = 10) {
  const rows = ['Land-Ocean: Global Means', header];
  for (let index = 0; index < years; index += 1) {
    const anomaly = (-0.2 + index * 0.08).toFixed(2);
    rows.push(row(1880 + index, anomaly));
  }
  return rows.join('\n') + '\n';
}

test('NASA GISTEMP parser reads the official two-line CSV layout and ignores incomplete annual rows', () => {
  const csv = fixture(10) + row(1890, '***', '0.45');
  const series = climate.parseCsv(csv);
  assert.equal(series.length, 10);
  assert.deepEqual(
    Array.from(series, item => [item.year, item.anomalyC]),
    Array.from({length:10}, (_, index) => [1880 + index, Number((-0.2 + index * 0.08).toFixed(2))])
  );
  assert.equal(series[0].year, 1880);
  assert.equal(series[9].year, 1889);
});

test('NASA GISTEMP parser validates field schema, chronology, numerical values and payload bounds', () => {
  assert.throws(() => climate.parseCsv('not NASA data\n' + header + '\n' + fixture(10).split('\n').slice(2).join('\n')), /识别/);
  assert.throws(() => climate.parseCsv('Land-Ocean: Global Means\nYear,Jan,Feb\n1880,0,0'), /缺少/);
  assert.throws(() => climate.parseCsv(['Land-Ocean: Global Means',header,row(1880,'0.1'),row(1880,'0.2')].join('\n')), /递增/);
  assert.throws(() => climate.parseCsv(['Land-Ocean: Global Means',header,row(1880,'99'),...Array.from({length:9},(_,i)=>row(1881+i,'0.1'))].join('\n')), /不合理/);
  assert.throws(() => climate.parseCsv('x'), /为空或超过/);
  assert.throws(() => climate.parseCsv('Land-Ocean: Global Means\n' + header + '\n' + row(1880,'0.1')), /不足 10 年/);
});

test('five-year average requires five consecutive complete annual records', () => {
  const series = climate.parseCsv(fixture(10));
  assert.equal(climate.rollingAverage(series, 3, 5), null);
  assert.equal(climate.rollingAverage(series, 4, 5), Number(([-0.2,-0.12,-0.04,0.04,0.12].reduce((a,b)=>a+b,0)/5).toFixed(12)));
  const withGap = series.filter(item => item.year !== 1885);
  assert.equal(climate.rollingAverage(withGap, 5, 5), null);
});

test('climate case presents the baseline, units, source provenance and no fabricated fallback', () => {
  const html = climate.render();
  assert.match(html, /NASA GISS GISTEMP v4/);
  assert.match(html, /1951—1980/);
  assert.match(html, /°C/);
  assert.match(html, /api\/gistemp/);
  assert.match(html, /离线时不会显示伪造的示例曲线/);
  assert.match(html, /data-gistemp-load/);
  assert.match(html, /官方 CSV 下载与字段说明/);
  assert.doesNotMatch(html, /1880,.*-0\.19/);
});
