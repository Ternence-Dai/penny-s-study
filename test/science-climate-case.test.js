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
  assert.throws(() => climate.parseCsv('Land-Ocean: Global Means\nYear,Jan,Feb\n1880,0,0\n' + 'padding,for,size,validation\n'.repeat(8)), /缺少/);
  assert.throws(() => climate.parseCsv(['Land-Ocean: Global Means',header,row(1880,'0.1'),row(1880,'0.2')].join('\n')), /递增/);
  assert.throws(() => climate.parseCsv(['Land-Ocean: Global Means',header,row(1880,'99'),...Array.from({length:9},(_,i)=>row(1881+i,'0.1'))].join('\n')), /不合理/);
  assert.throws(() => climate.parseCsv('x'), /为空或超过/);
  assert.throws(() => climate.parseCsv('Land-Ocean: Global Means\n' + header + '\n' + row(1880,'0.1')), /不足 10 年/);
});

test('five-year average requires five consecutive complete annual records', () => {
  const series = climate.parseCsv(fixture(10));
  assert.equal(climate.rollingAverage(series, 3, 5), null);
  assert.ok(Math.abs(climate.rollingAverage(series, 4, 5) - (-0.04)) < 1e-9);
  const withGap = series.filter(item => item.year !== 1885);
  assert.equal(climate.rollingAverage(withGap, 5, 5), null);
});

test('climate case presents the baseline, units, source provenance and no fabricated fallback', () => {
  const html = climate.render();
  assert.match(html, /NASA GISS GISTEMP v4/);
  assert.match(html, /1951—1980/);
  assert.match(html, /°C/);
  assert.match(source, /const ENDPOINT = '\/api\/gistemp'/);
  assert.match(html, /离线时不会显示伪造的示例曲线/);
  assert.match(html, /data-gistemp-load/);
  assert.match(html, /官方 CSV 下载与字段说明/);
  assert.doesNotMatch(html, /1880,.*-0\.19/);
});


test('verified NASA data is retained locally and reused when a later request is offline', async () => {
  const storage = {
    values: new Map(),
    getItem(key) { return this.values.has(key) ? this.values.get(key) : null; },
    setItem(key, value) { this.values.set(key, String(value)); }
  };
  function mountWithFetch(fetchImpl) {
    const handlers = {};
    const button = { disabled: false };
    const status = { textContent: '' };
    const output = { innerHTML: '' };
    const root = {
      dataset: {},
      addEventListener(name, handler) { handlers[name] = handler; },
      querySelector(selector) {
        if (selector === '[data-gistemp-status]') return status;
        if (selector === '[data-gistemp-output]') return output;
        if (selector === '[data-gistemp-load]') return button;
        return null;
      }
    };
    const isolated = { window: {}, localStorage: storage, fetch: fetchImpl };
    vm.runInNewContext(source, isolated);
    isolated.window.PennyClimateCase.mount({ querySelector: () => root });
    return {
      root, button, status, output,
      click: () => handlers.click({ target: { closest: selector => selector === '[data-gistemp-load]' ? button : null } })
    };
  }

  const first = mountWithFetch(async () => ({ ok: true, text: async () => fixture(10) }));
  await first.click();
  const stored = JSON.parse(storage.getItem('penny-gistemp-cache-v1'));
  assert.equal(stored.source, 'NASA GISS GISTEMP v4');
  assert.equal(stored.version, 1);
  assert.match(first.status.textContent, /1880—1889/);

  const second = mountWithFetch(async () => { throw new Error('offline'); });
  await second.click();
  assert.match(second.status.textContent, /网络不可用，已使用此前成功校验的本机数据缓存/);
  assert.match(second.output.innerHTML, /1889/);
  assert.match(second.output.innerHTML, /本地缓存/);
});
