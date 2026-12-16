import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/noaa-global-co2.js';

const header = 'year,mean,unc';
function row(year, mean, uncertainty = '0.08') {
  return [year, mean, uncertainty].join(',');
}
function fixture(count = 12) {
  const lines = [
    '# NOAA GLOBAL ANNUAL MEAN CO2',
    '# CO2 expressed as a mole fraction in dry air, micromol/mol, abbreviated as ppm',
    'year,mean,unc'
  ];
  for (let index = 0; index < count; index += 1) {
    lines.push(row(1979 + index, (336.85 + index * 1.8).toFixed(2)));
  }
  return lines.join('\n') + '\n';
}
function request(method = 'GET') {
  return { request: new Request('https://penny-s-study.pages.dev/api/noaa-global-co2', { method }) };
}
async function withMockFetch(mock, run) {
  const original = globalThis.fetch;
  globalThis.fetch = mock;
  try { await run(); } finally { globalThis.fetch = original; }
}

test('NOAA global CO2 proxy requests a fixed official CSV and caches it safely', async () => {
  await withMockFetch(async (url, init) => {
    assert.equal(url, 'https://www.gml.noaa.gov/webdata/ccgg/trends/co2/co2_annmean_gl.csv');
    assert.equal(init.method, 'GET');
    assert.equal(init.redirect, 'manual');
    assert.match(init.headers.Accept, /text\/csv/);
    return new Response(fixture(), { status: 200, headers: { 'Content-Type': 'text/csv' } });
  }, async () => {
    const response = await onRequest(request());
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/csv/);
    assert.match(response.headers.get('cache-control'), /s-maxage=1800/);
    assert.match(response.headers.get('x-data-source'), /NOAA GML/);
    assert.equal(await response.text(), fixture());
  });
});

test('NOAA global CO2 proxy rejects non-GET and never calls upstream', async () => {
  await withMockFetch(async () => { throw new Error('unexpected upstream request'); }, async () => {
    const response = await onRequest(request('POST'));
    assert.equal(response.status, 405);
    assert.equal(response.headers.get('allow'), 'GET');
  });
});

test('NOAA global CO2 proxy rejects invalid structure, duplicate years, redirects and oversized responses', async t => {
  await t.test('invalid header', async () => {
    await withMockFetch(async () => new Response('# NOAA\nwrong,fields\n' + 'x'.repeat(200), { status: 200 }), async () => {
      const response = await onRequest(request());
      assert.equal(response.status, 502);
      assert.match((await response.json()).error, /unsupported/);
    });
  });
  await t.test('duplicate years', async () => {
    const body = ['# NOAA', header, row(1979, '336.85'), row(1979, '336.90'), ...Array.from({length:10},(_,i)=>row(1980+i,'338.00'))].join('\n');
    await withMockFetch(async () => new Response(body, { status: 200 }), async () => {
      const response = await onRequest(request());
      assert.equal(response.status, 502);
    });
  });
  await t.test('redirect is not followed', async () => {
    await withMockFetch(async (_url, init) => {
      assert.equal(init.redirect, 'manual');
      return new Response(null, { status: 302, headers: { Location: 'https://example.invalid/' } });
    }, async () => {
      const response = await onRequest(request());
      assert.equal(response.status, 502);
    });
  });
  await t.test('oversized data', async () => {
    await withMockFetch(async () => new Response('# NOAA\n' + header + '\n' + row(1979,'336.85') + '\n' + 'x'.repeat(128*1024), { status: 200 }), async () => {
      const response = await onRequest(request());
      assert.equal(response.status, 502);
      assert.match((await response.json()).error, /128 KB/);
    });
  });
});

test('NOAA global CO2 proxy maps upstream failures and timeouts to bounded errors', async t => {
  await t.test('HTTP error', async () => {
    await withMockFetch(async () => new Response('unavailable', { status: 503 }), async () => {
      const response = await onRequest(request());
      assert.equal(response.status, 502);
    });
  });
  await t.test('abort', async () => {
    await withMockFetch(async () => {
      const error = new Error('aborted'); error.name = 'AbortError'; throw error;
    }, async () => {
      const response = await onRequest(request());
      assert.equal(response.status, 504);
    });
  });
});
